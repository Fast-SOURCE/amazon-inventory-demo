import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb, updateReplenishmentStatus } from "../db";
import { replenishmentSuggestions } from "../../drizzle/schema";
import { eq, sql } from "drizzle-orm";

export const replenishmentRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.execute(sql`
      SELECT
        r.id, r.skuId, r.suggestedQty, r.urgency, r.status,
        r.suggestedOrderDate, r.estimatedArrivalDate, r.reason, r.createdAt,
        s.sku, s.productName, s.category, s.shopName, s.price, s.costPrice, s.leadTimeDays,
        i.fbaStock, i.totalStock,
        f.dailyAvgForecast, f.totalForecast,
        a.severity as alertSeverity, a.stockoutDays
      FROM replenishment_suggestions r
      JOIN skus s ON r.skuId = s.id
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
        SELECT ar.* FROM alert_records ar WHERE ar.alertType = 'stockout' AND ar.status = 'active'
      ) a ON s.id = a.skuId
      WHERE r.status = 'pending'
      ORDER BY FIELD(r.urgency,'urgent','normal','low'), r.suggestedOrderDate ASC
    `);
    return ((rows as unknown as any[][])[0] as any[] ?? []).map((r: any) => ({
      id: r.id,
      skuId: r.skuId,
      suggestedQty: r.suggestedQty,
      urgency: r.urgency,
      status: r.status,
      suggestedOrderDate: r.suggestedOrderDate,
      estimatedArrivalDate: r.estimatedArrivalDate,
      reason: r.reason,
      createdAt: r.createdAt,
      sku: r.sku,
      productName: r.productName,
      category: r.category,
      shopName: r.shopName,
      price: Number(r.price ?? 0),
      costPrice: Number(r.costPrice ?? 0),
      leadTimeDays: r.leadTimeDays ?? 30,
      fbaStock: r.fbaStock ?? 0,
      totalStock: r.totalStock ?? 0,
      dailyAvgForecast: Number(r.dailyAvgForecast ?? 0),
      totalForecast60: r.totalForecast ?? 0,
      alertSeverity: r.alertSeverity ?? null,
      stockoutDays: r.stockoutDays ?? null,
      estimatedCost: Number(r.costPrice ?? 0) * r.suggestedQty,
    }));
  }),

  updateStatus: publicProcedure
    .input(z.object({ id: z.number(), status: z.enum(["pending", "ordered", "received", "cancelled"]) }))
    .mutation(async ({ input }) => {
      await updateReplenishmentStatus(input.id, input.status);
      return { success: true };
    }),
});
