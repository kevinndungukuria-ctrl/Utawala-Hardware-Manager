import { Layout } from "@/components/layout";
import { useState, useMemo } from "react";
import { 
  useListProducts, 
  useCreateTransaction,
  getListProductsQueryKey,
  Product,
  TransactionInputPaymentMethod,
  TransactionInput
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/format";
import { Search, Plus, Minus, X, Receipt } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

interface CartItem {
  product: Product;
  quantity: number;
}

export default function POS() {
  const [search, setSearch] = useState("");
  const { data: products, isLoading } = useListProducts({ search }, { query: { queryKey: getListProductsQueryKey({ search }) } });
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [taxRate] = useState<number>(0.16); // 16% default VAT
  
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<any>(null);

  const createTransaction = useCreateTransaction();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const subtotal = useMemo(() => cart.reduce((acc, item) => acc + (item.product.sellingPrice * item.quantity), 0), [cart]);
  const discountAmount = useMemo(() => (subtotal * discount) / 100, [subtotal, discount]);
  const subtotalAfterDiscount = subtotal - discountAmount;
  const taxAmount = useMemo(() => subtotalAfterDiscount * taxRate, [subtotalAfterDiscount, taxRate]);
  const total = subtotalAfterDiscount + taxAmount;

  const handleCheckout = (paymentMethod: TransactionInputPaymentMethod) => {
    const payload: TransactionInput = {
      paymentMethod,
      taxRate,
      discount: discountAmount,
      items: cart.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      }))
    };

    createTransaction.mutate({ data: payload }, {
      onSuccess: (data) => {
        setLastTransaction(data);
        setCheckoutOpen(false);
        setReceiptOpen(true);
        setCart([]);
        setDiscount(0);
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Transaction successful" });
      },
      onError: () => {
        toast({ title: "Transaction failed", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh)] overflow-hidden">
        {/* Products Section */}
        <div className="flex-1 flex flex-col bg-muted/20">
          <div className="p-4 border-b bg-card">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input 
                placeholder="Search products, scan barcode..." 
                className="pl-10 h-12 text-lg bg-background"
                value={search}
                onChange={e => setSearch(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <ScrollArea className="flex-1 p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products?.map(product => (
                <Card 
                  key={product.id} 
                  className={`cursor-pointer transition-colors hover:border-primary ${product.stockQuantity <= 0 ? 'opacity-50 pointer-events-none' : ''}`}
                  onClick={() => product.stockQuantity > 0 && addToCart(product)}
                >
                  <CardContent className="p-4 flex flex-col h-full justify-between gap-2">
                    <div>
                      <div className="text-xs text-muted-foreground font-mono mb-1">{product.sku}</div>
                      <div className="font-semibold leading-tight line-clamp-2">{product.name}</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-primary">{formatCurrency(product.sellingPrice)}</div>
                      <div className="text-sm text-muted-foreground">{product.stockQuantity} {product.unit} in stock</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Cart Section */}
        <div className="w-[400px] bg-card border-l flex flex-col shadow-xl z-10">
          <div className="p-4 border-b flex justify-between items-center bg-sidebar-primary text-sidebar-primary-foreground">
            <h2 className="font-bold flex items-center gap-2">
              <Receipt className="h-5 w-5" /> Current Order
            </h2>
            <div className="bg-white/20 px-2 py-1 rounded text-sm font-medium">
              {cart.length} items
            </div>
          </div>
          
          <ScrollArea className="flex-1">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8 text-center space-y-4">
                <Receipt className="h-12 w-12 opacity-20" />
                <p>Order is empty. Scan or search for products to add them.</p>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                {cart.map((item, index) => (
                  <div key={`${item.product.id}-${index}`} className="flex flex-col gap-2">
                    <div className="flex justify-between items-start">
                      <div className="font-medium text-sm pr-4">{item.product.name}</div>
                      <div className="font-semibold">{formatCurrency(item.product.sellingPrice * item.quantity)}</div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-muted-foreground font-mono">{formatCurrency(item.product.sellingPrice)} / {item.product.unit}</div>
                      <div className="flex items-center gap-2 bg-muted rounded-md p-1">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.product.id, -1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center font-medium text-sm">{item.quantity}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.product.id, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive ml-2 hover:text-destructive hover:bg-destructive/10" onClick={() => removeFromCart(item.product.id)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    {index < cart.length - 1 && <Separator className="mt-2" />}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="p-4 bg-muted/30 border-t space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Discount (%)</span>
                <Input 
                  type="number" 
                  value={discount} 
                  onChange={e => setDiscount(Number(e.target.value))}
                  className="w-20 h-8 text-right"
                  min={0} max={100}
                />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT (16%)</span>
                <span className="font-medium">{formatCurrency(taxAmount)}</span>
              </div>
            </div>
            
            <Separator />
            
            <div className="flex justify-between items-center text-xl font-bold">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(total)}</span>
            </div>

            <Button 
              className="w-full h-14 text-lg font-bold" 
              disabled={cart.length === 0}
              onClick={() => setCheckoutOpen(true)}
            >
              Checkout {formatCurrency(total)}
            </Button>
          </div>
        </div>
      </div>

      {/* Checkout Dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Complete Payment</DialogTitle>
          </DialogHeader>
          <div className="py-6">
            <div className="text-center mb-8">
              <div className="text-sm text-muted-foreground">Total Amount Due</div>
              <div className="text-4xl font-bold text-primary tracking-tight">{formatCurrency(total)}</div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Button 
                variant="outline" 
                className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                onClick={() => handleCheckout(TransactionInputPaymentMethod.Cash)}
                disabled={createTransaction.isPending}
              >
                <div className="text-2xl">💵</div>
                Cash
              </Button>
              <Button 
                variant="outline" 
                className="h-24 flex flex-col gap-2 hover:border-[#4CAF50] hover:bg-[#4CAF50]/5"
                onClick={() => handleCheckout(TransactionInputPaymentMethod.MobileMoney)}
                disabled={createTransaction.isPending}
              >
                <div className="text-2xl">📱</div>
                M-Pesa
              </Button>
              <Button 
                variant="outline" 
                className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                onClick={() => handleCheckout(TransactionInputPaymentMethod.Card)}
                disabled={createTransaction.isPending}
              >
                <div className="text-2xl">💳</div>
                Card
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={receiptOpen} onOpenChange={(open) => {
        if (!open) {
          setReceiptOpen(false);
          setLastTransaction(null);
        }
      }}>
        <DialogContent className="sm:max-w-[400px]">
          <div className="p-6 bg-white text-black font-mono text-sm" id="receipt">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold">UTAWALA HARDWARE</h2>
              <p>P.O. Box 12345, Nairobi</p>
              <p>Tel: +254 700 000000</p>
              <p>PIN: P000000000A</p>
            </div>
            
            <div className="mb-4 space-y-1">
              <div className="flex justify-between"><span>Ref:</span> <span>{lastTransaction?.transactionRef}</span></div>
              <div className="flex justify-between"><span>Date:</span> <span>{lastTransaction ? formatDate(lastTransaction.createdAt) : ''}</span></div>
              <div className="flex justify-between"><span>Method:</span> <span>{lastTransaction?.paymentMethod}</span></div>
            </div>

            <div className="border-t border-b border-dashed border-gray-300 py-2 mb-4">
              <div className="flex justify-between font-bold mb-2">
                <span className="w-1/2">Item</span>
                <span className="w-1/4 text-center">Qty</span>
                <span className="w-1/4 text-right">Total</span>
              </div>
              {cart.map((item, i) => (
                <div key={i} className="flex justify-between items-start mb-1">
                  <span className="w-1/2 pr-2">{item.product.name}</span>
                  <span className="w-1/4 text-center">{item.quantity}</span>
                  <span className="w-1/4 text-right">{formatCurrency(item.product.sellingPrice * item.quantity).replace('KSh', '')}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-right">
              <div className="flex justify-between"><span>Subtotal:</span> <span>{formatCurrency(subtotal)}</span></div>
              {discountAmount > 0 && <div className="flex justify-between"><span>Discount:</span> <span>-{formatCurrency(discountAmount)}</span></div>}
              <div className="flex justify-between"><span>VAT (16%):</span> <span>{formatCurrency(taxAmount)}</span></div>
              <div className="flex justify-between font-bold text-lg pt-2 mt-2 border-t border-dashed border-gray-300">
                <span>TOTAL:</span> <span>{formatCurrency(total)}</span>
              </div>
            </div>
            
            <div className="text-center mt-8 space-y-1">
              <p>Thank you for shopping with us!</p>
              <p>Goods once sold are not returnable.</p>
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={() => window.print()}>Print Receipt</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
