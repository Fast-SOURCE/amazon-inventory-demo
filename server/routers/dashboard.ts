import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { skus, alertRecords, salesRecords, inventorySnapshots, forecastResults } from "../../drizzle/schema";
import { eq, sql, and, gte, desc } from "drizzle-orm";

export const dashboardRouter = router({
  summary: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return null;

    // 总 SKU 数
    const [skuCount] = await db.select({ count: sql<number>`count(*)` }).from(skus).where(eq(skus.isActive, "1"));

    // 活跃预警数
    const [alertCount] = await db.select({ count: sql<number>`count(*)` }).from(alertRecords).where(eq(alertRecords.status, "active"));
    const [criticalCount] = await db.select({ count: sql<number>`count(*)` }).from(alertRecords)
      .where(and(eq(alertRecords.status, "active"), eq(alertRecords.severity, "critical")));
    const [stockoutCount] = await db.select({ count: sql<number>`count(*)` }).from(alertRecords)
      .where(and(eq(alertRecords.status, "active"), eq(alertRecords.alertType, "stockout")));
    const [overstockCount] = await db.select({ count: sql<number>`count(*)` }).from(alertRecords)
      .where(and(eq(alertRecords.status, "active"), eq(alertRecords.alertType, "overstock")));

    // 近30天总销量和收入
    const since30 = new Date();
    since30.setDate(since30.getDate() - 30);
    const [sales30] = await db.select({
      totalQty: sql<number>`COALESCE(sum(quantity), 0)`,
      totalRevenue: sql<number>`COALESCE(sum(revenue), 0)`,
    }).from(salesRecords).where(gte(salesRecords.saleDate, since30));

    // 近7天每日销量（趋势图）
    const since7 = new Date();
    since7.setDate(since7.getDate() - 7);
    const dailySales7 = await db.select({
      date: sql<string>`DATE(saleDate)`,
      qty: sql<number>`sum(quantity)`,
      revenue: sql<number>`sum(revenue)`,
    }).from(salesRecords)
      .where(gte(salesRecords.saleDate, since7))
      .groupBy(sql`DATE(saleDate)`)
      .orderBy(sql`DATE(saleDate)`);

    // 近30天每日销量（趋势图）
    const dailySales30 = await db.select({
      date: sql<string>`DATE(saleDate)`,
      qty: sql<number>`sum(quantity)`,
      revenue: sql<number>`sum(revenue)`,
    }).from(salesRecords)
      .where(gte(salesRecords.saleDate, since30))
      .groupBy(sql`DATE(saleDate)`)
      .orderBy(sql`DATE(saleDate)`);

    // 库存健康度：总库存 vs 预测需求
    const latestInvRows = await db.execute(sql`
      SELECT SUM(i.totalStock) as totalStock FROM inventory_snapshots i
      INNER JOIN (
        SELECT skuId, MAX(snapshotDate) as maxDate FROM inventory_snapshots GROUP BY skuId
      ) latest ON i.skuId = latest.skuId AND i.snapshotDate = latest.maxDate
    `);
    const totalInventory = ((latestInvRows as unknown as any[][])[0])?.[0]?.totalStock ?? 0;

    const forecastRows = await db.execute(sql`
      SELECT SUM(f.totalForecast) as totalForecast FROM forecast_results f
      INNER JOIN (
        SELECT skuId, MAX(forecastDate) as maxDate FROM forecast_results GROUP BY skuId
      ) latest ON f.skuId = latest.skuId AND f.forecastDate = latest.maxDate
    `);
    const totalForecast60 = ((forecastRows as unknown as any[][])[0])?.[0]?.totalForecast ?? 0;

    const inventoryHealthScore = totalForecast60 > 0
      ? Math.min(100, Math.round((totalInventory / totalForecast60) * 100))
      : 100;

    // 品类分布
    const categoryDist = await db.select({
      category: skus.category,
      count: sql<number>`count(*)`,
    }).from(skus).where(eq(skus.isActive, "1")).groupBy(skus.category);

    return {
      totalSkus: Number(skuCount.count),
      totalAlerts: Number(alertCount.count),
      criticalAlerts: Number(criticalCount.count),
      stockoutAlerts: Number(stockoutCount.count),
      overstockAlerts: Number(overstockCount.count),
      sales30Days: Number(sales30.totalQty),
      revenue30Days: Number(sales30.totalRevenue),
      totalInventory: Number(totalInventory),
      totalForecast60: Number(totalForecast60),
      inventoryHealthScore,
      dailySales7: dailySales7.map(r => ({ date: r.date, qty: Number(r.qty), revenue: Number(r.revenue) })),
      dailySales30: dailySales30.map(r => ({ date: r.date, qty: Number(r.qty), revenue: Number(r.revenue) })),
      categoryDist: categoryDist.map(r => ({ category: r.category ?? "Other", count: Number(r.count) })),
    };
  }),
});
