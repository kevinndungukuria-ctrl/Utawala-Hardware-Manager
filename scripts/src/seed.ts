import { db, productsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const products = [
  { sku: "EL-001", name: "PVC Conduit 20mm x 3m", category: "Electrical", costPrice: "85.00", sellingPrice: "120.00", stockQuantity: 200, minStockThreshold: 30, unit: "Pcs" },
  { sku: "EL-002", name: "MCB 32A Single Pole", category: "Electrical", costPrice: "320.00", sellingPrice: "450.00", stockQuantity: 45, minStockThreshold: 10, unit: "Pcs" },
  { sku: "EL-003", name: "2.5mm Twin & Earth Cable (100m Roll)", category: "Electrical", costPrice: "3800.00", sellingPrice: "4800.00", stockQuantity: 15, minStockThreshold: 5, unit: "Rolls" },
  { sku: "EL-004", name: "Single Switch Socket 13A", category: "Electrical", costPrice: "150.00", sellingPrice: "220.00", stockQuantity: 80, minStockThreshold: 20, unit: "Pcs" },
  { sku: "PL-001", name: "PVC Pipe 1.5 inch x 3m", category: "Plumbing", costPrice: "180.00", sellingPrice: "250.00", stockQuantity: 120, minStockThreshold: 25, unit: "Pcs" },
  { sku: "PL-002", name: "PVC Pipe 2 inch x 3m", category: "Plumbing", costPrice: "220.00", sellingPrice: "310.00", stockQuantity: 90, minStockThreshold: 20, unit: "Pcs" },
  { sku: "PL-003", name: "Ball Valve 3/4 inch Brass", category: "Plumbing", costPrice: "380.00", sellingPrice: "520.00", stockQuantity: 35, minStockThreshold: 10, unit: "Pcs" },
  { sku: "PL-004", name: "PVC Elbow 1.5 inch (10 pack)", category: "Plumbing", costPrice: "120.00", sellingPrice: "180.00", stockQuantity: 60, minStockThreshold: 15, unit: "Pcs" },
  { sku: "TL-001", name: "Claw Hammer 500g", category: "Tools", costPrice: "350.00", sellingPrice: "520.00", stockQuantity: 25, minStockThreshold: 8, unit: "Pcs" },
  { sku: "TL-002", name: "Tape Measure 5m", category: "Tools", costPrice: "280.00", sellingPrice: "400.00", stockQuantity: 40, minStockThreshold: 10, unit: "Pcs" },
  { sku: "TL-003", name: "Spirit Level 600mm", category: "Tools", costPrice: "420.00", sellingPrice: "620.00", stockQuantity: 18, minStockThreshold: 5, unit: "Pcs" },
  { sku: "TL-004", name: "Wheelbarrow 90L", category: "Tools", costPrice: "3500.00", sellingPrice: "4800.00", stockQuantity: 6, minStockThreshold: 3, unit: "Pcs" },
  { sku: "CE-001", name: "Bamburi Cement OPC 50kg", category: "Cement", costPrice: "620.00", sellingPrice: "750.00", stockQuantity: 150, minStockThreshold: 30, unit: "Bags" },
  { sku: "CE-002", name: "Savanna Cement 50kg", category: "Cement", costPrice: "600.00", sellingPrice: "720.00", stockQuantity: 80, minStockThreshold: 20, unit: "Bags" },
  { sku: "CE-003", name: "Portland Cement 50kg", category: "Cement", costPrice: "590.00", sellingPrice: "710.00", stockQuantity: 5, minStockThreshold: 20, unit: "Bags" },
  { sku: "TI-001", name: "Deformed Bar 12mm x 12m", category: "Timber", costPrice: "1400.00", sellingPrice: "1750.00", stockQuantity: 200, minStockThreshold: 50, unit: "Pcs" },
  { sku: "TI-002", name: "Deformed Bar 16mm x 12m", category: "Timber", costPrice: "2400.00", sellingPrice: "2900.00", stockQuantity: 120, minStockThreshold: 30, unit: "Pcs" },
  { sku: "TI-003", name: "Hard Board 2440x1220x3mm", category: "Timber", costPrice: "450.00", sellingPrice: "620.00", stockQuantity: 45, minStockThreshold: 10, unit: "Pcs" },
  { sku: "PA-001", name: "Crown Paint Silk 4L (White)", category: "Paints", costPrice: "1200.00", sellingPrice: "1600.00", stockQuantity: 30, minStockThreshold: 8, unit: "Pcs" },
  { sku: "PA-002", name: "Sadolin Wood Varnish 1L", category: "Paints", costPrice: "680.00", sellingPrice: "950.00", stockQuantity: 20, minStockThreshold: 5, unit: "Pcs" },
  { sku: "HW-001", name: "4 inch Hinges (Pair)", category: "Hardware", costPrice: "120.00", sellingPrice: "180.00", stockQuantity: 100, minStockThreshold: 20, unit: "Pcs" },
  { sku: "HW-002", name: "Heavy Duty Padlock 60mm", category: "Hardware", costPrice: "450.00", sellingPrice: "650.00", stockQuantity: 35, minStockThreshold: 10, unit: "Pcs" },
  { sku: "HW-003", name: "Roofing Nails 4 inch (1kg)", category: "Hardware", costPrice: "140.00", sellingPrice: "200.00", stockQuantity: 3, minStockThreshold: 15, unit: "Kgs" },
  { sku: "HW-004", name: "Wire Mesh Gauge 14 (30x30m)", category: "Hardware", costPrice: "12000.00", sellingPrice: "15000.00", stockQuantity: 8, minStockThreshold: 3, unit: "Rolls" },
];

async function seed() {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable);

  if (count > 0) {
    console.log(`Database already has ${count} products — skipping seed.`);
    process.exit(0);
  }

  console.log("Seeding products...");
  await db.insert(productsTable).values(products);
  console.log(`Seeded ${products.length} products successfully.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
