import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  json,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// SKU 主表
export const skus = mysqlTable("skus", {
  id: int("id").autoincrement().primaryKey(),
  sku: varchar("sku", { length: 64 }).notNull().unique(),
  asin: varchar("asin", { length: 32 }),
  productName: varchar("productName", { length: 255 }).notNull(),
  category: varchar("category", { length: 64 }),
  marketplace: varchar("marketplace", { length: 32 }).default("US"),
  shopName: varchar("shopName", { length: 64 }),
  imageUrl: varchar("imageUrl", { length: 512 }),
  price: decimal("price", { precision: 10, scale: 2 }),
  costPrice: decimal("costPrice", { precision: 10, scale: 2 }),
  weight: decimal("weight", { precision: 8, scale: 2 }),
  leadTimeDays: int("leadTimeDays").default(30), // 采购周期（天）
  safetyStockDays: int("safetyStockDays").default(15), // 安全库存天数
  isActive: mysqlEnum("isActive", ["1", "0"]).default("1"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Sku = typeof skus.$inferSelect;
export type InsertSku = typeof skus.$inferInsert;

// 库存快照表
export const inventorySnapshots = mysqlTable("inventory_snapshots", {
  id: int("id").autoincrement().primaryKey(),
  skuId: int("skuId").notNull(),
  snapshotDate: timestamp("snapshotDate").notNull(),
  fbaStock: int("fbaStock").default(0),       // FBA 可售库存
  fbaInbound: int("fbaInbound").default(0),   // FBA 在途库存
  localStock: int("localStock").default(0),   // 本地仓库存
  factoryInbound: int("factoryInbound").default(0), // 工厂在途
  totalStock: int("totalStock").default(0),   // 全局总库存
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InventorySnapshot = typeof inventorySnapshots.$inferSelect;
export type InsertInventorySnapshot = typeof inventorySnapshots.$inferInsert;

// 历史销量表（按天）
export const salesRecords = mysqlTable("sales_records", {
  id: int("id").autoincrement().primaryKey(),
  skuId: int("skuId").notNull(),
  saleDate: timestamp("saleDate").notNull(),
  quantity: int("quantity").default(0),
  revenue: decimal("revenue", { precision: 10, scale: 2 }).default("0"),
  returns: int("returns").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SalesRecord = typeof salesRecords.$inferSelect;
export type InsertSalesRecord = typeof salesRecords.$inferInsert;

// AI 预测结果表
export const forecastResults = mysqlTable("forecast_results", {
  id: int("id").autoincrement().primaryKey(),
  skuId: int("skuId").notNull(),
  forecastDate: timestamp("forecastDate").notNull(), // 预测生成日期
  forecastDays: int("forecastDays").default(60),
  totalForecast: int("totalForecast").default(0),    // 预测总销量
  dailyAvgForecast: decimal("dailyAvgForecast", { precision: 8, scale: 2 }).default("0"),
  confidence: decimal("confidence", { precision: 5, scale: 2 }).default("0"), // 置信度 0-100
  forecastBasis: text("forecastBasis"),              // 预测依据
  dailyBreakdown: json("dailyBreakdown"),            // 每日预测明细 [{date, qty, lower, upper}]
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ForecastResult = typeof forecastResults.$inferSelect;
export type InsertForecastResult = typeof forecastResults.$inferInsert;

// 预警记录表
export const alertRecords = mysqlTable("alert_records", {
  id: int("id").autoincrement().primaryKey(),
  skuId: int("skuId").notNull(),
  alertType: mysqlEnum("alertType", ["stockout", "overstock"]).notNull(), // 缺货/滞销
  severity: mysqlEnum("severity", ["critical", "warning", "info"]).notNull(),
  status: mysqlEnum("status", ["active", "resolved", "ignored"]).default("active"),
  stockoutDays: int("stockoutDays"),           // 预计缺货天数
  sellableDays: int("sellableDays"),           // 可售天数
  suggestedQty: int("suggestedQty"),           // 建议补货量
  message: text("message"),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AlertRecord = typeof alertRecords.$inferSelect;
export type InsertAlertRecord = typeof alertRecords.$inferInsert;

// 补货建议表
export const replenishmentSuggestions = mysqlTable("replenishment_suggestions", {
  id: int("id").autoincrement().primaryKey(),
  skuId: int("skuId").notNull(),
  suggestedQty: int("suggestedQty").notNull(),
  urgency: mysqlEnum("urgency", ["urgent", "normal", "low"]).default("normal"),
  suggestedOrderDate: timestamp("suggestedOrderDate"),
  estimatedArrivalDate: timestamp("estimatedArrivalDate"),
  reason: text("reason"),
  status: mysqlEnum("status", ["pending", "ordered", "received", "cancelled"]).default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ReplenishmentSuggestion = typeof replenishmentSuggestions.$inferSelect;
export type InsertReplenishmentSuggestion = typeof replenishmentSuggestions.$inferInsert;
