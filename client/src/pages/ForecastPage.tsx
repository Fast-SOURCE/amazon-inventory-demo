import { useState, useRef, useEffect, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  TrendingUp, RefreshCw, Zap, Brain, ChevronRight,
  Sparkles, BarChart3, Target, AlertCircle, CheckCircle2,
  Clock, Activity
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from "recharts";
import { Streamdown } from "streamdown";
import { toast } from "sonner";

// ─── Tooltip ────────────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-border rounded-xl shadow-lg p-3 text-xs">
        <p className="font-semibold text-foreground mb-1.5">{label}</p>
        {payload.map((p: any, i: number) =>
          p.name !== "upper" && p.name !== "lower" ? (
            <p key={i} style={{ color: p.color }}>
              {p.name}: <span className="font-bold">{Math.round(p.value)} 件</span>
            </p>
          ) : null
        )}
        {payload.find((p: any) => p.name === "upper") && (
          <p className="text-muted-foreground mt-1">
            区间: {Math.round(payload.find((p: any) => p.name === "lower")?.value ?? 0)} –{" "}
            {Math.round(payload.find((p: any) => p.name === "upper")?.value ?? 0)} 件
          </p>
        )}
      </div>
    );
  }
  return null;
};

// ─── Confidence badge ────────────────────────────────────────────────────────

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const color =
    confidence >= 85
      ? "text-emerald-600 bg-emerald-50 border-emerald-200"
      : confidence >= 70
      ? "text-amber-600 bg-amber-50 border-amber-200"
      : "text-red-600 bg-red-50 border-red-200";
  return (
    <Badge variant="outline" className={`text-xs font-semibold ${color}`}>
      置信度 {confidence.toFixed(0)}%
    </Badge>
  );
}

// ─── Streaming state type ────────────────────────────────────────────────────

type StreamState =
  | { phase: "idle" }
  | { phase: "streaming"; text: string }
  | { phase: "done"; text: string; forecast: ForecastResult };

type ForecastResult = {
  totalForecast: number;
  dailyAvg: number;
  confidence: number;
  dailyBreakdown: Array<{ date: string; qty: number; lower: number; upper: number }>;
  reasoningText: string;
};

// ─── AI Reasoning Panel ──────────────────────────────────────────────────────

