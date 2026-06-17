/**
 * Forecast Stream Route
 * SSE endpoint: GET /api/forecast/stream?skuId=<id>
 *
 * Streams two phases:
 *   1. type:"reasoning" — token-by-token LLM analysis text
 *   2. type:"forecast"  — final structured forecast JSON
 *   3. type:"done"      — signals completion
 */
import type { Express } from "express";
import { ENV } from "./_core/env";
import { getDb } from "./db";
import { skus, forecastResults } from "../drizzle/schema";
import { eq, desc, sql } from "drizzle-orm";

// ─── helpers ────────────────────────────────────────────────────────────────

function sseWrite(res: any, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function getSalesHistory(db: any, skuId: number) {
  const rows = await db.execute(sql`
    SELECT saleDate, quantity, revenue
    FROM sales_records
    WHERE skuId = ${skuId}
    ORDER BY saleDate ASC
    LIMIT 180
  `);
  return ((rows as unknown as any[][])[0] as any[] ?? []).map((r: any) => ({
    date: r.saleDate instanceof Date
      ? r.saleDate.toISOString().split("T")[0]
      : String(r.saleDate).split("T")[0],
    qty: Number(r.quantity ?? 0),
    revenue: Number(r.revenue ?? 0),
  }));
}

function buildAnalysisPrompt(sku: any, history: any[]) {
  // Summarize last 90 days into weekly buckets for the prompt
  const recent = history.slice(-90);
  const weeks: { week: number; avg: number; total: number }[] = [];
  for (let w = 0; w < 13; w++) {
    const slice = recent.slice(w * 7, (w + 1) * 7);
    if (slice.length === 0) continue;
    const total = slice.reduce((s: number, r: any) => s + r.qty, 0);
    weeks.push({ week: w + 1, avg: +(total / slice.length).toFixed(1), total });
  }

  // Month-over-month
  const last30 = history.slice(-30).reduce((s: number, r: any) => s + r.qty, 0);
  const prev30 = history.slice(-60, -30).reduce((s: number, r: any) => s + r.qty, 0);
  const mom = prev30 > 0 ? (((last30 - prev30) / prev30) * 100).toFixed(1) : "N/A";

  const now = new Date();
  const monthName = now.toLocaleDateString("zh-CN", { month: "long" });
  const quarter = Math.ceil((now.getMonth() + 1) / 3);

  return `你是一位专业的亚马逊跨境电商销量预测分析师，请对以下 SKU 进行深度分析并给出未来 60 天的销量预测。

## SKU 基本信息
- SKU 编号：${sku.sku}
- 产品名称：${sku.productName}
- 品类：${sku.category}
- 店铺：${sku.shopName}
- 售价：$${sku.price}
- 采购周期：${sku.leadTimeDays} 天
- 当前时间：${now.toLocaleDateString("zh-CN")}（${monthName}，Q${quarter}）

## 近90天周度销量数据
${weeks.map(w => `第${w.week}周：日均 ${w.avg} 件，周合计 ${w.total} 件`).join("\n")}

## 关键指标
- 近30天销量：${last30} 件
- 近30天 vs 前30天：${mom}%（环比变化）
- 历史总记录天数：${history.length} 天

## 分析要求
请按以下结构输出完整的预测分析报告（使用中文，约400-600字）：

### 1. 历史销量趋势分析
分析近期销量走势、波动规律和关键拐点。

### 2. 季节性与市场因素
结合当前月份（${monthName}）和品类（${sku.category}）特点，分析季节性影响、即将到来的节假日/购物节对销量的潜在影响。

### 3. 预测模型与置信度评估
说明预测方法、主要驱动因素，以及影响置信度的关键不确定性。

### 4. 60天销量预测结论
给出明确的预测数字和核心建议。

分析完成后，在最后一行输出如下 JSON（单独一行，不要有其他内容）：
FORECAST_JSON:{"totalForecast":整数,"dailyAvg":浮点数,"confidence":浮点数0到100,"trendFactor":浮点数0.8到1.3}`;
}

// ─── stream handler ──────────────────────────────────────────────────────────

export function registerForecastStream(app: Express) {
  app.get("/api/forecast/stream", async (req, res) => {
    const skuId = parseInt(String(req.query.skuId ?? "0"));
    if (!skuId) {
      res.status(400).json({ error: "skuId required" });
      return;
    }

    // SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    let finished = false;
    res.on("close", () => { finished = true; });

    try {
      const db = await getDb();
      if (!db) {
        sseWrite(res, "error", { message: "Database not available" });
        res.end();
        return;
      }

      // Load SKU info
      const skuRows = await db.select().from(skus).where(eq(skus.id, skuId)).limit(1);
      const sku = skuRows[0];
      if (!sku) {
        sseWrite(res, "error", { message: "SKU not found" });
        res.end();
        return;
      }

      // Load sales history
      const history = await getSalesHistory(db, skuId);
      if (history.length === 0) {
        sseWrite(res, "error", { message: "No sales history found" });
        res.end();
        return;
      }

      const prompt = buildAnalysisPrompt(sku, history);

      // ── Phase 1: stream reasoning text ──────────────────────────────────
      const apiUrl = ENV.forgeApiUrl
        ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions`
        : "https://forge.manus.im/v1/chat/completions";

      const llmRes = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ENV.forgeApiKey}`,
        },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: "你是一位专业的亚马逊跨境电商销量预测分析师，擅长基于历史数据进行深度分析和预测。请用专业、清晰的中文输出分析报告。",
            },
            { role: "user", content: prompt },
          ],
          stream: true,
          max_tokens: 1500,
        }),
      });

      if (!llmRes.ok || !llmRes.body) {
        const errText = await llmRes.text();
        sseWrite(res, "error", { message: `LLM error: ${llmRes.status} ${errText}` });
        res.end();
        return;
      }

      // Parse SSE stream from LLM
      const reader = llmRes.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (raw === "[DONE]") break;

          try {
            const chunk = JSON.parse(raw);
            const delta = chunk.choices?.[0]?.delta?.content ?? "";
            if (delta) {
              fullText += delta;
              // Stream token to client
              if (!finished) sseWrite(res, "reasoning", { token: delta });
            }
          } catch {
            // skip malformed chunks
          }
        }
      }

      if (finished) {
        await reader.cancel();
        return;
      }

      // ── Phase 2: parse forecast JSON from full text ──────────────────────
      let forecastData = {
        totalForecast: 0,
        dailyAvg: 0,
        confidence: 72,
        trendFactor: 1.0,
      };

      const jsonMatch = fullText.match(/FORECAST_JSON:\s*(\{[^}]+\})/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          forecastData = {
            totalForecast: Math.round(Number(parsed.totalForecast) || 0),
            dailyAvg: Number(parsed.dailyAvg) || 0,
            confidence: Math.min(99, Math.max(50, Number(parsed.confidence) || 72)),
            trendFactor: Number(parsed.trendFactor) || 1.0,
          };
        } catch {
          // fallback: compute from history
          const last30 = history.slice(-30).reduce((s, r) => s + r.qty, 0);
          forecastData.dailyAvg = +(last30 / 30).toFixed(2);
          forecastData.totalForecast = Math.round(forecastData.dailyAvg * 60);
        }
      } else {
        // Fallback if model didn't output JSON
        const last30 = history.slice(-30).reduce((s, r) => s + r.qty, 0);
        forecastData.dailyAvg = +(last30 / 30).toFixed(2);
        forecastData.totalForecast = Math.round(forecastData.dailyAvg * 60);
      }

      // Generate daily breakdown with seasonal curve
      const today = new Date();
      const breakdown = Array.from({ length: 60 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        const seasonal = Math.sin((i / 30) * Math.PI * 2) * 0.15 * forecastData.trendFactor;
        const trend = 1 + (forecastData.trendFactor - 1) * (i / 60);
        const noise = (Math.random() - 0.5) * 0.08;
        const qty = Math.max(1, Math.round(forecastData.dailyAvg * (1 + seasonal + noise) * trend));
        const margin = Math.round(qty * (0.1 + i * 0.0015));
        return {
          date: d.toISOString().split("T")[0],
          qty,
          lower: Math.max(0, qty - margin),
          upper: qty + margin,
        };
      });

      // Extract clean reasoning text (remove the JSON line)
      const cleanText = fullText.replace(/FORECAST_JSON:\s*\{[^}]+\}/, "").trim();

      // Save to DB
      await db.insert(forecastResults).values({
        skuId,
        forecastDate: today,
        forecastDays: 60,
        totalForecast: forecastData.totalForecast,
        dailyAvgForecast: String(forecastData.dailyAvg),
        confidence: String(forecastData.confidence),
        forecastBasis: cleanText.slice(0, 2000),
        dailyBreakdown: breakdown,
      });

      // Send final forecast data
      if (!finished) {
        sseWrite(res, "forecast", {
          totalForecast: forecastData.totalForecast,
          dailyAvg: forecastData.dailyAvg,
          confidence: forecastData.confidence,
          dailyBreakdown: breakdown,
          reasoningText: cleanText,
        });
        sseWrite(res, "done", {});
      }
    } catch (err) {
      if (!finished) {
        sseWrite(res, "error", { message: String(err) });
      }
    } finally {
      if (!res.writableEnded) res.end();
    }
  });
}
