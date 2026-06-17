import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { alertRecords } from "../../drizzle/schema";
import { eq, sql, and } from "drizzle-orm";

export const alertRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.execute(sql`
      SELECT
        a.id, a.skuId, a.alertType, a.severity, a.status,
        a.stockoutDays, a.sellableDays, a.suggestedQty, a.message, a.createdAt,
        s.sku, s.productName, s.category, s.shopName,
        i.fbaStock, i.totalStock,
        f.dailyAvgForecast, f.totalForecast
      FROM alert_records a
      JOIN skus s ON a.skuId = s.id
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
      WHERE a.status = 'active'
      ORDER BY FIELD(a.severity,'critical','warning','info'), a.createdAt DESC
    `);
    return ((rows as unknown as any[][])[0] as any[] ?? []).map((r: any) => ({
      id: r.id,
      skuId: r.skuId,
      alertType: r.alertType,
      severity: r.severity,
      status: r.status,
      stockoutDays: r.stockoutDays,
      sellableDays: r.sellableDays,
      suggestedQty: r.suggestedQty,
      message: r.message,
      createdAt: r.createdAt,
      sku: r.sku,
      productName: r.productName,
      category: r.category,
      shopName: r.shopName,
      fbaStock: r.fbaStock ?? 0,
      totalStock: r.totalStock ?? 0,
      dailyAvgForecast: Number(r.dailyAvgForecast ?? 0),
      totalForecast60: r.totalForecast ?? 0,
    }));
  }),

  resolve: publicProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.update(alertRecords)
      .set({ status: "resolved", resolvedAt: new Date() })
      .where(eq(alertRecords.id, input.id));
    return { success: true };
  }),

  ignore: publicProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.update(alertRecords)
      .set({ status: "ignored" })
      .where(eq(alertRecords.id, input.id));
    return { success: true };
  }),
});
