import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ShoppingCart, Clock, DollarSign, Package, CheckCircle,
  XCircle, AlertTriangle, TrendingUp, Calendar, Truck
} from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

function UrgencyBadge({ urgency }: { urgency: string }) {
  if (urgency === "urgent") return <Badge className="bg-red-500 text-white border-0 text-xs">紧急</Badge>;
  if (urgency === "normal") return <Badge className="bg-blue-500 text-white border-0 text-xs">正常</Badge>;
  return <Badge variant="outline" className="text-muted-foreground text-xs">低优先</Badge>;
}

function formatDate(d: Date | string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
}

export default function ReplenishmentPage() {
  const [, setLocation] = useLocation();
  const { data: suggestions, isLoading, refetch } = trpc.replenishment.list.useQuery();
  const updateMutation = trpc.replenishment.updateStatus.useMutation({
    onSuccess: () => { toast.success("补货状态已更新"); refetch(); }
  });

  const urgentCount = suggestions?.filter(s => s.urgency === "urgent").length ?? 0;
  const totalCost = suggestions?.reduce((sum, s) => sum + s.estimatedCost, 0) ?? 0;
  const totalQty = suggestions?.reduce((sum, s) => sum + s.suggestedQty, 0) ?? 0;

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-[400px] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      {/* 标题 */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ShoppingCart className="w-6 h-6 text-blue-500" />
          智能补货建议
        </h1>
        <p className="text-sm text-muted-foreground mt-1">基于 AI 预测销量与当前库存，自动计算最优补货方案</p>
      </div>

      {/* 汇总卡片 */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-red-50 to-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-red-600">{urgentCount}</p>
              <p className="text-xs text-muted-foreground mt-0.5">紧急补货</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-blue-600">{totalQty.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground mt-0.5">建议补货总量</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-emerald-600">
                ${totalCost >= 10000 ? `${(totalCost / 10000).toFixed(1)}w` : totalCost.toFixed(0)}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">预计采购成本</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 补货列表 */}
      <Card className="border-0 shadow-sm bg-white overflow-hidden">
        <CardHeader className="pb-3 pt-5 px-6 border-b border-border/40">
          <CardTitle className="text-base font-semibold">补货建议列表</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/30">
                <th className="text-left px-5 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">SKU / 产品</th>
                <th className="text-left px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">优先级</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">当前库存</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">日均销量</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">建议补货量</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">预计成本</th>
                <th className="text-left px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">建议下单日</th>
                <th className="text-left px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">预计到货</th>
                <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {suggestions?.map(s => (
                <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-5 py-4">
                    <div>
                      <p className="font-bold text-xs text-foreground">{s.sku}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[180px]">{s.productName}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-0.5">{s.shopName}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <UrgencyBadge urgency={s.urgency} />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className={`font-semibold ${s.fbaStock < 20 ? "text-red-600" : "text-foreground"}`}>
                      {s.totalStock}
                    </span>
                    <p className="text-[10px] text-muted-foreground">FBA: {s.fbaStock}</p>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="font-medium">{s.dailyAvgForecast.toFixed(1)}</span>
                    <span className="text-muted-foreground text-xs ml-1">件/天</span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="text-xl font-bold text-primary">{s.suggestedQty}</span>
                    <span className="text-xs text-muted-foreground ml-1">件</span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="font-semibold text-emerald-700">${s.estimatedCost.toFixed(0)}</span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className={s.urgency === "urgent" ? "text-red-600 font-semibold" : "text-foreground"}>
                        {formatDate(s.suggestedOrderDate)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{formatDate(s.estimatedArrivalDate)}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">采购周期 {s.leadTimeDays}天</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        className="h-7 text-xs bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground border-0"
                        variant="outline"
                        onClick={() => updateMutation.mutate({ id: s.id, status: "ordered" })}
                      >
                        <CheckCircle className="w-3 h-3 mr-1" />
                        已下单
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-muted-foreground"
                        onClick={() => updateMutation.mutate({ id: s.id, status: "cancelled" })}
                      >
                        <XCircle className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {(!suggestions || suggestions.length === 0) && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                    暂无待处理补货建议
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 补货依据说明 */}
      {suggestions && suggestions.length > 0 && (
        <Card className="border-0 shadow-sm bg-blue-50 border-blue-100">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-blue-800 mb-2">补货计算逻辑</p>
                <p className="text-xs text-blue-700 leading-relaxed">
                  建议补货量 = 预测60天销量 - 当前总库存 + 安全库存（日均销量 × 安全天数）。
                  建议下单日 = 预计断货日 - 采购周期 - 5天缓冲。
                  预计到货日 = 建议下单日 + 采购周期。
                  紧急补货标准：FBA 预计断货天数 &lt; 7天。
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
