// Mock tRPC stub - replaces real tRPC client for static demo
import { useState, useEffect } from "react";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_SKUS = [
  { id: 1, sku: "US-ELEC-001", asin: "B08N5WRWNW", productName: "Wireless Bluetooth Headphones Pro", category: "Electronics", marketplace: "US", shopName: "TechStore US", price: 89.99, costPrice: 32.50, leadTimeDays: 25, safetyStockDays: 14, fbaStock: 342, fbaInbound: 120, localStock: 0, factoryInbound: 500, totalStock: 962, totalForecast60: 720, dailyAvgForecast: 12, confidence: 0.88, alertType: null, alertSeverity: null, sellableDays: 80 },
  { id: 2, sku: "US-HOME-002", asin: "B07XJ8C8F5", productName: "Smart LED Desk Lamp with USB Charging", category: "Home & Garden", marketplace: "US", shopName: "HomeGoods US", price: 45.99, costPrice: 14.20, leadTimeDays: 30, safetyStockDays: 14, fbaStock: 28, fbaInbound: 0, localStock: 0, factoryInbound: 0, totalStock: 28, totalForecast60: 480, dailyAvgForecast: 8, confidence: 0.82, alertType: "stockout", alertSeverity: "critical", sellableDays: 4 },
  { id: 3, sku: "US-SPRT-003", asin: "B09B8YWXHZ", productName: "Resistance Bands Set (11 Pieces)", category: "Sports", marketplace: "US", shopName: "FitLife Store", price: 29.99, costPrice: 8.50, leadTimeDays: 20, safetyStockDays: 10, fbaStock: 1240, fbaInbound: 0, localStock: 300, factoryInbound: 0, totalStock: 1540, totalForecast60: 360, dailyAvgForecast: 6, confidence: 0.75, alertType: "overstock", alertSeverity: "warning", sellableDays: 257 },
  { id: 4, sku: "US-KITC-004", asin: "B08KTZ8249", productName: "Stainless Steel Water Bottle 32oz", category: "Kitchen", marketplace: "US", shopName: "EcoLife US", price: 24.99, costPrice: 7.80, leadTimeDays: 28, safetyStockDays: 14, fbaStock: 156, fbaInbound: 200, localStock: 0, factoryInbound: 0, totalStock: 356, totalForecast60: 420, dailyAvgForecast: 7, confidence: 0.91, alertType: null, alertSeverity: null, sellableDays: 51 },
  { id: 5, sku: "US-ELEC-005", asin: "B07PXGQC1Q", productName: "USB-C Hub 7-in-1 Multiport Adapter", category: "Electronics", marketplace: "US", shopName: "TechStore US", price: 39.99, costPrice: 13.60, leadTimeDays: 22, safetyStockDays: 14, fbaStock: 45, fbaInbound: 0, localStock: 0, factoryInbound: 200, totalStock: 245, totalForecast60: 300, dailyAvgForecast: 5, confidence: 0.85, alertType: "stockout", alertSeverity: "warning", sellableDays: 9 },
  { id: 6, sku: "UK-BEAU-006", asin: "B08BHXG144", productName: "Vitamin C Serum 30ml Premium", category: "Beauty", marketplace: "UK", shopName: "GlowUp UK", price: 32.99, costPrice: 9.20, leadTimeDays: 35, safetyStockDays: 21, fbaStock: 89, fbaInbound: 150, localStock: 0, factoryInbound: 0, totalStock: 239, totalForecast60: 540, dailyAvgForecast: 9, confidence: 0.79, alertType: null, alertSeverity: null, sellableDays: 27 },
  { id: 7, sku: "DE-TOYS-007", asin: "B09CXYZ123", productName: "LEGO-Compatible Building Blocks 500pcs", category: "Toys", marketplace: "DE", shopName: "KidZone DE", price: 27.99, costPrice: 9.10, leadTimeDays: 40, safetyStockDays: 21, fbaStock: 0, fbaInbound: 0, localStock: 12, factoryInbound: 300, totalStock: 312, totalForecast60: 240, dailyAvgForecast: 4, confidence: 0.70, alertType: "stockout", alertSeverity: "critical", sellableDays: 3 },
  { id: 8, sku: "US-PET-008", asin: "B07WMLMJ8X", productName: "Automatic Pet Feeder 6L Capacity", category: "Pet Supplies", marketplace: "US", shopName: "PetCare US", price: 59.99, costPrice: 21.30, leadTimeDays: 30, safetyStockDays: 14, fbaStock: 234, fbaInbound: 0, localStock: 0, factoryInbound: 0, totalStock: 234, totalForecast60: 180, dailyAvgForecast: 3, confidence: 0.88, alertType: "overstock", alertSeverity: "info", sellableDays: 78 },
];

