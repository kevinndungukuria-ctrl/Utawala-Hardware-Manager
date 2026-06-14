import { Router, type IRouter } from "express";
import { db, productsTable, transactionsTable, transactionItemsTable } from "@workspace/db";
import { sql, lte, gte, and, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayData] = await db
    .select({
      sales: sql<string>`coalesce(sum(total), 0)`,
      count: sql<number>`count(*)::int`,
    })
    .from(transactionsTable)
    .where(gte(transactionsTable.createdAt, todayStart));

  const [monthData] = await db
    .select({
      sales: sql<string>`coalesce(sum(total), 0)`,
    })
    .from(transactionsTable)
    .where(gte(transactionsTable.createdAt, monthStart));

  const [totalData] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(transactionsTable);

  const [lowStockData] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(productsTable)
    .where(
      and(
        lte(productsTable.stockQuantity, productsTable.minStockThreshold),
        sql`${productsTable.stockQuantity} > 0`
      )
    );

  const [outOfStockData] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(productsTable)
    .where(sql`${productsTable.stockQuantity} = 0`);

  res.json({
    todaySales: parseFloat(todayData?.sales ?? "0"),
    monthSales: parseFloat(monthData?.sales ?? "0"),
    totalTransactions: totalData?.count ?? 0,
    todayTransactions: todayData?.count ?? 0,
    lowStockCount: lowStockData?.count ?? 0,
    outOfStockCount: outOfStockData?.count ?? 0,
  });
});

router.get("/dashboard/sales-trend", async (_req, res): Promise<void> => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const rows = await db
    .select({
      date: sql<string>`date_trunc('day', created_at AT TIME ZONE 'Africa/Nairobi')::date::text`,
      sales: sql<string>`coalesce(sum(total), 0)`,
      transactions: sql<number>`count(*)::int`,
    })
    .from(transactionsTable)
    .where(gte(transactionsTable.createdAt, thirtyDaysAgo))
    .groupBy(sql`date_trunc('day', created_at AT TIME ZONE 'Africa/Nairobi')::date`)
    .orderBy(sql`date_trunc('day', created_at AT TIME ZONE 'Africa/Nairobi')::date`);

  // Fill in missing dates with zero values
  const resultMap = new Map(rows.map((r) => [r.date, r]));
  const result = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(thirtyDaysAgo);
    d.setDate(thirtyDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const row = resultMap.get(key);
    result.push({
      date: key,
      sales: row ? parseFloat(row.sales) : 0,
      transactions: row?.transactions ?? 0,
    });
  }

  res.json(result);
});

router.get("/dashboard/top-products", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      productId: transactionItemsTable.productId,
      productName: transactionItemsTable.productName,
      productSku: transactionItemsTable.productSku,
      totalQuantity: sql<number>`sum(quantity)::int`,
      totalRevenue: sql<string>`sum(line_total)`,
    })
    .from(transactionItemsTable)
    .groupBy(
      transactionItemsTable.productId,
      transactionItemsTable.productName,
      transactionItemsTable.productSku
    )
    .orderBy(desc(sql`sum(line_total)`))
    .limit(10);

  res.json(
    rows.map((r) => ({
      ...r,
      totalRevenue: parseFloat(r.totalRevenue),
    }))
  );
});

export default router;
