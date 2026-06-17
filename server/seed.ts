/**
 * 模拟数据种子脚本
 * 生成真实感强的亚马逊跨境电商数据，涵盖多品类 SKU
 */
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  skus,
  inventorySnapshots,
  salesRecords,
  forecastResults,
  alertRecords,
  replenishmentSuggestions,
} from "../drizzle/schema";
import dotenv from "dotenv";
dotenv.config();

const DB_URL = process.env.DATABASE_URL!;

// ---- SKU 基础数据 ----
const SKU_DATA = [
  {
    sku: "US-BT-001",
    asin: "B09XK8PLMN",
    productName: "Wireless Bluetooth Earbuds Pro Max",
    category: "Electronics",
    shopName: "TechGadget Store",
    price: 49.99,
    costPrice: 12.5,
    weight: 0.08,
    leadTimeDays: 25,
    safetyStockDays: 20,
  },
  {
    sku: "US-BT-002",
    asin: "B08NWKK7YZ",
    productName: "Noise Cancelling Over-Ear Headphones",
    category: "Electronics",
    shopName: "TechGadget Store",
    price: 89.99,
    costPrice: 22.0,
    weight: 0.35,
    leadTimeDays: 30,
    safetyStockDays: 15,
  },
  {
    sku: "US-KB-003",
    asin: "B0BXQK5LPT",
    productName: "Mechanical Gaming Keyboard RGB",
    category: "Electronics",
    shopName: "TechGadget Store",
    price: 69.99,
    costPrice: 18.0,
    weight: 0.95,
    leadTimeDays: 35,
    safetyStockDays: 20,
  },
  {
    sku: "US-MS-004",
    asin: "B09YWKL2MX",
    productName: "Ergonomic Wireless Mouse Silent",
    category: "Electronics",
    shopName: "TechGadget Store",
    price: 39.99,
    costPrice: 9.5,
    weight: 0.12,
    leadTimeDays: 25,
    safetyStockDays: 15,
  },
  {
    sku: "US-YG-005",
    asin: "B0C1XPQR8N",
    productName: "Premium Yoga Mat Non-Slip 6mm",
    category: "Sports & Outdoors",
    shopName: "FitLife Store",
    price: 34.99,
    costPrice: 8.0,
    weight: 1.2,
    leadTimeDays: 20,
    safetyStockDays: 10,
  },
  {
    sku: "US-YG-006",
    asin: "B0BPQR7KNM",
    productName: "Resistance Bands Set 5 Levels",
    category: "Sports & Outdoors",
    shopName: "FitLife Store",
    price: 24.99,
    costPrice: 5.5,
    weight: 0.45,
    leadTimeDays: 20,
    safetyStockDays: 10,
  },
  {
    sku: "US-HM-007",
    asin: "B09KLMN5PQ",
    productName: "Stainless Steel Water Bottle 32oz",
    category: "Home & Kitchen",
    shopName: "HomeEssentials",
    price: 29.99,
    costPrice: 7.0,
    weight: 0.38,
    leadTimeDays: 22,
    safetyStockDays: 12,
  },
  {
    sku: "US-HM-008",
    asin: "B0BXYZ1234",
    productName: "Bamboo Cutting Board Set 3-Piece",
    category: "Home & Kitchen",
    shopName: "HomeEssentials",
    price: 44.99,
    costPrice: 11.0,
    weight: 1.8,
    leadTimeDays: 28,
    safetyStockDays: 15,
  },
  {
    sku: "US-SK-009",
    asin: "B0C2MNPQRS",
    productName: "Vitamin C Brightening Serum 30ml",
    category: "Beauty & Personal Care",
    shopName: "GlowSkin Beauty",
    price: 28.99,
    costPrice: 6.5,
    weight: 0.09,
    leadTimeDays: 18,
    safetyStockDays: 20,
  },
  {
    sku: "US-SK-010",
    asin: "B09ABCDEF1",
    productName: "Hyaluronic Acid Moisturizer Cream",
    category: "Beauty & Personal Care",
    shopName: "GlowSkin Beauty",
    price: 22.99,
    costPrice: 5.0,
    weight: 0.12,
    leadTimeDays: 18,
    safetyStockDays: 20,
  },
  {
    sku: "US-PG-011",
    asin: "B0BPET8QKL",
    productName: "Interactive Cat Toy Feather Wand",
    category: "Pet Supplies",
    shopName: "PetJoy Store",
    price: 18.99,
    costPrice: 4.0,
    weight: 0.15,
    leadTimeDays: 15,
    safetyStockDays: 10,
  },
  {
    sku: "US-PG-012",
    asin: "B0C3UVWXYZ",
    productName: "Dog Training Clicker with Wrist Strap",
    category: "Pet Supplies",
    shopName: "PetJoy Store",
    price: 12.99,
    costPrice: 2.8,
    weight: 0.05,
    leadTimeDays: 15,
    safetyStockDays: 10,
  },
  {
    sku: "US-OF-013",
    asin: "B09QRST678",
    productName: "Mesh Ergonomic Office Chair",
    category: "Office Products",
    shopName: "WorkSpace Pro",
    price: 199.99,
    costPrice: 55.0,
    weight: 18.5,
    leadTimeDays: 45,
    safetyStockDays: 7,
  },
  {
    sku: "US-OF-014",
    asin: "B0BUVW9012",
    productName: "Adjustable Standing Desk Converter",
    category: "Office Products",
    shopName: "WorkSpace Pro",
    price: 149.99,
    costPrice: 42.0,
    weight: 8.2,
    leadTimeDays: 40,
    safetyStockDays: 7,
  },
  {
    sku: "US-KD-015",
    asin: "B0C4ABCDEF",
    productName: "Children Building Blocks 120 Pcs",
    category: "Toys & Games",
    shopName: "KidsFun World",
    price: 32.99,
    costPrice: 8.5,
    weight: 1.1,
    leadTimeDays: 22,
    safetyStockDays: 15,
  },
];