const MOCK_ALERTS = [
  { id: 1, skuId: 2, sku: "US-HOME-002", productName: "Smart LED Desk Lamp with USB Charging", alertType: "stockout", severity: "critical", message: "FBA 库存仅剩 28 件，按当前销速预计 4 天后断货", status: "active", daysUntilStockout: 4, currentStock: 28, suggestedAction: "立即补货 500 件", createdAt: new Date(Date.now() - 86400000) },
  { id: 2, skuId: 7, sku: "DE-TOYS-007", productName: "LEGO-Compatible Building Blocks 500pcs", alertType: "stockout", severity: "critical", message: "FBA 库存已清零，本地仓仅剩 12 件，预计 3 天断货", status: "active", daysUntilStockout: 3, currentStock: 12, suggestedAction: "紧急空运补货 300 件", createdAt: new Date(Date.now() - 3600000) },
  { id: 3, skuId: 5, sku: "US-ELEC-005", productName: "USB-C Hub 7-in-1 Multiport Adapter", alertType: "stockout", severity: "warning", message: "FBA 库存 45 件，在途 0 件，9 天后可能断货", status: "active", daysUntilStockout: 9, currentStock: 45, suggestedAction: "加速工厂在途入库", createdAt: new Date(Date.now() - 7200000) },
  { id: 4, skuId: 3, sku: "US-SPRT-003", productName: "Resistance Bands Set (11 Pieces)", alertType: "overstock", severity: "warning", message: "总库存 1540 件，按当前销速需 257 天消化，资金占用过高", status: "active", daysUntilStockout: 257, currentStock: 1540, suggestedAction: "暂停补货，考虑促销清库", createdAt: new Date(Date.now() - 172800000) },
  { id: 5, skuId: 8, sku: "US-PET-008", productName: "Automatic Pet Feeder 6L Capacity", alertType: "overstock", severity: "info", message: "总库存 234 件，可售 78 天，略高于安全库存线", status: "active", daysUntilStockout: 78, currentStock: 234, suggestedAction: "正常销售，暂缓补货", createdAt: new Date(Date.now() - 259200000) },
];

const MOCK_REPLENISHMENT = [
  { id: 1, skuId: 2, sku: "US-HOME-002", productName: "Smart LED Desk Lamp with USB Charging", marketplace: "US", urgency: "urgent", suggestedQty: 500, estimatedCost: 7100, orderDeadline: new Date(Date.now() + 86400000), expectedArrival: new Date(Date.now() + 86400000 * 32), status: "pending", reason: "4天后断货，需立即下单", dailyAvgForecast: 8, currentStock: 28, leadTimeDays: 30 },
  { id: 2, skuId: 7, sku: "DE-TOYS-007", productName: "LEGO-Compatible Building Blocks 500pcs", marketplace: "DE", urgency: "urgent", suggestedQty: 300, estimatedCost: 2730, orderDeadline: new Date(Date.now() + 43200000), expectedArrival: new Date(Date.now() + 86400000 * 42), status: "pending", reason: "3天后断货，建议空运", dailyAvgForecast: 4, currentStock: 12, leadTimeDays: 40 },
  { id: 3, skuId: 5, sku: "US-ELEC-005", productName: "USB-C Hub 7-in-1 Multiport Adapter", marketplace: "US", urgency: "normal", suggestedQty: 200, estimatedCost: 2720, orderDeadline: new Date(Date.now() + 86400000 * 5), expectedArrival: new Date(Date.now() + 86400000 * 27), status: "pending", reason: "9天后库存不足，建议本周下单", dailyAvgForecast: 5, currentStock: 45, leadTimeDays: 22 },
  { id: 4, skuId: 6, sku: "UK-BEAU-006", productName: "Vitamin C Serum 30ml Premium", marketplace: "UK", urgency: "normal", suggestedQty: 400, estimatedCost: 3680, orderDeadline: new Date(Date.now() + 86400000 * 10), expectedArrival: new Date(Date.now() + 86400000 * 45), status: "ordered", reason: "27天后库存不足，已提前下单", dailyAvgForecast: 9, currentStock: 89, leadTimeDays: 35 },
  { id: 5, skuId: 1, sku: "US-ELEC-001", productName: "Wireless Bluetooth Headphones Pro", marketplace: "US", urgency: "low", suggestedQty: 300, estimatedCost: 9750, orderDeadline: new Date(Date.now() + 86400000 * 30), expectedArrival: new Date(Date.now() + 86400000 * 55), status: "pending", reason: "80天后库存不足，可提前规划", dailyAvgForecast: 12, currentStock: 342, leadTimeDays: 25 },
];