function AIReasoningPanel({
  streamState,
  onStart,
  skuName,
}: {
  streamState: StreamState;
  onStart: () => void;
  skuName: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll during streaming
  useEffect(() => {
    if (streamState.phase === "streaming" && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [streamState]);

  if (streamState.phase === "idle") {
    return (
      <Card className="border-0 shadow-sm bg-gradient-to-br from-slate-900 to-slate-800 text-white overflow-hidden">
        <CardContent className="p-8 flex flex-col items-center justify-center text-center gap-5 min-h-[320px]">
          {/* Animated brain icon */}
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-white/10 flex items-center justify-center">
              <Brain className="w-10 h-10 text-blue-300" />
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-white mb-2">AI 深度预测分析</h3>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
              基于 <span className="text-blue-300 font-semibold">{skuName}</span> 的历史销量数据，
              AI 将分析趋势、季节性因素和市场动态，生成详细预测报告
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full max-w-xs text-xs text-slate-400">
            {[
              { icon: Activity, text: "分析近90天销量趋势与波动规律" },
              { icon: Target, text: "评估季节性因素与平台活动影响" },
              { icon: BarChart3, text: "生成60天每日销量预测与置信区间" },
            ].map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-2">
                <Icon className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
          <Button
            onClick={onStart}
            className="bg-blue-500 hover:bg-blue-400 text-white font-semibold px-8 h-11 rounded-xl shadow-lg shadow-blue-500/25 transition-all active:scale-[0.97]"
          >
            <Zap className="w-4 h-4 mr-2" />
            启动 AI 分析
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (streamState.phase === "streaming") {
    return (
      <Card className="border-0 shadow-sm bg-white overflow-hidden">
        <CardHeader className="pb-3 pt-5 px-6 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Brain className="w-4 h-4 text-blue-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-semibold">AI 正在分析中</CardTitle>
                <span className="inline-flex gap-0.5">
                  {[0, 1, 2].map(i => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{skuName}</p>
            </div>
            <Badge variant="outline" className="text-xs text-blue-600 bg-blue-50 border-blue-200 shrink-0">
              <Clock className="w-3 h-3 mr-1" />
              实时生成
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div
            ref={scrollRef}
            className="h-[420px] overflow-y-auto px-6 py-4 text-sm leading-relaxed text-foreground"
            style={{ scrollBehavior: "smooth" }}
          >
            <div className="prose prose-sm max-w-none prose-headings:text-foreground prose-headings:font-semibold prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground">
              <Streamdown>{streamState.text}</Streamdown>
            </div>
            {/* Blinking cursor */}
            <span className="inline-block w-0.5 h-4 bg-blue-500 ml-0.5 animate-pulse" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Done
  return (
    <Card className="border-0 shadow-sm bg-white overflow-hidden">
      <CardHeader className="pb-3 pt-5 px-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-semibold">AI 分析报告</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{skuName}</p>
          </div>
          <Badge variant="outline" className="text-xs text-emerald-600 bg-emerald-50 border-emerald-200 shrink-0">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            分析完成
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div
          className="h-[420px] overflow-y-auto px-6 py-4 text-sm leading-relaxed"
        >
          <div className="prose prose-sm max-w-none prose-headings:text-foreground prose-headings:font-semibold prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground">
            <Streamdown>{streamState.text}</Streamdown>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ForecastPage() {
  const [selectedSkuId, setSelectedSkuId] = useState<number | null>(null);
  const [streamState, setStreamState] = useState<StreamState>({ phase: "idle" });
  const [liveBreakdown, setLiveBreakdown] = useState<ForecastResult["dailyBreakdown"] | null>(null);
  const [liveStats, setLiveStats] = useState<{ total: number; daily: number; confidence: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { data: forecasts, isLoading, refetch } = trpc.forecast.list.useQuery();

  const selected = forecasts?.find(f => f.id === selectedSkuId) ?? forecasts?.[0];
  const effectiveSkuId = selectedSkuId ?? forecasts?.[0]?.id ?? null;

  // Chart data: prefer live breakdown from streaming, fallback to stored
  const chartBreakdown = liveBreakdown ?? selected?.dailyBreakdown ?? [];
  const chartData = chartBreakdown.map((d: any) => ({
    date: d.date?.slice(5) ?? "",
    qty: d.qty,
    lower: d.lower,
    upper: d.upper,
  }));

  const displayStats = liveStats ?? (selected
    ? { total: selected.totalForecast60, daily: selected.dailyAvgForecast, confidence: selected.confidence }
    : null);

  // Reset stream state when SKU changes
  const handleSelectSku = useCallback((id: number) => {
    if (abortRef.current) abortRef.current.abort();
    setSelectedSkuId(id);
    setStreamState({ phase: "idle" });
    setLiveBreakdown(null);
    setLiveStats(null);
  }, []);

  // Start streaming analysis
  const handleStartStream = useCallback(async () => {
    if (!effectiveSkuId) return;

    // Abort any previous stream
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreamState({ phase: "streaming", text: "" });
    setLiveBreakdown(null);
    setLiveStats(null);

    try {
      const response = await fetch(`/api/forecast/stream?skuId=${effectiveSkuId}`, {
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("event:")) continue;
          if (!line.startsWith("data:")) continue;

          const raw = line.slice(5).trim();
          try {
            const msg = JSON.parse(raw);

            // Check event type from previous line (we parse event: separately)
            // We'll use a simpler approach: check the data shape
            if ("token" in msg) {
              // reasoning token
              accText += msg.token;
              setStreamState({ phase: "streaming", text: accText });
            } else if ("totalForecast" in msg) {
              // final forecast data
              setLiveBreakdown(msg.dailyBreakdown);
              setLiveStats({
                total: msg.totalForecast,
                daily: msg.dailyAvg,
                confidence: msg.confidence,
              });
              setStreamState({ phase: "done", text: accText, forecast: msg });
              refetch();
              toast.success("AI 预测分析完成，数据已更新");
            }
          } catch {
            // skip
          }
        }
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      console.error("Stream error:", err);
      setStreamState({ phase: "idle" });
      toast.error("AI 分析失败，请重试");
    }
  }, [effectiveSkuId, refetch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { abortRef.current?.abort(); };
  }, []);

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Skeleton className="h-[600px] rounded-2xl lg:col-span-3" />
          <Skeleton className="h-[600px] rounded-2xl lg:col-span-9" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center">
              <Zap className="w-4.5 h-4.5 text-amber-500" />
            </div>
            AI 销量预测
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            基于历史数据与大语言模型，生成深度预测分析报告与未来 60 天销量预测
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* ── Left: SKU list ───────────────────────────────────────────────── */}
        <Card className="border-0 shadow-sm bg-white lg:col-span-3">
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              SKU 列表
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 pb-3">
            <div className="space-y-1 max-h-[680px] overflow-y-auto pr-1">
              {forecasts?.map(f => {
                const isSelected = effectiveSkuId === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => handleSelectSku(f.id)}
                    className={`w-full text-left px-3 py-3 rounded-xl transition-all ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-sm"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold truncate ${isSelected ? "text-white" : "text-foreground"}`}>
                          {f.sku}
                        </p>
                        <p className={`text-[10px] truncate mt-0.5 ${isSelected ? "text-white/60" : "text-muted-foreground"}`}>
                          {f.productName}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-xs font-bold ${isSelected ? "text-white" : "text-foreground"}`}>
                          {f.totalForecast60}
                        </p>
                        <p className={`text-[10px] ${isSelected ? "text-white/60" : "text-muted-foreground"}`}>60天</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Progress
                        value={f.confidence}
                        className={`h-1 flex-1 ${isSelected ? "bg-white/20" : ""}`}
                      />
                      <span className={`text-[10px] shrink-0 ${isSelected ? "text-white/60" : "text-muted-foreground"}`}>
                        {f.confidence.toFixed(0)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* ── Right: detail + AI panel ─────────────────────────────────────── */}
        <div className="lg:col-span-9 space-y-4">
          {selected && (
            <>
              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    label: "60天预测总量",
                    value: displayStats?.total ?? selected.totalForecast60,
                    unit: "件",
                    icon: BarChart3,
                    color: "text-blue-600 bg-blue-50",
                  },
                  {
                    label: "日均预测销量",
                    value: (displayStats?.daily ?? selected.dailyAvgForecast).toFixed(1),
                    unit: "件/天",
                    icon: TrendingUp,
                    color: "text-emerald-600 bg-emerald-50",
                  },
                  {
                    label: "预测置信度",
                    value: (displayStats?.confidence ?? selected.confidence).toFixed(0),
                    unit: "%",
                    icon: Target,
                    color: "text-amber-600 bg-amber-50",
                  },
                ].map(({ label, value, unit, icon: Icon, color }) => (
                  <Card key={label} className="border-0 shadow-sm bg-white">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xl font-bold text-foreground leading-none">
                            {value}
                            <span className="text-xs font-normal text-muted-foreground ml-1">{unit}</span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">{label}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Forecast chart */}
              <Card className="border-0 shadow-sm bg-white">
                <CardHeader className="pb-2 pt-5 px-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        {selected.sku} — 60天销量预测
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1 truncate max-w-[320px]">
                        {selected.productName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <ConfidenceBadge confidence={displayStats?.confidence ?? selected.confidence} />
                      {streamState.phase !== "streaming" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs gap-1.5"
                          onClick={handleStartStream}
                        >
                          <RefreshCw className="w-3 h-3" />
                          重新分析
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="rangeGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.07} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10, fill: "#9ca3af" }}
                        axisLine={false}
                        tickLine={false}
                        interval={9}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#9ca3af" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="upper"
                        name="upper"
                        stroke="none"
                        fill="url(#rangeGrad)"
                        stackId="ci"
                      />
                      <Area
                        type="monotone"
                        dataKey="lower"
                        name="lower"
                        stroke="none"
                        fill="white"
                        stackId="ci"
                      />
                      <Area
                        type="monotone"
                        dataKey="qty"
                        name="预测销量"
                        stroke="#3b82f6"
                        strokeWidth={2.5}
                        fill="url(#forecastGrad)"
                        dot={false}
                      />
                      <ReferenceLine
                        y={displayStats?.daily ?? selected.dailyAvgForecast}
                        stroke="#f59e0b"
                        strokeDasharray="5 3"
                        strokeWidth={1.5}
                        label={{ value: "日均", position: "right", fontSize: 10, fill: "#f59e0b" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground justify-center">
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-0.5 bg-blue-500 rounded" />
                      <span>预测销量</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-3 bg-blue-100 rounded-sm" />
                      <span>置信区间</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-0.5 bg-amber-400 rounded" style={{ borderTop: "2px dashed" }} />
                      <span>日均线</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* AI Reasoning Panel */}
              <AIReasoningPanel
                streamState={streamState}
                onStart={handleStartStream}
                skuName={selected.productName}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
