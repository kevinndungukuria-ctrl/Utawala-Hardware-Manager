import { Layout } from "@/components/layout";
import { useState } from "react";
import { 
  useListTransactions, 
  useGetTransaction,
  getListTransactionsQueryKey,
  getGetTransactionQueryKey
} from "@workspace/api-client-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Sales() {
  const { data: transactions, isLoading } = useListTransactions({ limit: 100 }, { query: { queryKey: getListTransactionsQueryKey({ limit: 100 }) } });
  
  const [selectedTxId, setSelectedTxId] = useState<number | null>(null);

  return (
    <Layout>
      <div className="p-8 max-w-7xl mx-auto w-full space-y-6">
        <h2 className="text-3xl font-bold tracking-tight">Sales History</h2>

        <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ref ID</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">Tax</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(10)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                  </TableRow>
                ))
              ) : transactions?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No transactions found
                  </TableCell>
                </TableRow>
              ) : (
                transactions?.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-sm font-medium">{tx.transactionRef}</TableCell>
                    <TableCell>{formatDate(tx.createdAt)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-muted">
                        {tx.paymentMethod}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(tx.subtotal)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(tx.taxAmount)}</TableCell>
                    <TableCell className="text-right font-bold text-primary">{formatCurrency(tx.total)}</TableCell>
                    <TableCell>
                      <Button variant="secondary" size="sm" onClick={() => setSelectedTxId(tx.id)}>
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      
      <TransactionDetailsDialog id={selectedTxId} onClose={() => setSelectedTxId(null)} />
    </Layout>
  );
}

function TransactionDetailsDialog({ id, onClose }: { id: number | null, onClose: () => void }) {
  const { data: details, isLoading } = useGetTransaction(id!, { 
    query: { 
      enabled: !!id, 
      queryKey: getGetTransactionQueryKey(id!) 
    } 
  });

  return (
    <Dialog open={!!id} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Transaction Details</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-8 w-1/3 ml-auto" />
          </div>
        ) : details ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm bg-muted/50 p-4 rounded-lg">
              <div>
                <span className="text-muted-foreground block mb-1">Reference ID</span>
                <span className="font-mono font-medium">{details.transactionRef}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-1">Date & Time</span>
                <span className="font-medium">{formatDate(details.createdAt)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-1">Payment Method</span>
                <Badge variant="outline">{details.paymentMethod}</Badge>
              </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {details.items.map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="font-mono text-xs">{item.productSku}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(item.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-2 border-t pt-4 w-1/2 ml-auto">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(details.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span className="text-destructive">-{formatCurrency(details.discount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">VAT ({(details.taxRate * 100).toFixed(0)}%)</span>
                <span>{formatCurrency(details.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t text-primary">
                <span>Total</span>
                <span>{formatCurrency(details.total)}</span>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
