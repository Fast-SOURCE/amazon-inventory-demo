import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle, CheckCircle, EyeOff, Package, Clock,
  TrendingDown, TrendingUp, ShoppingCart, ChevronRight, Zap
} from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === "critical") return <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />;
  if (severity === "warning") return <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />;
  return <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />;
}

function AlertCard({ alert, onResolve, onIgnore }: {
  alert: any;
  onResolve: (id: number) => void;
  onIgnore: (id: number) => void;
}) {
  const [, setLocation] = useLocation();
  const isStockout = alert.alertType === "stockout";
  const isCritical = alert.severity === "critical";

  const bgColor = isCritical ? "bg-red-50 border-red-100"
    : alert.severity === "warning" ? "bg-orange-50 border-orange-100"
    : "bg-amber-50 border-amber-100";

  const headerColor = isCritical ? "text-red-700"
    : alert.severity === "warning" ? "text-orange-700"
    : "text-amber-700";

  return (
    <Card className={`border shadow-sm ${bgColor} overflow-hidden`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="mt-1">
              <SeverityIcon severity={alert.severity} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-sm font-bold ${headerColor}`}>{alert.sku}</span>
                <Badge
                  className={`text-xs border-0 ${
                    isStockout
                      ? isCritical ? "bg-red-500 text-white" : "bg-orange-500 text-white"
                      : "bg-amber-500 text-white"
                  }`}
                >
                  {isStockout ? (isCritical ? "紧急缺货" : "缺货预警") : "滞销预警"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">{alert.productName}</p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">{alert.shopName} · {alert.category}</p>

              <p className="text-sm mt-3 text-foreground/80 leading-relaxed">{alert.message}</p>

              {/* 关键数据 */}
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div className="bg-white/60 rounded-lg p-2.5 text-center">
                  <p className="text-xs text-muted-foreground">FBA库存</p>
                  <p className={`text-lg font-bold mt-0.5 ${alert.fbaStock < 20 ? "text-red-600" : "text-foreground"}`}>
                    {alert.fbaStock}
                  </p>
                </div>
                <div className="bg-white/60 rounded-lg p-2.5 text-center">
                  <p className="text-xs text-muted-foreground">{isStockout ? "预计断货" : "可售天数"}</p>
                  <p className={`text-lg font-bold mt-0.5 ${isStockout ? "text-red-600" : "text-violet-600"}`}>
                    {isStockout ? `${alert.stockoutDays ?? "—"}天` : `${alert.sellableDays ?? "—"}天`}
                  </p>
                </div>
                <div className="bg-white/60 rounded-lg p-2.5 text-center">
                  <p className="text-xs text-muted-foreground">日均销量</p>
                  <p className="text-lg font-bold mt-0.5 text-foreground">
                    {alert.dailyAvgForecast?.toFixed(1) ?? "—"}
                  </p>
                </div>
              </div>

              {/* 建议补货量 */}
              {isStockout && alert.suggestedQty && (
                <div className="mt-3 flex items-center gap-2 bg-white/70 rounded-lg px-3 py-2">
                  <ShoppingCart className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-xs text-muted-foreground">建议补货：</span>
                  <span className="text-sm font-bold text-primary">{alert.suggestedQty} 件</span>
                </div>
              )}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex flex-col gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 bg-white/80 hover:bg-white"
              onClick={() => setLocation(`/skus/${alert.skuId}`)}
            >
              <ChevronRight className="w-3 h-3" />
              详情
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 bg-white/80 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
              onClick={() => onResolve(alert.id)}
            >
              <CheckCircle className="w-3 h-3" />
              已处理
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
              onClick={() => onIgnore(alert.id)}
            >
              <EyeOff className="w-3 h-3" />
              忽略
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AlertPage() {
  const [tab, setTab] = useState<"all" | "stockout" | "overstock">("all");
  const { data: alerts, isLoading, refetch } = trpc.alert.list.useQuery();
  const resolveMutation = trpc.alert.resolve.useMutation({
    onSuccess: () => { toast.success("预警已标记为已处理"); refetch(); }
  });
  const ignoreMutation = trpc.alert.ignore.useMutation({
    onSuccess: () => { toast.info("预警已忽略"); refetch(); }
  });

  const filtered = alerts?.filter(a =>
    tab === "all" ? true : a.alertType === tab
  ) ?? [];

  const stockoutCount = alerts?.filter(a => a.alertType === "stockout").length ?? 0;
  const overstockCount = alerts?.filter(a => a.alertType === "overstock").length ?? 0;
  const criticalCount = alerts?.filter(a => a.severity === "critical").length ?? 0;

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      {/* 标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-500" />
            库存预警系统
          </h1>
          <p className="text-sm text-muted-foreground mt-1">自动监控库存状态，智能生成缺货与滞销预警</p>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-red-50 to-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500 flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-red-600">{criticalCount}</p>
              <p className="text-xs text-muted-foreground mt-0.5">紧急预警</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-orange-50 to-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-orange-600">{stockoutCount}</p>
              <p className="text-xs text-muted-foreground mt-0.5">缺货预警</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-amber-50 to-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-amber-600">{overstockCount}</p>
              <p className="text-xs text-muted-foreground mt-0.5">滞销预警</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tab 过滤 */}
      <div className="flex gap-2">
        {[
          { key: "all", label: `全部 (${alerts?.length ?? 0})` },
          { key: "stockout", label: `缺货预警 (${stockoutCount})` },
          { key: "overstock", label: `滞销预警 (${overstockCount})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              tab === t.key
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-white text-muted-foreground hover:bg-muted/50 border border-border/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 预警列表 */}
      <div className="space-y-3">
        {filtered.map(alert => (
          <AlertCard
            key={alert.id}
            alert={alert}
            onResolve={(id) => resolveMutation.mutate({ id })}
            onIgnore={(id) => ignoreMutation.mutate({ id })}
          />
        ))}
        {filtered.length === 0 && (
          <Card className="border-0 shadow-sm bg-white">
            <CardContent className="py-16 text-center">
              <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">暂无活跃预警</p>
              <p className="text-xs text-muted-foreground mt-1">所有 SKU 库存状态良好</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
