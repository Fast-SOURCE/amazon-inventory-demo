import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Package, AlertTriangle, TrendingUp, DollarSign,
  ShoppingCart, BarChart3, ArrowUpRight, ArrowDownRight,
  Zap, Activity, Box, Clock
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import { useLocation } from "wouter";

const CATEGORY_COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#06b6d4"];

function KpiCard({
  title, value, subtitle, icon: Icon, trend, color, onClick
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  trend?: { value: number; label: string };
  color: string;
  onClick?: () => void;
}) {
  return (
    <Card
      className={`card-hover border-0 shadow-sm bg-white overflow-hidden ${onClick ? "cursor-pointer" : ""}`}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{title}</p>
            <p className="text-3xl font-bold text-foreground tracking-tight">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1.5">{subtitle}</p>}
            {trend && (
              <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.value >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                {trend.value >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                <span>{Math.abs(trend.value)}% {trend.label}</span>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${color}`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function HealthGauge({ score }: { score: number }) {
  const color = score >= 80 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444";
  const label = score >= 80 ? "健康" : score >= 50 ? "注意" : "危险";
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-28 h-28">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10" />
          <circle
            cx="50" cy="50" r="40" fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.23, 1, 0.32, 1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold" style={{ color }}>{score}</span>
          <span className="text-[10px] text-muted-foreground font-medium">{label}</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">库存健康度</p>
    </div>
  );
}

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

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: summary, isLoading } = trpc.dashboard.summary.useQuery();

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const revenueFormatted = summary.revenue30Days >= 10000
    ? `$${(summary.revenue30Days / 10000).toFixed(1)}w`
    : `$${summary.revenue30Days.toLocaleString()}`;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">仪表盘总览</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
          <Activity className="w-3.5 h-3.5 text-emerald-500" />
          <span>数据实时更新</span>
        </div>
      </div>

      {/* KPI 卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="SKU 总数"
          value={summary.totalSkus}
          subtitle="活跃在售 SKU"
          icon={Package}
          color="bg-blue-500"
          onClick={() => setLocation("/skus")}
        />
        <KpiCard
          title="活跃预警"
          value={summary.totalAlerts}
          subtitle={`${summary.criticalAlerts} 个紧急 · ${summary.stockoutAlerts} 缺货 · ${summary.overstockAlerts} 滞销`}
          icon={AlertTriangle}
          color={summary.criticalAlerts > 0 ? "bg-red-500" : "bg-amber-500"}
          onClick={() => setLocation("/alerts")}
        />
        <KpiCard
          title="近30天销量"
          value={summary.sales30Days.toLocaleString()}
          subtitle="件，所有 SKU 合计"
          icon={TrendingUp}
          color="bg-emerald-500"
          trend={{ value: 8.2, label: "较上月" }}
        />
        <KpiCard
          title="近30天营收"
          value={revenueFormatted}
          subtitle="美元，所有店铺合计"
          icon={DollarSign}
          color="bg-violet-500"
          trend={{ value: 12.5, label: "较上月" }}
        />
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 销量趋势图 */}
        <Card className="lg:col-span-2 border-0 shadow-sm bg-white">
          <CardHeader className="pb-2 pt-5 px-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">近30天销量趋势</CardTitle>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <span>日销量</span>
                <div className="w-2 h-2 rounded-full bg-amber-400 ml-2" />
                <span>营收</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={summary.dailySales30} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorQty" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "#9ca3af" }}
                  tickFormatter={v => v.slice(5)}
                  axisLine={false} tickLine={false}
                  interval={4}
                />
                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area yAxisId="left" type="monotone" dataKey="qty" name="日销量" stroke="#3b82f6" strokeWidth={2.5} fill="url(#colorQty)" dot={false} />
                <Area yAxisId="right" type="monotone" dataKey="revenue" name="营收($)" stroke="#f59e0b" strokeWidth={2.5} fill="url(#colorRev)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 右侧：健康度 + 品类分布 */}
        <div className="flex flex-col gap-4">
          {/* 库存健康度 */}
          <Card className="border-0 shadow-sm bg-white flex-1">
            <CardHeader className="pb-2 pt-5 px-6">
              <CardTitle className="text-base font-semibold">库存健康度</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4 pb-5">
              <HealthGauge score={summary.inventoryHealthScore} />
              <div className="w-full space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">总库存</span>
                  <span className="font-semibold">{summary.totalInventory.toLocaleString()} 件</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">60天预测需求</span>
                  <span className="font-semibold">{summary.totalForecast60.toLocaleString()} 件</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">覆盖率</span>
                  <span className={`font-bold ${summary.inventoryHealthScore >= 80 ? "text-emerald-600" : summary.inventoryHealthScore >= 50 ? "text-amber-600" : "text-red-600"}`}>
                    {summary.inventoryHealthScore}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 品类分布 + 预警摘要 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 品类分布 */}
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader className="pb-2 pt-5 px-6">
            <CardTitle className="text-base font-semibold">SKU 品类分布</CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie
                    data={summary.categoryDist}
                    cx="50%" cy="50%"
                    innerRadius={45} outerRadius={72}
                    dataKey="count"
                    nameKey="category"
                    paddingAngle={3}
                  >
                    {summary.categoryDist.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} 个`, "SKU"]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {summary.categoryDist.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                      <span className="text-muted-foreground truncate max-w-[120px]">{item.category}</span>
                    </div>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 预警摘要 */}
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader className="pb-2 pt-5 px-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">预警摘要</CardTitle>
              <button
                onClick={() => setLocation("/alerts")}
                className="text-xs text-primary hover:underline font-medium"
              >
                查看全部 →
              </button>
            </div>
          </CardHeader>
          <CardContent className="pb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-red-50 border border-red-100 p-4 text-center">
                <p className="text-3xl font-bold text-red-600">{summary.criticalAlerts}</p>
                <p className="text-xs text-red-500 font-medium mt-1">紧急预警</p>
                <p className="text-[10px] text-red-400 mt-0.5">需立即处理</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-4 text-center">
                <p className="text-3xl font-bold text-amber-600">{summary.totalAlerts - summary.criticalAlerts}</p>
                <p className="text-xs text-amber-500 font-medium mt-1">一般预警</p>
                <p className="text-[10px] text-amber-400 mt-0.5">建议关注</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-muted-foreground text-xs">缺货预警</span>
                </div>
                <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50 text-xs">
                  {summary.stockoutAlerts} 个 SKU
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-muted-foreground text-xs">滞销预警</span>
                </div>
                <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 text-xs">
                  {summary.overstockAlerts} 个 SKU
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-muted-foreground text-xs">库存正常</span>
                </div>
                <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 text-xs">
                  {summary.totalSkus - summary.totalAlerts} 个 SKU
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
