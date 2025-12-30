import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Plus, Minus, Trash2, Search, Barcode, CreditCard, Banknote, Smartphone, Receipt, History, Package } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import PatientSelector from '@/components/billing/PatientSelector';
import InvoiceGenerator from '@/components/billing/InvoiceGenerator';
import { format } from 'date-fns';

interface CartItem {
  medicineId: string;
  batchId: string;
  medicineName: string;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  gstAmount: number;
  discount: number;
  total: number;
  maxQty: number;
}

interface Patient {
  id: string;
  name: string;
  mobile: string;
  gender?: string;
  age?: number;
  address?: string;
  abha_address?: string;
  abha_number?: string;
  email?: string;
}

const BillingPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi'>('cash');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [showPurchaseHistory, setShowPurchaseHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');

  // Fetch purchase history
  const { data: purchaseHistory, refetch: refetchHistory } = useQuery({
    queryKey: ['purchase-history', historySearch],
    queryFn: async () => {
      if (!historySearch.trim()) return [];
      
      const { data, error } = await supabase
        .from('bills')
        .select(`
          id,
          bill_number,
          patient_name,
          patient_phone,
          total_amount,
          created_at,
          bill_items (
            id,
            quantity,
            unit_price,
            total,
            medicine:medicines (name),
            batch:inventory_batches (batch_number)
          )
        `)
        .or(`bill_number.ilike.%${historySearch}%,patient_phone.ilike.%${historySearch}%,patient_name.ilike.%${historySearch}%`)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data || [];
    },
    enabled: historySearch.trim().length > 2
  });

  // Fetch medicines with inventory - show all by default
  const { data: medicines } = useQuery({
    queryKey: ['medicines-with-stock', searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('medicines')
        .select(`
          *,
          inventory_batches (
            id, batch_number, quantity, selling_price, mrp, gst_rate, expiry_date
          )
        `)
        .order('name');

      // Only apply search filter if there's a search term
      if (searchTerm && searchTerm.trim() !== '') {
        query = query.or(`name.ilike.%${searchTerm}%,barcode.eq.${searchTerm},generic_name.ilike.%${searchTerm}%,manufacturer.ilike.%${searchTerm}%`);
      }

      const { data, error } = await query.limit(50);  // Show up to 50 medicines
      if (error) throw error;
      return data?.filter(m => m.inventory_batches?.some((b: any) => b.quantity > 0 && new Date(b.expiry_date) > new Date())) || [];
    }
  });

  // Create bill mutation
  const createBillMutation = useMutation({
    mutationFn: async () => {
      const subtotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      const gstAmount = cart.reduce((sum, item) => sum + item.gstAmount, 0);
      const discountAmount = subtotal * (discountPercent / 100);
      const totalAmount = subtotal + gstAmount - discountAmount;

      // Create bill
      const { data: bill, error: billError } = await supabase
        .from('bills')
        .insert({
          bill_number: `BILL-${Date.now()}`,
          patient_name: selectedPatient?.name || patientName || null,
          patient_phone: selectedPatient?.mobile || patientPhone || null,
          patient_gender: selectedPatient?.gender || null,
          patient_age: selectedPatient?.age || null,
          subtotal,
          gst_amount: gstAmount,
          discount_amount: discountAmount,
          total_amount: totalAmount,
          payment_method: paymentMethod,
          status: 'completed'
        } as any)
        .select()
        .single();

      if (billError) throw billError;

      // Create bill items
      const billItems = cart.map(item => ({
        bill_id: bill.id,
        medicine_id: item.medicineId,
        batch_id: item.batchId,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        gst_rate: item.gstRate,
        gst_amount: item.gstAmount,
        discount: item.discount,
        total: item.total
      }));

      const { error: itemsError } = await supabase
        .from('bill_items')
        .insert(billItems);

      if (itemsError) throw itemsError;

      // Reduce inventory
      for (const item of cart) {
        const { error: updateError } = await supabase
          .from('inventory_batches')
          .update({ quantity: item.maxQty - item.quantity })
          .eq('id', item.batchId);
        
        if (updateError) throw updateError;
      }

      return bill;
    },
    onSuccess: (bill) => {
      toast.success(`Bill ${bill.bill_number} created successfully!`);
      
      // Recalculate values for invoice (using current cart state before clearing)
      const invoiceSubtotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      const invoiceGstAmount = cart.reduce((sum, item) => sum + item.gstAmount, 0);
      const invoiceDiscountAmount = invoiceSubtotal * (discountPercent / 100);
      const invoiceGrandTotal = invoiceSubtotal + invoiceGstAmount - invoiceDiscountAmount;
      
      // Prepare invoice data
      const invoiceItems = cart.map(item => ({
        medicineName: item.medicineName,
        batchNumber: item.batchNumber,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        gstRate: item.gstRate,
        gstAmount: item.gstAmount,
        total: item.total
      }));

      const invoice = {
        billNumber: bill.bill_number,
        date: new Date(),
        patientName: selectedPatient?.name || patientName || undefined,
        patientPhone: selectedPatient?.mobile || patientPhone || undefined,
        patientAddress: selectedPatient?.address || undefined,
        patientAge: selectedPatient?.age || undefined,
        patientGender: selectedPatient?.gender || undefined,
        items: invoiceItems,
        subtotal: invoiceSubtotal,
        gstAmount: invoiceGstAmount,
        discountAmount: invoiceDiscountAmount,
        grandTotal: invoiceGrandTotal,
        paymentMethod
      };

      setInvoiceData(invoice);
      setShowInvoice(true);
      
      setCart([]);
      setSelectedPatient(null);
      setPatientName('');
      setPatientPhone('');
      setDiscountPercent(0);
      queryClient.invalidateQueries({ queryKey: ['medicines-with-stock'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create bill');
    }
  });

  const addToCart = (medicine: any, batch: any) => {
    const existingIndex = cart.findIndex(item => item.batchId === batch.id);
    
    if (existingIndex >= 0) {
      const updated = [...cart];
      if (updated[existingIndex].quantity < batch.quantity) {
        updated[existingIndex].quantity += 1;
        updated[existingIndex].gstAmount = (updated[existingIndex].unitPrice * updated[existingIndex].quantity * updated[existingIndex].gstRate) / 100;
        updated[existingIndex].total = updated[existingIndex].unitPrice * updated[existingIndex].quantity + updated[existingIndex].gstAmount;
        setCart(updated);
      } else {
        toast.error('Maximum quantity reached');
      }
    } else {
      const gstAmount = (batch.selling_price * batch.gst_rate) / 100;
      setCart([...cart, {
        medicineId: medicine.id,
        batchId: batch.id,
        medicineName: medicine.name,
        batchNumber: batch.batch_number,
        quantity: 1,
        unitPrice: parseFloat(batch.selling_price),
        gstRate: parseFloat(batch.gst_rate || medicine.gst_rate || 12),
        gstAmount,
        discount: 0,
        total: parseFloat(batch.selling_price) + gstAmount,
        maxQty: batch.quantity
      }]);
    }
  };

  const updateQuantity = (index: number, delta: number) => {
    const updated = [...cart];
    const newQty = updated[index].quantity + delta;
    
    if (newQty > 0 && newQty <= updated[index].maxQty) {
      updated[index].quantity = newQty;
      updated[index].gstAmount = (updated[index].unitPrice * newQty * updated[index].gstRate) / 100;
      updated[index].total = updated[index].unitPrice * newQty + updated[index].gstAmount;
      setCart(updated);
    } else if (newQty <= 0) {
      removeFromCart(index);
    }
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const handleBarcodeSearch = () => {
    if (barcodeInput) {
      setSearchTerm(barcodeInput);
      setBarcodeInput('');
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const totalGst = cart.reduce((sum, item) => sum + item.gstAmount, 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const grandTotal = subtotal + totalGst - discountAmount;

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Billing</h1>
        <div className="flex gap-2">
          <Dialog open={showPurchaseHistory} onOpenChange={setShowPurchaseHistory}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <History className="w-4 h-4" />
                Purchase History
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <History className="w-5 h-5" />
                  Purchase History Lookup
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by bill number, phone, or patient name..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                {purchaseHistory && purchaseHistory.length > 0 ? (
                  <div className="space-y-4">
                    {purchaseHistory.map((bill: any) => (
                      <Card key={bill.id} className="overflow-hidden">
                        <CardHeader className="py-3 bg-muted/50">
                          <div className="flex justify-between items-center">
                            <div>
                              <CardTitle className="text-sm font-medium">{bill.bill_number}</CardTitle>
                              <CardDescription className="text-xs">
                                {bill.patient_name || 'Walk-in'} {bill.patient_phone ? `| ${bill.patient_phone}` : ''}
                              </CardDescription>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline">{format(new Date(bill.created_at), 'dd MMM yyyy')}</Badge>
                              <p className="text-sm font-bold text-primary mt-1">₹{parseFloat(bill.total_amount).toFixed(2)}</p>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="py-2">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="py-2">Medicine</TableHead>
                                <TableHead className="py-2">Batch</TableHead>
                                <TableHead className="py-2 text-right">Qty</TableHead>
                                <TableHead className="py-2 text-right">Price</TableHead>
                                <TableHead className="py-2 text-right">Total</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {bill.bill_items?.map((item: any) => (
                                <TableRow key={item.id}>
                                  <TableCell className="py-1 font-medium">{item.medicine?.name || 'N/A'}</TableCell>
                                  <TableCell className="py-1">{item.batch?.batch_number || 'N/A'}</TableCell>
                                  <TableCell className="py-1 text-right">{item.quantity}</TableCell>
                                  <TableCell className="py-1 text-right">₹{parseFloat(item.unit_price).toFixed(2)}</TableCell>
                                  <TableCell className="py-1 text-right">₹{parseFloat(item.total).toFixed(2)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : historySearch.length > 2 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No purchase history found</p>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <History className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Enter at least 3 characters to search</p>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
          <Badge variant="outline" className="text-primary border-primary">
            <Receipt className="w-4 h-4 mr-1" />
            Fast Billing
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Medicine Search */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Add Medicines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search medicine by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Barcode className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Scan Barcode</DialogTitle>
                  </DialogHeader>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter or scan barcode..."
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleBarcodeSearch()}
                      autoFocus
                    />
                    <Button onClick={handleBarcodeSearch}>Search</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {(!medicines || medicines.length === 0) ? (
                <p className="text-center text-muted-foreground py-4">
                  {searchTerm ? 'No medicines found matching your search' : 'No medicines with stock available'}
                </p>
              ) : (
                medicines?.map((medicine: any) => (
                <div key={medicine.id} className="border border-border rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-medium text-foreground">{medicine.name}</p>
                      <p className="text-xs text-muted-foreground">{medicine.manufacturer}</p>
                    </div>
                    <Badge variant="secondary">GST {medicine.gst_rate}%</Badge>
                  </div>
                  <div className="space-y-1">
                    {medicine.inventory_batches
                      ?.filter((b: any) => b.quantity > 0 && new Date(b.expiry_date) > new Date())
                      .map((batch: any) => (
                        <div key={batch.id} className="flex items-center justify-between bg-muted/50 rounded p-2 text-sm">
                          <div className="flex gap-4">
                            <span>Batch: {batch.batch_number}</span>
                            <span>Qty: {batch.quantity}</span>
                            <span>₹{batch.selling_price}</span>
                            <span className="text-muted-foreground">
                              Exp: {new Date(batch.expiry_date).toLocaleDateString()}
                            </span>
                          </div>
                          <Button size="sm" onClick={() => addToCart(medicine, batch)}>
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                  </div>
                </div>
              ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Customer Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Customer Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PatientSelector
              selectedPatient={selectedPatient}
              onSelectPatient={setSelectedPatient}
              patientName={patientName}
              patientPhone={patientPhone}
              onPatientNameChange={setPatientName}
              onPatientPhoneChange={setPatientPhone}
            />
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">Payment Method</label>
              <div className="flex gap-2">
                <Button
                  variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPaymentMethod('cash')}
                  className="flex-1"
                >
                  <Banknote className="w-4 h-4 mr-1" /> Cash
                </Button>
                <Button
                  variant={paymentMethod === 'card' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPaymentMethod('card')}
                  className="flex-1"
                >
                  <CreditCard className="w-4 h-4 mr-1" /> Card
                </Button>
                <Button
                  variant={paymentMethod === 'upi' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPaymentMethod('upi')}
                  className="flex-1"
                >
                  <Smartphone className="w-4 h-4 mr-1" /> UPI
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Cart ({cart.length} items)</CardTitle>
        </CardHeader>
        <CardContent>
          {cart.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Add medicines to cart</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cart.map((item, index) => (
                    <TableRow key={item.batchId}>
                      <TableCell className="font-medium">{item.medicineName}</TableCell>
                      <TableCell>{item.batchNumber}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQuantity(index, -1)}>
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="w-8 text-center">{item.quantity}</span>
                          <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQuantity(index, 1)}>
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">₹{item.unitPrice.toFixed(2)}</TableCell>
                      <TableCell className="text-right">₹{item.gstAmount.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium">₹{item.total.toFixed(2)}</TableCell>
                      <TableCell>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => removeFromCart(index)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-6 flex justify-between items-end">
                <div className="w-32">
                  <label className="text-sm text-muted-foreground mb-1 block">Discount %</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="text-right space-y-1">
                  <p className="text-muted-foreground">Subtotal: ₹{subtotal.toFixed(2)}</p>
                  <p className="text-muted-foreground">GST: ₹{totalGst.toFixed(2)}</p>
                  {discountAmount > 0 && (
                    <p className="text-success-main">Discount: -₹{discountAmount.toFixed(2)}</p>
                  )}
                  <p className="text-2xl font-bold text-primary">Total: ₹{grandTotal.toFixed(2)}</p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  size="lg"
                  onClick={() => createBillMutation.mutate()}
                  disabled={createBillMutation.isPending}
                  className="px-8"
                >
                  {createBillMutation.isPending ? 'Processing...' : 'Generate Bill'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Invoice Generator */}
      <InvoiceGenerator
        isOpen={showInvoice}
        onClose={() => setShowInvoice(false)}
        invoice={invoiceData}
      />
    </div>
  );
};

export default BillingPage;
