import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Search, Package, AlertTriangle, TrendingUp, ArrowUpDown,
  ChevronUp, ChevronDown, ExternalLink
} from "lucide-react";
import { useLocation } from "wouter";

type SortKey = "sku" | "totalStock" | "sellableDays" | "dailyAvgForecast" | "alertSeverity";
type SortDir = "asc" | "desc";

const SEVERITY_ORDER: Record<string, number> = { critical: 0, warning: 1, info: 2, "": 3 };

function SeverityBadge({ type, severity }: { type: string | null; severity: string | null }) {
  if (!type) return <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 text-xs">正常</Badge>;
  if (type === "stockout") {
    if (severity === "critical") return <Badge className="bg-red-500 text-white text-xs border-0">紧急缺货</Badge>;
    if (severity === "warning") return <Badge className="bg-orange-500 text-white text-xs border-0">缺货预警</Badge>;
    return <Badge className="bg-amber-400 text-white text-xs border-0">库存偏低</Badge>;
  }
  return <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 text-xs">滞销预警</Badge>;
}

function SellableDaysBar({ days }: { days: number }) {
  const capped = Math.min(days, 180);
  const pct = (capped / 180) * 100;
  const color = days < 15 ? "bg-red-500" : days < 30 ? "bg-orange-500" : days < 60 ? "bg-amber-400" : days > 120 ? "bg-violet-400" : "bg-emerald-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-semibold w-12 text-right ${days < 15 ? "text-red-600" : days > 120 ? "text-violet-600" : "text-foreground"}`}>
        {days >= 999 ? "∞" : `${days}天`}
      </span>
    </div>
  );
}

export default function SkuList() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [alertFilter, setAlertFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("alertSeverity");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const { data: skus, isLoading } = trpc.sku.list.useQuery();

  const categories = useMemo(() => {
    if (!skus) return [];
    return Array.from(new Set(skus.map(s => s.category).filter(Boolean)));
  }, [skus]);

  const filtered = useMemo(() => {
    if (!skus) return [];
    return skus
      .filter(s => {
        const q = search.toLowerCase();
        const matchSearch = !q || s.sku.toLowerCase().includes(q) || s.productName.toLowerCase().includes(q);
        const matchCat = categoryFilter === "all" || s.category === categoryFilter;
        const matchAlert = alertFilter === "all"
          || (alertFilter === "stockout" && s.alertType === "stockout")
          || (alertFilter === "overstock" && s.alertType === "overstock")
          || (alertFilter === "normal" && !s.alertType);
        return matchSearch && matchCat && matchAlert;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === "alertSeverity") {
          cmp = (SEVERITY_ORDER[a.alertSeverity ?? ""] ?? 3) - (SEVERITY_ORDER[b.alertSeverity ?? ""] ?? 3);
        } else if (sortKey === "sku") {
          cmp = a.sku.localeCompare(b.sku);
        } else {
          cmp = (a[sortKey] as number) - (b[sortKey] as number);
        }
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [skus, search, categoryFilter, alertFilter, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ArrowUpDown className="w-3 h-3 text-muted-foreground/50" />;
    return sortDir === "asc" ? <ChevronUp className="w-3 h-3 text-primary" /> : <ChevronDown className="w-3 h-3 text-primary" />;
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[500px] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      {/* 标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SKU 管理</h1>
          <p className="text-sm text-muted-foreground mt-1">共 {skus?.length ?? 0} 个 SKU，{filtered.length} 个匹配</p>
        </div>
      </div>

      {/* 过滤栏 */}
      <Card className="border-0 shadow-sm bg-white">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="搜索 SKU 或产品名称..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm border-muted"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40 h-9 text-sm border-muted">
                <SelectValue placeholder="全部品类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部品类</SelectItem>
                {categories.map(c => <SelectItem key={c!} value={c!}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={alertFilter} onValueChange={setAlertFilter}>
              <SelectTrigger className="w-36 h-9 text-sm border-muted">
                <SelectValue placeholder="预警状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="stockout">缺货预警</SelectItem>
                <SelectItem value="overstock">滞销预警</SelectItem>
                <SelectItem value="normal">库存正常</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* 表格 */}
      <Card className="border-0 shadow-sm bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30">
                <th className="text-left px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider w-[200px]">
                  <button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => handleSort("sku")}>
                    SKU / 产品 <SortIcon k="sku" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">品类</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                  <button className="flex items-center gap-1 ml-auto hover:text-foreground transition-colors" onClick={() => handleSort("totalStock")}>
                    总库存 <SortIcon k="totalStock" />
                  </button>
                </th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">FBA</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">在途</th>
                <th className="text-right px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                  <button className="flex items-center gap-1 ml-auto hover:text-foreground transition-colors" onClick={() => handleSort("dailyAvgForecast")}>
                    日均销量 <SortIcon k="dailyAvgForecast" />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider w-[180px]">
                  <button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => handleSort("sellableDays")}>
                    可售天数 <SortIcon k="sellableDays" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                  <button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => handleSort("alertSeverity")}>
                    状态 <SortIcon k="alertSeverity" />
                  </button>
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filtered.map(sku => (
                <tr
                  key={sku.id}
                  className="hover:bg-muted/20 transition-colors cursor-pointer group"
                  onClick={() => setLocation(`/skus/${sku.id}`)}
                >
                  <td className="px-4 py-3.5">
                    <div>
                      <p className="font-semibold text-foreground text-xs">{sku.sku}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[180px]">{sku.productName}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge variant="outline" className="text-xs font-normal">{sku.category}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="font-bold text-foreground">{sku.totalStock.toLocaleString()}</span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-muted-foreground">
                    <span>{sku.fbaStock}</span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-muted-foreground">
                    <span>{sku.fbaInbound + sku.factoryInbound}</span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="font-medium">{sku.dailyAvgForecast.toFixed(1)}</span>
                    <span className="text-muted-foreground text-xs ml-1">件/天</span>
                  </td>
                  <td className="px-4 py-3.5 w-[180px]">
                    <SellableDaysBar days={sku.sellableDays} />
                  </td>
                  <td className="px-4 py-3.5">
                    <SeverityBadge type={sku.alertType} severity={sku.alertSeverity} />
                  </td>
                  <td className="px-4 py-3.5">
                    <ExternalLink className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    暂无匹配数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
