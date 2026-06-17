import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb, getAllSkus, getSkuById, getLatestInventory, getRecentSalesSummary, getLatestForecast, getAlertsBySkuId, getReplenishmentBySkuId, getSalesRecords } from "../db";
import { skus, inventorySnapshots } from "../../drizzle/schema";
import { eq, sql, desc } from "drizzle-orm";

export const skuRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    // 联合查询：SKU + 最新库存 + 最新预测 + 预警状态
    const rows = await db.execute(sql`
      SELECT
        s.id, s.sku, s.asin, s.productName, s.category, s.marketplace, s.shopName,
        s.price, s.costPrice, s.leadTimeDays, s.safetyStockDays,
        i.fbaStock, i.fbaInbound, i.localStock, i.factoryInbound, i.totalStock,
        f.totalForecast, f.dailyAvgForecast, f.confidence,
        CASE WHEN a.id IS NOT NULL THEN a.alertType ELSE NULL END as alertType,
        CASE WHEN a.id IS NOT NULL THEN a.severity ELSE NULL END as alertSeverity,
        CASE WHEN f.dailyAvgForecast > 0 THEN ROUND(i.totalStock / f.dailyAvgForecast) ELSE 999 END as sellableDays
      FROM skus s
      LEFT JOIN (
        SELECT inv.* FROM inventory_snapshots inv
        INNER JOIN (SELECT skuId, MAX(snapshotDate) as md FROM inventory_snapshots GROUP BY skuId) mx
          ON inv.skuId = mx.skuId AND inv.snapshotDate = mx.md
      ) i ON s.id = i.skuId
      LEFT JOIN (
        SELECT fr.* FROM forecast_results fr
        INNER JOIN (SELECT skuId, MAX(forecastDate) as md FROM forecast_results GROUP BY skuId) mx
          ON fr.skuId = mx.skuId AND fr.forecastDate = mx.md
      ) f ON s.id = f.skuId
      LEFT JOIN (
        SELECT ar.* FROM alert_records ar WHERE ar.status = 'active'
        AND ar.id = (SELECT id FROM alert_records WHERE skuId = ar.skuId AND status = 'active' ORDER BY FIELD(severity,'critical','warning','info') LIMIT 1)
      ) a ON s.id = a.skuId
      WHERE s.isActive = '1'
      ORDER BY FIELD(a.severity,'critical','warning','info'), s.sku
    `);

    return ((rows as unknown as any[][])[0] ?? []).map((r: any) => ({
      id: r.id,
      sku: r.sku,
      asin: r.asin,
      productName: r.productName,
      category: r.category,
      marketplace: r.marketplace,
      shopName: r.shopName,
      price: Number(r.price ?? 0),
      costPrice: Number(r.costPrice ?? 0),
      leadTimeDays: r.leadTimeDays ?? 30,
      safetyStockDays: r.safetyStockDays ?? 15,
      fbaStock: r.fbaStock ?? 0,
      fbaInbound: r.fbaInbound ?? 0,
      localStock: r.localStock ?? 0,
      factoryInbound: r.factoryInbound ?? 0,
      totalStock: r.totalStock ?? 0,
      totalForecast60: r.totalForecast ?? 0,
      dailyAvgForecast: Number(r.dailyAvgForecast ?? 0),
      confidence: Number(r.confidence ?? 0),
      alertType: r.alertType ?? null,
      alertSeverity: r.alertSeverity ?? null,
      sellableDays: r.dailyAvgForecast > 0 ? Math.round(r.totalStock / r.dailyAvgForecast) : 999,
    }));
  }),

  detail: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const sku = await getSkuById(input.id);
    if (!sku) return null;

    const [inventory, salesSummary, forecast, alerts, replenishment] = await Promise.all([
      getLatestInventory(input.id),
      getRecentSalesSummary(input.id),
      getLatestForecast(input.id),
      getAlertsBySkuId(input.id),
      getReplenishmentBySkuId(input.id),
    ]);

    // 获取180天历史销量
    const historicalSales = await getSalesRecords(input.id, 180);

    return {
      sku,
      inventory,
      salesSummary,
      forecast,
      alerts,
      replenishment,
      historicalSales: historicalSales.map(r => ({
        date: r.saleDate.toISOString().split("T")[0],
        quantity: r.quantity ?? 0,
        revenue: Number(r.revenue ?? 0),
        returns: r.returns ?? 0,
      })),
    };
  }),
});