function generateForecastData(dailyAvg: number, confidence: number) {
  const today = new Date();
  return Array.from({ length: 91 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - 30 + i);
    const noise = (Math.random() - 0.5) * dailyAvg * 0.4;
    const trend = i > 30 ? 1 + (i - 30) * 0.002 : 1;
    const predicted = Math.max(0, Math.round((dailyAvg + noise) * trend));
    const lower = Math.max(0, Math.round(predicted * (1 - (1 - confidence) * 1.5)));
    const upper = Math.round(predicted * (1 + (1 - confidence) * 1.5));
    return {
      date: d.toISOString().split("T")[0],
      actual: i <= 30 ? Math.max(0, Math.round(dailyAvg + (Math.random() - 0.5) * dailyAvg * 0.3)) : null,
      predicted: i > 30 ? predicted : null,
      lower: i > 30 ? lower : null,
      upper: i > 30 ? upper : null,
    };
  });
}

const MOCK_FORECASTS = MOCK_SKUS.map(s => ({
  skuId: s.id, sku: s.sku, productName: s.productName, marketplace: s.marketplace,
  dailyAvgForecast: s.dailyAvgForecast, totalForecast60: s.totalForecast60, confidence: s.confidence,
  trend: s.id % 3 === 0 ? "down" : s.id % 3 === 1 ? "up" : "stable",
  trendPct: parseFloat((Math.random() * 20 - 5).toFixed(1)),
  forecastData: generateForecastData(s.dailyAvgForecast, s.confidence),
}));

function genDailySales(days: number, baseQty: number, baseRev: number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days - 1 - i));
    const noise = 0.8 + Math.random() * 0.4;
    return { date: d.toISOString().split("T")[0], qty: Math.round(baseQty * noise), revenue: Math.round(baseRev * noise * 100) / 100 };
  });
}

const MOCK_DASHBOARD_SUMMARY = {
  totalSkus: 8, totalAlerts: 5, criticalAlerts: 2, stockoutAlerts: 3, overstockAlerts: 2,
  sales30Days: 1842, revenue30Days: 68420.50, totalInventory: 3681, totalForecast60: 3240, inventoryHealthScore: 72,
  dailySales7: genDailySales(7, 62, 2280), dailySales30: genDailySales(30, 61, 2280),
  categoryDist: [
    { category: "Electronics", count: 2 }, { category: "Home & Garden", count: 1 },
    { category: "Sports", count: 1 }, { category: "Kitchen", count: 1 },
    { category: "Beauty", count: 1 }, { category: "Toys", count: 1 }, { category: "Pet Supplies", count: 1 },
  ],
};

// ─── Mock hook factory ────────────────────────────────────────────────────────

function useQuery<T>(dataFn: () => T, _delay = 600) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setIsLoading(true);
    const t = setTimeout(() => { setData(dataFn()); setIsLoading(false); }, _delay);
    return () => clearTimeout(t);
  }, [tick]);
  return { data, isLoading, refetch: () => setTick(c => c + 1) };
}

function useMutation<TInput, TOutput>(fn: (input: TInput) => TOutput, options?: { onSuccess?: (d: TOutput) => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (input: TInput) => {
    setIsLoading(true);
    setTimeout(() => { const r = fn(input); setIsLoading(false); options?.onSuccess?.(r); }, 500);
  };
  return { mutate, isLoading };
}

// ─── tRPC mock object ─────────────────────────────────────────────────────────

export const trpc = {
  dashboard: { summary: { useQuery: () => useQuery(() => MOCK_DASHBOARD_SUMMARY) } },
  sku: {
    list: { useQuery: () => useQuery(() => MOCK_SKUS) },
    detail: {
      useQuery: ({ id }: { id: number }) => useQuery(() => {
        const sku = MOCK_SKUS.find(s => s.id === id);
        if (!sku) return null;
        return {
          sku, forecast: MOCK_FORECASTS.find(f => f.skuId === id),
          alerts: MOCK_ALERTS.filter(a => a.skuId === id),
          replenishment: MOCK_REPLENISHMENT.find(r => r.skuId === id),
          salesHistory: genDailySales(90, sku.dailyAvgForecast, sku.price * sku.dailyAvgForecast),
        };
      }),
    },
  },
  forecast: { list: { useQuery: () => useQuery(() => MOCK_FORECASTS) } },
  alert: {
    list: { useQuery: () => useQuery(() => MOCK_ALERTS) },
    resolve: { useMutation: (opts?: any) => useMutation(({ id }: { id: number }) => ({ success: true, id }), opts) },
    ignore: { useMutation: (opts?: any) => useMutation(({ id }: { id: number }) => ({ success: true, id }), opts) },
  },
  replenishment: {
    list: { useQuery: () => useQuery(() => MOCK_REPLENISHMENT) },
    updateStatus: { useMutation: (opts?: any) => useMutation(({ id, status }: { id: number; status: string }) => ({ success: true, id, status }), opts) },
  },
};
