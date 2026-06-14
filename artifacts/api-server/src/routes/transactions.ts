import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, transactionsTable, transactionItemsTable, productsTable } from "@workspace/db";
import {
  ListTransactionsQueryParams,
  CreateTransactionBody,
  GetTransactionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateRef(): string {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
  const timePart = now.getTime().toString().slice(-6);
  return `TXN-${datePart}-${timePart}`;
}

function formatTransaction(t: typeof transactionsTable.$inferSelect) {
  return {
    ...t,
    subtotal: parseFloat(t.subtotal),
    taxRate: parseFloat(t.taxRate),
    taxAmount: parseFloat(t.taxAmount),
    discount: parseFloat(t.discount),
    total: parseFloat(t.total),
    createdAt: t.createdAt.toISOString(),
  };
}

function formatItem(item: typeof transactionItemsTable.$inferSelect) {
  return {
    ...item,
    unitPrice: parseFloat(item.unitPrice),
    lineTotal: parseFloat(item.lineTotal),
  };
}

router.get("/transactions", async (req, res): Promise<void> => {
  const parsed = ListTransactionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit = 50, offset = 0 } = parsed.data;

  const transactions = await db
    .select()
    .from(transactionsTable)
    .orderBy(transactionsTable.createdAt)
    .limit(limit)
    .offset(offset);

  res.json(transactions.map(formatTransaction).reverse());
});

router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { paymentMethod, taxRate, discount, items } = parsed.data;

  // Fetch products and validate stock
  const productIds = items.map((i) => i.productId);
  const dbProducts = await db
    .select()
    .from(productsTable)
    .where(
      productIds.length === 1
        ? eq(productsTable.id, productIds[0])
        : db.$with("ids").as(
            db.select().from(productsTable).where(eq(productsTable.id, productIds[0]))
          ) && eq(productsTable.id, productIds[0])
    );

  // Re-fetch all products individually for simplicity
  const productMap = new Map<number, typeof productsTable.$inferSelect>();
  for (const pid of productIds) {
    const [p] = await db.select().from(productsTable).where(eq(productsTable.id, pid));
    if (!p) {
      res.status(400).json({ error: `Product with id ${pid} not found` });
      return;
    }
    if (p.stockQuantity < (items.find((i) => i.productId === pid)?.quantity ?? 0)) {
      res.status(400).json({ error: `Insufficient stock for product: ${p.name}` });
      return;
    }
    productMap.set(pid, p);
  }

  // Calculate totals
  let subtotal = 0;
  const lineItems: { productId: number; quantity: number; unitPrice: number; lineTotal: number; productName: string; productSku: string }[] = [];

  for (const item of items) {
    const product = productMap.get(item.productId)!;
    const unitPrice = parseFloat(product.sellingPrice);
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    lineItems.push({
      productId: item.productId,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      productName: product.name,
      productSku: product.sku,
    });
  }

  const taxAmount = subtotal * (taxRate / 100);
  const total = subtotal + taxAmount - discount;

  // Insert transaction
  const [transaction] = await db
    .insert(transactionsTable)
    .values({
      transactionRef: generateRef(),
      paymentMethod,
      subtotal: subtotal.toFixed(2),
      taxRate: taxRate.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discount: discount.toFixed(2),
      total: total.toFixed(2),
    })
    .returning();

  // Insert line items
  for (const lineItem of lineItems) {
    await db.insert(transactionItemsTable).values({
      transactionId: transaction.id,
      productId: lineItem.productId,
      productName: lineItem.productName,
      productSku: lineItem.productSku,
      quantity: lineItem.quantity,
      unitPrice: lineItem.unitPrice.toFixed(2),
      lineTotal: lineItem.lineTotal.toFixed(2),
    });
  }

  // Deduct stock
  for (const item of items) {
    const product = productMap.get(item.productId)!;
    await db
      .update(productsTable)
      .set({ stockQuantity: product.stockQuantity - item.quantity })
      .where(eq(productsTable.id, item.productId));
  }

  // Return with items
  const savedItems = await db
    .select()
    .from(transactionItemsTable)
    .where(eq(transactionItemsTable.transactionId, transaction.id));

  res.status(201).json({
    ...formatTransaction(transaction),
    items: savedItems.map(formatItem),
  });
});

router.get("/transactions/:id", async (req, res): Promise<void> => {
  const params = GetTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [transaction] = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.id, params.data.id));

  if (!transaction) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  const items = await db
    .select()
    .from(transactionItemsTable)
    .where(eq(transactionItemsTable.transactionId, transaction.id));

  res.json({
    ...formatTransaction(transaction),
    items: items.map(formatItem),
  });
});

export default router;
