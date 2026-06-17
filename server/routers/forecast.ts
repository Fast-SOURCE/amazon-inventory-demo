import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb, getLatestForecast, getAllLatestForecasts } from "../db";
import { skus, forecastResults } from "../../drizzle/schema";
import { eq, sql, desc } from "drizzle-orm";
import { invokeLLM } from "../_core/llm";

export const forecastRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.execute(sql`
      SELECT s.id, s.sku, s.productName, s.category, s.shopName,
        f.totalForecast, f.dailyAvgForecast, f.confidence, f.forecastBasis, f.forecastDate, f.dailyBreakdown
      FROM skus s
      LEFT JOIN (
        SELECT fr.* FROM forecast_results fr
        INNER JOIN (SELECT skuId, MAX(forecastDate) as md FROM forecast_results GROUP BY skuId) mx
          ON fr.skuId = mx.skuId AND fr.forecastDate = mx.md
      ) f ON s.id = f.skuId
      WHERE s.isActive = '1'
      ORDER BY f.totalForecast DESC
    `);
    return ((rows as unknown as any[][])[0] as any[] ?? []).map((r: any) => ({
      id: r.id,
      sku: r.sku,
      productName: r.productName,
      category: r.category,
      shopName: r.shopName,
      totalForecast60: r.totalForecast ?? 0,
      dailyAvgForecast: Number(r.dailyAvgForecast ?? 0),
      confidence: Number(r.confidence ?? 0),
      forecastBasis: r.forecastBasis ?? "",
      forecastDate: r.forecastDate,
      dailyBreakdown: typeof r.dailyBreakdown === "string" ? JSON.parse(r.dailyBreakdown) : (r.dailyBreakdown ?? []),
    }));
  }),

  detail: publicProcedure.input(z.object({ skuId: z.number() })).query(async ({ input }) => {
    const forecast = await getLatestForecast(input.skuId);
    if (!forecast) return null;
    return {
      ...forecast,
      dailyBreakdown: typeof forecast.dailyBreakdown === "string"
        ? JSON.parse(forecast.dailyBreakdown as string)
        : (forecast.dailyBreakdown ?? []),
    };
  }),

  // AI 重新预测（演示用）
  regenerate: publicProcedure.input(z.object({ skuId: z.number() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false, message: "DB not available" };

    // 获取 SKU 信息
    const skuRows = await db.select().from(skus).where(eq(skus.id, input.skuId)).limit(1);
    const sku = skuRows[0];
    if (!sku) return { success: false, message: "SKU not found" };

    // 获取历史预测
    const existing = await getLatestForecast(input.skuId);
    const dailyAvg = existing ? Number(existing.dailyAvgForecast) : 10;

    // 调用 LLM 生成预测分析
    const prompt = `你是一位亚马逊跨境电商销量预测专家。请对以下 SKU 进行60天销量预测分析：

SKU: ${sku.sku}
产品名称: ${sku.productName}
品类: ${sku.category}
当前日均销量: ${dailyAvg.toFixed(1)} 件/天
采购周期: ${sku.leadTimeDays} 天
当前月份: ${new Date().toLocaleDateString("zh-CN", { month: "long" })}

请综合考虑：季节性因素、销量趋势、品类特点、亚马逊平台活动，给出60天预测销量、置信度和预测依据。

请严格按以下JSON格式返回（不要有其他内容）：
{
  "totalForecast": <整数，60天预测总销量>,
  "dailyAvg": <浮点数，日均预测销量>,
  "confidence": <浮点数，0-100的置信度>,
  "basis": "<简洁的预测依据，50字以内>"
}`;

    try {
      const response = await invokeLLM({
        messages: [
          { role: "system", content: "你是亚马逊跨境电商销量预测AI，只返回JSON格式数据。" },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" } as any,
      });

      const content = (response.choices[0]?.message?.content as string) ?? "{}";
      const parsed = JSON.parse(content);

      // 生成每日预测明细
      const breakdown = [];
      const today = new Date();
      for (let i = 0; i < 60; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        const seasonal = Math.sin((i / 30) * Math.PI * 2) * 0.2;
        const noise = (Math.random() - 0.5) * 0.1;
        const qty = Math.max(0, Math.round(parsed.dailyAvg * (1 + seasonal + noise)));
        const margin = Math.round(qty * (0.12 + i * 0.002));
        breakdown.push({
          date: d.toISOString().split("T")[0],
          qty,
          lower: Math.max(0, qty - margin),
          upper: qty + margin,
        });
      }

      // 更新预测结果
      await db.insert(forecastResults).values({
        skuId: input.skuId,
        forecastDate: today,
        forecastDays: 60,
        totalForecast: parsed.totalForecast,
        dailyAvgForecast: String(parsed.dailyAvg),
        confidence: String(parsed.confidence),
        forecastBasis: parsed.basis,
        dailyBreakdown: breakdown,
      });

      return { success: true, forecast: { ...parsed, dailyBreakdown: breakdown } };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  }),
});
