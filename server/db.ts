import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, skus, inventorySnapshots, salesRecords, forecastResults, alertRecords, replenishmentSuggestions } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot get user: database not available"); return undefined; }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ---- SKU 查询 ----
export async function getAllSkus() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(skus).where(eq(skus.isActive, "1")).orderBy(skus.sku);
}

export async function getSkuById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(skus).where(eq(skus.id, id)).limit(1);
  return result[0] ?? null;
}

// ---- 库存查询 ----
export async function getLatestInventory(skuId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(inventorySnapshots)
    .where(eq(inventorySnapshots.skuId, skuId))
    .orderBy(desc(inventorySnapshots.snapshotDate))
    .limit(1);
  return result[0] ?? null;
}

export async function getAllLatestInventories() {
  const db = await getDb();
  if (!db) return [];
  // 每个 SKU 取最新快照
  return db.execute(sql`
    SELECT i.* FROM inventory_snapshots i
    INNER JOIN (
      SELECT skuId, MAX(snapshotDate) as maxDate
      FROM inventory_snapshots
      GROUP BY skuId
    ) latest ON i.skuId = latest.skuId AND i.snapshotDate = latest.maxDate
  `);
}

// ---- 销量查询 ----
export async function getSalesRecords(skuId: number, days: number) {
  const db = await getDb();
  if (!db) return [];
  const since = new Date();
  since.setDate(since.getDate() - days);
  return db.select().from(salesRecords)
    .where(and(eq(salesRecords.skuId, skuId), gte(salesRecords.saleDate, since)))
    .orderBy(salesRecords.saleDate);
}

export async function getRecentSalesSummary(skuId: number) {
  const db = await getDb();
  if (!db) return { last30: 0, last90: 0, last180: 0 };
  const since180 = new Date(); since180.setDate(since180.getDate() - 180);
  const records = await db.select().from(salesRecords)
    .where(and(eq(salesRecords.skuId, skuId), gte(salesRecords.saleDate, since180)))
    .orderBy(salesRecords.saleDate);
  const now = Date.now();
  const last30 = records.filter(r => now - r.saleDate.getTime() <= 30 * 86400000).reduce((s, r) => s + (r.quantity ?? 0), 0);
  const last90 = records.filter(r => now - r.saleDate.getTime() <= 90 * 86400000).reduce((s, r) => s + (r.quantity ?? 0), 0);
  const last180 = records.reduce((s, r) => s + (r.quantity ?? 0), 0);
  return { last30, last90, last180 };
}

// ---- 预测查询 ----
export async function getLatestForecast(skuId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(forecastResults)
    .where(eq(forecastResults.skuId, skuId))
    .orderBy(desc(forecastResults.forecastDate))
    .limit(1);
  return result[0] ?? null;
}

export async function getAllLatestForecasts() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.execute(sql`
    SELECT f.* FROM forecast_results f
    INNER JOIN (
      SELECT skuId, MAX(forecastDate) as maxDate
      FROM forecast_results
      GROUP BY skuId
    ) latest ON f.skuId = latest.skuId AND f.forecastDate = latest.maxDate
  `);
  return (rows as unknown as any[][])[0] as any[];
}

// ---- 预警查询 ----
export async function getActiveAlerts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(alertRecords)
    .where(eq(alertRecords.status, "active"))
    .orderBy(desc(alertRecords.createdAt));
}

export async function getAlertsBySkuId(skuId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(alertRecords)
    .where(and(eq(alertRecords.skuId, skuId), eq(alertRecords.status, "active")));
}

// ---- 补货建议查询 ----
export async function getReplenishments() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(replenishmentSuggestions)
    .where(eq(replenishmentSuggestions.status, "pending"))
    .orderBy(desc(replenishmentSuggestions.createdAt));
}

export async function getReplenishmentBySkuId(skuId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(replenishmentSuggestions)
    .where(and(eq(replenishmentSuggestions.skuId, skuId), eq(replenishmentSuggestions.status, "pending")))
    .orderBy(desc(replenishmentSuggestions.createdAt))
    .limit(1);
  return result[0] ?? null;
}

export async function updateReplenishmentStatus(id: number, status: "pending" | "ordered" | "received" | "cancelled") {
  const db = await getDb();
  if (!db) return;
  await db.update(replenishmentSuggestions).set({ status }).where(eq(replenishmentSuggestions.id, id));
}
