import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Package, TrendingUp, AlertTriangle, ShoppingCart,
  BarChart3, Calendar, DollarSign, Layers, Truck, Store
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, ComposedChart, Line
} from "recharts";
import { useLocation, useParams } from "wouter";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-border rounded-xl shadow-lg p-3 text-xs">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: <span className="font-bold">{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function SkuDetail() {
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const skuId = parseInt(params.id ?? "0");

  const { data, isLoading } = trpc.sku.detail.useQuery({ id: skuId });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 text-center py-20">
        <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">SKU 不存在</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/skus")}>返回列表</Button>
      </div>
    );
  }

  const { sku, inventory, salesSummary, forecast, alerts, replenishment, historicalSales } = data;
  const dailyAvg = forecast ? Number((forecast as any).dailyAvgForecast) : 0;
  const totalStock = inventory?.totalStock ?? 0;
  const sellableDays = dailyAvg > 0 ? Math.round(totalStock / dailyAvg) : 999;

  // 历史销量图表数据（近60天）- 按日期排序后取最近60条
  const recentSales = [...historicalSales]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-60)
    .map(r => ({
      date: r.date.slice(5),
      qty: r.quantity,
      revenue: r.revenue,
    }));

  // 预测数据
    const forecastData = (typeof forecast?.dailyBreakdown === "string"
    ? JSON.parse(forecast.dailyBreakdown as string)
    : (forecast?.dailyBreakdown as any) ?? []) as Array<{ date: string; qty: number; lower: number; upper: number }>;

  const forecastChartData = forecastData.slice(0, 30).map(d => ({
    date: d.date.slice(5),
    qty: d.qty,
    lower: d.lower,
    upper: d.upper,
  }));

  const hasAlert = alerts && alerts.length > 0;
  const primaryAlert = alerts?.[0];

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      {/* 返回 + 标题 */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={() => setLocation("/skus")}>
          <ArrowLeft className="w-4 h-4" />
          返回列表
        </Button>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight">{sku.sku}</h1>
          {hasAlert && (
            <Badge className={`text-xs border-0 ${primaryAlert?.severity === "critical" ? "bg-red-500 text-white" : "bg-amber-500 text-white"}`}>
              {primaryAlert?.alertType === "stockout" ? "缺货预警" : "滞销预警"}
            </Badge>
          )}
        </div>
      </div>

      {/* 产品信息 */}
      <Card className="border-0 shadow-sm bg-white">
        <CardContent className="p-5">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center shrink-0">
              <Package className="w-7 h-7 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-foreground">{sku.productName}</h2>
              <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Store className="w-3.5 h-3.5" />{sku.shopName}</span>
                <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" />{sku.category}</span>
                <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />${Number(sku.price).toFixed(2)}</span>
                <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5" />采购周期 {sku.leadTimeDays} 天</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-muted-foreground">ASIN</p>
              <p className="text-sm font-mono font-medium">{sku.asin ?? "—"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI 卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "FBA 库存", value: inventory?.fbaStock ?? 0, sub: "可售库存", icon: Package, color: "bg-blue-500" },
          { label: "在途库存", value: (inventory?.fbaInbound ?? 0) + (inventory?.factoryInbound ?? 0), sub: "FBA在途 + 工厂在途", icon: Truck, color: "bg-violet-500" },
          { label: "可售天数", value: sellableDays >= 999 ? "∞" : `${sellableDays}天`, sub: "基于AI预测", icon: Calendar, color: sellableDays < 15 ? "bg-red-500" : sellableDays > 120 ? "bg-violet-500" : "bg-emerald-500" },
          { label: "日均销量", value: dailyAvg.toFixed(1), sub: "AI预测值", icon: TrendingUp, color: "bg-amber-500" },
        ].map((item, i) => (
          <Card key={i} className="border-0 shadow-sm bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="text-2xl font-bold mt-1">{item.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.sub}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center`}>
                  <item.icon className="w-5 h-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 库存分布 */}
      <Card className="border-0 shadow-sm bg-white">
        <CardHeader className="pb-2 pt-5 px-6">
          <CardTitle className="text-base font-semibold">库存分布</CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-5">
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "FBA 可售", value: inventory?.fbaStock ?? 0, color: "bg-blue-500", pct: totalStock > 0 ? ((inventory?.fbaStock ?? 0) / totalStock * 100) : 0 },
              { label: "FBA 在途", value: inventory?.fbaInbound ?? 0, color: "bg-violet-400", pct: totalStock > 0 ? ((inventory?.fbaInbound ?? 0) / totalStock * 100) : 0 },
              { label: "本地仓库", value: inventory?.localStock ?? 0, color: "bg-emerald-500", pct: totalStock > 0 ? ((inventory?.localStock ?? 0) / totalStock * 100) : 0 },
              { label: "工厂在途", value: inventory?.factoryInbound ?? 0, color: "bg-amber-400", pct: totalStock > 0 ? ((inventory?.factoryInbound ?? 0) / totalStock * 100) : 0 },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="relative w-16 h-16 mx-auto mb-2">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r="26" fill="none" stroke="#f0f0f0" strokeWidth="8" />
                    <circle cx="32" cy="32" r="26" fill="none"
                      stroke={["#3b82f6","#8b5cf6","#10b981","#f59e0b"][i]}
                      strokeWidth="8"
                      strokeDasharray={`${2 * Math.PI * 26}`}
                      strokeDashoffset={`${2 * Math.PI * 26 * (1 - item.pct / 100)}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-bold">{Math.round(item.pct)}%</span>
                  </div>
                </div>
                <p className="text-lg font-bold">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 历史销量图 */}
      <Card className="border-0 shadow-sm bg-white">
        <CardHeader className="pb-2 pt-5 px-6">
          <CardTitle className="text-base font-semibold">近60天历史销量</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={recentSales} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} interval={9} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} domain={[0, 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="qty" name="日销量" stroke="#3b82f6" strokeWidth={2.5} fill="url(#histGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 未来30天预测 */}
      <Card className="border-0 shadow-sm bg-white">
        <CardHeader className="pb-2 pt-5 px-6">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">未来30天销量预测</CardTitle>
            {forecast && (
              <Badge variant="outline" className={`text-xs ${Number((forecast as any).confidence) >= 85 ? "text-emerald-600 border-emerald-200" : "text-amber-600 border-amber-200"}`}>
                置信度 {Number((forecast as any).confidence).toFixed(0)}%
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={forecastChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="fGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="qty" name="预测销量" stroke="#10b981" strokeWidth={2.5} fill="url(#fGrad)" dot={false} />
              {dailyAvg > 0 && <ReferenceLine y={dailyAvg} stroke="#f59e0b" strokeDasharray="5 3" strokeWidth={1.5} />}
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 预警 + 补货建议 */}
      {(hasAlert || replenishment) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {hasAlert && (
            <Card className={`border shadow-sm ${primaryAlert?.severity === "critical" ? "bg-red-50 border-red-100" : "bg-amber-50 border-amber-100"}`}>
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className={`w-5 h-5 mt-0.5 ${primaryAlert?.severity === "critical" ? "text-red-500" : "text-amber-500"}`} />
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {primaryAlert?.alertType === "stockout" ? "缺货预警" : "滞销预警"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{primaryAlert?.message}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          {replenishment && (
            <Card className="border-0 shadow-sm bg-blue-50 border-blue-100">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <ShoppingCart className="w-5 h-5 mt-0.5 text-blue-500" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-foreground">补货建议</p>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{replenishment.reason}</p>
                    <div className="flex items-center gap-4 mt-3 text-xs">
                      <div>
                        <span className="text-muted-foreground">建议补货量：</span>
                        <span className="font-bold text-blue-700 text-base ml-1">{replenishment.suggestedQty} 件</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* 销量汇总 */}
      <Card className="border-0 shadow-sm bg-white">
        <CardHeader className="pb-2 pt-5 px-6">
          <CardTitle className="text-base font-semibold">销量汇总</CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-5">
          <div className="grid grid-cols-3 gap-6">
            {[
              { label: "近30天销量", value: salesSummary?.last30 ?? 0 },
              { label: "近90天销量", value: salesSummary?.last90 ?? 0 },
              { label: "近180天销量", value: salesSummary?.last180 ?? 0 },
            ].map((item, i) => (
              <div key={i} className="text-center p-4 rounded-xl bg-muted/30">
                <p className="text-2xl font-bold text-foreground">{item.value.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