// 生成过去 N 天的日期数组
function pastDates(days: number): Date[] {
  const dates: Date[] = [];
  for (let i = days; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    dates.push(d);
  }
  return dates;
}

// 带季节性的销量模拟（正弦波 + 随机噪声 + 趋势）
function generateDailySales(
  baseSales: number,
  dayIndex: number,
  totalDays: number,
  seasonalAmplitude = 0.3,
  trend = 0.001
): number {
  const seasonal = Math.sin((dayIndex / 30) * Math.PI * 2) * seasonalAmplitude;
  const trendFactor = 1 + trend * dayIndex;
  const noise = (Math.random() - 0.5) * 0.4;
  const val = baseSales * (1 + seasonal + noise) * trendFactor;
  return Math.max(0, Math.round(val));
}

// 生成60天预测数据
function generateForecastBreakdown(
  dailyAvg: number,
  startDate: Date
): Array<{ date: string; qty: number; lower: number; upper: number }> {
  const result = [];
  for (let i = 0; i < 60; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const seasonal = Math.sin((i / 30) * Math.PI * 2) * 0.25;
    const noise = (Math.random() - 0.5) * 0.15;
    const qty = Math.max(0, Math.round(dailyAvg * (1 + seasonal + noise)));
    const margin = Math.round(qty * (0.15 + i * 0.003));
    result.push({
      date: d.toISOString().split("T")[0],
      qty,
      lower: Math.max(0, qty - margin),
      upper: qty + margin,
    });
  }
  return result;
}

