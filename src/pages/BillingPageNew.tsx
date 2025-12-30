import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Minus, Trash2, Search, Barcode, CreditCard, Banknote, Smartphone, Receipt, Printer, User } from 'lucide-react';
import PatientDetailsForm from '@/components/billing/PatientDetailsForm';
import InvoiceDialog from '@/components/billing/InvoiceDialog';

interface CartItem {
  medicineId: string;
  batchId: string;
  medicineName: string;
  batchNumber: string;
  hsnCode?: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  gstAmount: number;
  discount: number;
  total: number;
  maxQty: number;
}

interface Patient {
  id?: string;
  name: string;
  mobile: string;
  gender?: string;
  age?: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  abha_address?: string;
  abha_number?: string;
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
  const [lastBill, setLastBill] = useState<any>(null);

  // Fetch medicines with inventory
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

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,barcode.eq.${searchTerm}`);
      }

      const { data, error } = await query.limit(20);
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

      const finalPatientName = selectedPatient?.name || patientName || null;
      const finalPatientPhone = selectedPatient?.mobile || patientPhone || null;

      // Create bill
      const { data: bill, error: billError } = await supabase
        .from('bills')
        .insert({
          bill_number: `BILL-${Date.now()}`,
          patient_id: selectedPatient?.id || null,
          patient_name: finalPatientName,
          patient_phone: finalPatientPhone,
          patient_address: selectedPatient?.address ? 
            `${selectedPatient.address}, ${selectedPatient.city || ''} ${selectedPatient.state || ''} ${selectedPatient.pincode || ''}` : null,
          patient_gender: selectedPatient?.gender || null,
          patient_age: selectedPatient?.age || null,
          patient_abha_number: selectedPatient?.abha_number || null,
          patient_abha_address: selectedPatient?.abha_address || null,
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

      return { 
        bill,
        items: cart.map(item => ({
          medicine_name: item.medicineName,
          batch_number: item.batchNumber,
          hsn_code: item.hsnCode,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          gst_rate: item.gstRate,
          gst_amount: item.gstAmount,
          discount: item.discount,
          total: item.total
        }))
      };
    },
    onSuccess: (data) => {
      // Prepare invoice data
      const bill = data.bill as any;
      const invoiceData = {
        bill_number: bill.bill_number,
        bill_date: bill.created_at,
        patient_name: bill.patient_name,
        patient_phone: bill.patient_phone,
        patient_address: bill.patient_address,
        patient_gender: bill.patient_gender || '',
        patient_age: bill.patient_age || '',
        patient_abha_number: bill.patient_abha_number || '',
        patient_abha_address: bill.patient_abha_address || '',
        items: data.items,
        subtotal: Number(bill.subtotal),
        gst_amount: Number(bill.gst_amount),
        discount_amount: Number(bill.discount_amount || 0),
        total_amount: Number(bill.total_amount),
        payment_method: bill.payment_method
      };

      setLastBill(invoiceData);
      setShowInvoice(true);

      toast.success(`Bill ${bill.bill_number} created successfully!`);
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
      const gstAmount = (batch.selling_price * (batch.gst_rate || medicine.gst_rate || 12)) / 100;
      setCart([...cart, {
        medicineId: medicine.id,
        batchId: batch.id,
        medicineName: medicine.name,
        batchNumber: batch.batch_number,
        hsnCode: medicine.hsn_code,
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

  const handlePatientSelect = (patient: Patient | null) => {
    setSelectedPatient(patient);
    if (patient) {
      setPatientName(patient.name);
      setPatientPhone(patient.mobile);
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
        <Badge variant="outline" className="text-primary border-primary">
          <Receipt className="w-4 h-4 mr-1" />
          Fast Billing
        </Badge>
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
              {medicines?.map((medicine: any) => (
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
              ))}
              {medicines?.length === 0 && searchTerm && (
                <p className="text-center text-muted-foreground py-4">No medicines found</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Patient Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-4 h-4" />
              Patient Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PatientDetailsForm 
              onPatientSelect={handlePatientSelect}
              initialPhone={patientPhone}
              initialName={patientName}
            />

            {/* Quick entry if no patient selected */}
            {!selectedPatient && (
              <>
                <div className="relative">
                  <p className="text-xs text-muted-foreground mb-1">Or quick entry:</p>
                  <Input
                    placeholder="Patient Name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                  />
                </div>
                <Input
                  placeholder="Phone Number"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                />
              </>
            )}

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
                    <p className="text-green-600">Discount: -₹{discountAmount.toFixed(2)}</p>
                  )}
                  <p className="text-2xl font-bold text-primary">Total: ₹{grandTotal.toFixed(2)}</p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <Button
                  size="lg"
                  onClick={() => createBillMutation.mutate()}
                  disabled={createBillMutation.isPending}
                  className="px-8 gap-2"
                >
                  <Receipt className="w-4 h-4" />
                  {createBillMutation.isPending ? 'Processing...' : 'Generate Bill & Print Invoice'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Invoice Dialog */}
      <InvoiceDialog
        open={showInvoice}
        onClose={() => setShowInvoice(false)}
        invoiceData={lastBill}
      />
    </div>
  );
};

export default BillingPage;
