import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { sql } from "drizzle-orm";

export const inventoryRouter = router({
  overview: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.execute(sql`
      SELECT s.id, s.sku, s.productName, s.category,
        i.fbaStock, i.fbaInbound, i.localStock, i.factoryInbound, i.totalStock, i.snapshotDate
      FROM skus s
      LEFT JOIN (
        SELECT inv.* FROM inventory_snapshots inv
        INNER JOIN (SELECT skuId, MAX(snapshotDate) as md FROM inventory_snapshots GROUP BY skuId) mx
          ON inv.skuId = mx.skuId AND inv.snapshotDate = mx.md
      ) i ON s.id = i.skuId
      WHERE s.isActive = '1'
      ORDER BY i.totalStock DESC
    `);
    return ((rows as unknown as any[][])[0] as any[] ?? []).map((r: any) => ({
      id: r.id,
      sku: r.sku,
      productName: r.productName,
      category: r.category,
      fbaStock: r.fbaStock ?? 0,
      fbaInbound: r.fbaInbound ?? 0,
      localStock: r.localStock ?? 0,
      factoryInbound: r.factoryInbound ?? 0,
      totalStock: r.totalStock ?? 0,
      snapshotDate: r.snapshotDate,
    }));
  }),
});