async function seed() {
  const conn = await mysql.createConnection(DB_URL);
  const db = drizzle(conn);

  console.log("🌱 开始注入模拟数据...");

  // 清空旧数据
  await db.delete(replenishmentSuggestions);
  await db.delete(alertRecords);
  await db.delete(forecastResults);
  await db.delete(salesRecords);
  await db.delete(inventorySnapshots);
  await db.delete(skus);

  // 插入 SKU
  const insertedSkus: number[] = [];
  for (const s of SKU_DATA) {
    const [result] = await conn.execute(
      `INSERT INTO skus (sku, asin, productName, category, marketplace, shopName, price, costPrice, weight, leadTimeDays, safetyStockDays, isActive)
       VALUES (?, ?, ?, ?, 'US', ?, ?, ?, ?, ?, ?, '1')`,
      [s.sku, s.asin, s.productName, s.category, s.shopName, s.price, s.costPrice, s.weight, s.leadTimeDays, s.safetyStockDays]
    );
    insertedSkus.push((result as any).insertId);
  }
  console.log(`✅ 插入 ${insertedSkus.length} 个 SKU`);

  // 每个 SKU 的基础日销量配置
  const baseSalesConfig: Record<string, number> = {
    "US-BT-001": 18, "US-BT-002": 8, "US-KB-003": 12, "US-MS-004": 22,
    "US-YG-005": 15, "US-YG-006": 28, "US-HM-007": 20, "US-HM-008": 9,
    "US-SK-009": 35, "US-SK-010": 42, "US-PG-011": 30, "US-PG-012": 45,
    "US-OF-013": 3, "US-OF-014": 4, "US-KD-015": 16,
  };

  // 库存配置（FBA、在途、本地）
  const inventoryConfig: Record<string, { fba: number; fbaIn: number; local: number; factoryIn: number }> = {
    "US-BT-001": { fba: 120, fbaIn: 200, local: 80, factoryIn: 0 },
    "US-BT-002": { fba: 45, fbaIn: 0, local: 30, factoryIn: 100 },
    "US-KB-003": { fba: 8, fbaIn: 50, local: 0, factoryIn: 0 },    // 缺货预警
    "US-MS-004": { fba: 280, fbaIn: 0, local: 150, factoryIn: 0 },  // 滞销预警
    "US-YG-005": { fba: 95, fbaIn: 100, local: 50, factoryIn: 0 },
    "US-YG-006": { fba: 180, fbaIn: 0, local: 60, factoryIn: 0 },
    "US-HM-007": { fba: 15, fbaIn: 80, local: 20, factoryIn: 0 },   // 缺货预警
    "US-HM-008": { fba: 60, fbaIn: 0, local: 40, factoryIn: 0 },
    "US-SK-009": { fba: 220, fbaIn: 150, local: 100, factoryIn: 0 },
    "US-SK-010": { fba: 380, fbaIn: 0, local: 200, factoryIn: 0 },  // 滞销预警
    "US-PG-011": { fba: 5, fbaIn: 0, local: 10, factoryIn: 0 },    // 严重缺货
    "US-PG-012": { fba: 320, fbaIn: 0, local: 180, factoryIn: 0 }, // 滞销预警
    "US-OF-013": { fba: 12, fbaIn: 8, local: 5, factoryIn: 0 },
    "US-OF-014": { fba: 18, fbaIn: 0, local: 10, factoryIn: 0 },
    "US-KD-015": { fba: 75, fbaIn: 100, local: 40, factoryIn: 0 },
  };

  const dates = pastDates(180);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < SKU_DATA.length; i++) {
    const skuData = SKU_DATA[i];
    const skuId = insertedSkus[i];
    const baseSales = baseSalesConfig[skuData.sku] || 10;
    const inv = inventoryConfig[skuData.sku];

    // 插入历史销量（180天）
    const salesBatch = dates.map((d, idx) => ({
      skuId,
      saleDate: d,
      quantity: generateDailySales(baseSales, idx, 180),
      revenue: String(generateDailySales(baseSales, idx, 180) * Number(skuData.price)),
      returns: Math.random() < 0.05 ? Math.floor(Math.random() * 2) + 1 : 0,
    }));

    for (const s of salesBatch) {
      await conn.execute(
        `INSERT INTO sales_records (skuId, saleDate, quantity, revenue, returns) VALUES (?, ?, ?, ?, ?)`,
        [s.skuId, s.saleDate, s.quantity, s.revenue, s.returns]
      );
    }

    // 插入最新库存快照
    const totalStock = inv.fba + inv.fbaIn + inv.local + inv.factoryIn;
    await conn.execute(
      `INSERT INTO inventory_snapshots (skuId, snapshotDate, fbaStock, fbaInbound, localStock, factoryInbound, totalStock)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [skuId, today, inv.fba, inv.fbaIn, inv.local, inv.factoryIn, totalStock]
    );

    // 生成预测数据
    const dailyAvg = baseSales * (1 + (Math.random() - 0.5) * 0.1);
    const totalForecast = Math.round(dailyAvg * 60);
    const confidence = 72 + Math.random() * 20;
    const breakdown = generateForecastBreakdown(dailyAvg, today);

    const forecastBases = [
      "基于近90天销量趋势，结合Q4旺季因素上调15%，历史预测偏差-8%已修正",
      "参考近30天日均销量，季节性系数1.12，Prime Day活动影响已纳入模型",
      "历史销量稳定，趋势微增，置信度较高，建议关注竞品动态",
      "近期销量下滑趋势，已下调预测值，建议适当减少补货量",
      "新品上架增长期，预测基于类目平均增速，置信度偏低",
    ];

    await conn.execute(
      `INSERT INTO forecast_results (skuId, forecastDate, forecastDays, totalForecast, dailyAvgForecast, confidence, forecastBasis, dailyBreakdown)
       VALUES (?, ?, 60, ?, ?, ?, ?, ?)`,
      [
        skuId,
        today,
        totalForecast,
        dailyAvg.toFixed(2),
        confidence.toFixed(2),
        forecastBases[i % forecastBases.length],
        JSON.stringify(breakdown),
      ]
    );

    // 预警判定
    const sellableDays = dailyAvg > 0 ? Math.round(totalStock / dailyAvg) : 999;
    const stockoutDays = dailyAvg > 0 ? Math.round(inv.fba / dailyAvg) : 999;

    if (totalForecast > totalStock && totalForecast > 0) {
      // 缺货预警
      const severity = stockoutDays < 7 ? "critical" : stockoutDays < 15 ? "warning" : "info";
      const suggestedQty = totalForecast - totalStock + Math.round(dailyAvg * (skuData.safetyStockDays || 15));
      await conn.execute(
        `INSERT INTO alert_records (skuId, alertType, severity, status, stockoutDays, sellableDays, suggestedQty, message)
         VALUES (?, 'stockout', ?, 'active', ?, ?, ?, ?)`,
        [
          skuId,
          severity,
          stockoutDays,
          sellableDays,
          suggestedQty,
          `预测60天销量(${totalForecast}件)超过当前总库存(${totalStock}件)，预计${stockoutDays}天后FBA断货`,
        ]
      );

      // 补货建议
      const orderDate = new Date(today);
      orderDate.setDate(orderDate.getDate() + Math.max(0, stockoutDays - skuData.leadTimeDays - 5));
      const arrivalDate = new Date(orderDate);
      arrivalDate.setDate(arrivalDate.getDate() + skuData.leadTimeDays);
      const urgency = severity === "critical" ? "urgent" : severity === "warning" ? "normal" : "low";

      await conn.execute(
        `INSERT INTO replenishment_suggestions (skuId, suggestedQty, urgency, suggestedOrderDate, estimatedArrivalDate, reason, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [
          skuId,
          suggestedQty,
          urgency,
          orderDate,
          arrivalDate,
          `基于60天预测销量，扣除当前总库存后，建议补货${suggestedQty}件，含${skuData.safetyStockDays}天安全库存缓冲`,
        ]
      );
    } else if (sellableDays > 120 && inv.fba > 0) {
      // 滞销预警
      await conn.execute(
        `INSERT INTO alert_records (skuId, alertType, severity, status, sellableDays, message)
         VALUES (?, 'overstock', 'warning', 'active', ?, ?)`,
        [
          skuId,
          sellableDays,
          `当前库存可售${sellableDays}天，超过120天阈值，存在滞销风险，建议启动促销或降价清库`,
        ]
      );
    }
  }

  console.log("✅ 销量记录、库存快照、预测结果、预警记录、补货建议 全部写入完成");
  await conn.end();
  console.log("🎉 模拟数据注入完成！");
}

seed().catch((e) => {
  console.error("❌ 种子脚本失败:", e);
  process.exit(1);
});
