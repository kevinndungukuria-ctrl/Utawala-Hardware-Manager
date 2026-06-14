import { Layout } from "@/components/layout";
import { 
  useGetDashboardSummary, 
  useGetSalesTrend, 
  useGetTopProducts,
  useListLowStockProducts
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { 
  TrendingUp, 
  CreditCard, 
  AlertTriangle, 
  PackageX
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: salesTrend, isLoading: loadingTrend } = useGetSalesTrend();
  const { data: topProducts, isLoading: loadingTopProducts } = useGetTopProducts();
  const { data: lowStockProducts, isLoading: loadingLowStock } = useListLowStockProducts();

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard Overview</h2>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <SummaryCard 
            title="Today's Sales" 
            value={summary ? formatCurrency(summary.todaySales) : ""} 
            icon={TrendingUp} 
            loading={loadingSummary} 
          />
          <SummaryCard 
            title="Monthly Sales" 
            value={summary ? formatCurrency(summary.monthSales) : ""} 
            icon={CreditCard} 
            loading={loadingSummary} 
          />
          <SummaryCard 
            title="Today's Transactions" 
            value={summary?.todayTransactions.toString() || ""} 
            icon={CreditCard} 
            loading={loadingSummary} 
          />
          <SummaryCard 
            title="Low/Out of Stock" 
            value={summary ? `${summary.lowStockCount} / ${summary.outOfStockCount}` : ""} 
            icon={AlertTriangle} 
            loading={loadingSummary} 
            destructive={(summary?.outOfStockCount || 0) > 0}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-7">
          <Card className="col-span-7 lg:col-span-4">
            <CardHeader>
              <CardTitle>Sales Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingTrend ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `KSh ${value/1000}k`}
                      />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        labelStyle={{ color: 'hsl(var(--foreground))' }}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 'var(--radius)'
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="sales" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2} 
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-7 lg:col-span-3">
            <CardHeader>
              <CardTitle>Top Selling Products</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingTopProducts ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {topProducts?.map((product) => (
                    <div key={product.productId} className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{product.productName}</p>
                        <p className="text-sm text-muted-foreground">{product.productSku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-primary">{formatCurrency(product.totalRevenue)}</p>
                        <p className="text-sm text-muted-foreground">{product.totalQuantity} sold</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingLowStock ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : lowStockProducts?.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                All products are sufficiently stocked.
              </div>
            ) : (
              <div className="space-y-4">
                {lowStockProducts?.map((product) => (
                  <div key={product.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground font-mono">{product.sku}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-medium">{product.stockQuantity} {product.unit}</p>
                        <p className="text-xs text-muted-foreground">Min: {product.minStockThreshold}</p>
                      </div>
                      <Badge variant={product.stockQuantity === 0 ? "destructive" : "secondary"}>
                        {product.stockQuantity === 0 ? "Out of Stock" : "Low Stock"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function SummaryCard({ title, value, icon: Icon, loading, destructive }: { title: string, value: string, icon: any, loading: boolean, destructive?: boolean }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${destructive ? 'text-destructive' : 'text-muted-foreground'}`} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className={`text-2xl font-bold tracking-tight ${destructive ? 'text-destructive' : ''}`}>{value}</div>
        )}
      </CardContent>
    </Card>
  );
}
