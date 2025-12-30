import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ShoppingBag, Search, Plus, Building2, Phone, FileText, Calendar, History, Package, Pill } from 'lucide-react';
import { format } from 'date-fns';

interface Vendor {
  id: string;
  name: string;
  gstin?: string;
  phone?: string;
  email?: string;
  address?: string;
  contact_person?: string;
}

interface Purchase {
  id: string;
  invoice_number: string;
  supplier_name: string;
  supplier_gstin?: string;
  subtotal: number;
  gst_amount: number;
  total_amount: number;
  purchase_date: string;
  notes?: string;
  vendor_id?: string;
  vendor?: Vendor;
}

const PurchasesPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddPurchase, setShowAddPurchase] = useState(false);
  const [showMedicineHistory, setShowMedicineHistory] = useState(false);
  const [medicineSearch, setMedicineSearch] = useState('');

  const [vendorForm, setVendorForm] = useState({
    name: '',
    gstin: '',
    phone: '',
    email: '',
    address: '',
    contact_person: ''
  });

  const [purchaseForm, setPurchaseForm] = useState({
    invoice_number: '',
    vendor_id: '',
    supplier_name: '',
    supplier_gstin: '',
    subtotal: '',
    gst_amount: '',
    total_amount: '',
    purchase_date: format(new Date(), 'yyyy-MM-dd'),
    notes: ''
  });

  // Fetch medicine purchase history from PO items
  const { data: medicineHistory } = useQuery({
    queryKey: ['medicine-purchase-history', medicineSearch],
    queryFn: async () => {
      if (!medicineSearch.trim()) return [];
      
      const { data, error } = await supabase
        .from('purchase_order_items' as any)
        .select(`
          *,
          purchase_order:po_id (
            po_number,
            status,
            created_at,
            vendor:vendor_id (name)
          )
        `)
        .ilike('medicine_name', `%${medicineSearch}%`)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data || [];
    },
    enabled: medicineSearch.trim().length > 2
  });

  // Fetch vendors
  const { data: vendors } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors' as any)
        .select('*')
        .order('name');
      if (error) throw error;
      return data as unknown as Vendor[];
    }
  });

  // Fetch purchases
  const { data: purchases, isLoading } = useQuery({
    queryKey: ['purchases', searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('purchases')
        .select('*, vendor:vendors(*)')
        .order('purchase_date', { ascending: false });

      if (searchTerm) {
        query = query.or(`invoice_number.ilike.%${searchTerm}%,supplier_name.ilike.%${searchTerm}%`);
      }

      const { data, error } = await query.limit(100);
      if (error) throw error;
      return data as unknown as Purchase[];
    }
  });

  // Add vendor mutation
  const addVendorMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from('vendors' as any)
        .insert(vendorForm)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Vendor added successfully');
      setShowAddVendor(false);
      setVendorForm({ name: '', gstin: '', phone: '', email: '', address: '', contact_person: '' });
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  // Add purchase mutation
  const addPurchaseMutation = useMutation({
    mutationFn: async () => {
      const selectedVendor = vendors?.find(v => v.id === purchaseForm.vendor_id);
      
      const { data, error } = await supabase
        .from('purchases')
        .insert({
          invoice_number: purchaseForm.invoice_number,
          vendor_id: purchaseForm.vendor_id || null,
          supplier_name: selectedVendor?.name || purchaseForm.supplier_name,
          supplier_gstin: selectedVendor?.gstin || purchaseForm.supplier_gstin || null,
          subtotal: parseFloat(purchaseForm.subtotal) || 0,
          gst_amount: parseFloat(purchaseForm.gst_amount) || 0,
          total_amount: parseFloat(purchaseForm.total_amount) || 0,
          purchase_date: purchaseForm.purchase_date,
          notes: purchaseForm.notes || null
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Purchase recorded successfully');
      setShowAddPurchase(false);
      setPurchaseForm({
        invoice_number: '',
        vendor_id: '',
        supplier_name: '',
        supplier_gstin: '',
        subtotal: '',
        gst_amount: '',
        total_amount: '',
        purchase_date: format(new Date(), 'yyyy-MM-dd'),
        notes: ''
      });
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  const handleVendorSelect = (vendorId: string) => {
    const vendor = vendors?.find(v => v.id === vendorId);
    if (vendor) {
      setPurchaseForm({
        ...purchaseForm,
        vendor_id: vendorId,
        supplier_name: vendor.name,
        supplier_gstin: vendor.gstin || ''
      });
    }
  };

  // Calculate totals
  const totalPurchases = purchases?.reduce((sum, p) => sum + p.total_amount, 0) || 0;

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <ShoppingBag className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Purchases & Vendors</h1>
        </div>
        <div className="flex gap-2">
          {/* Medicine Purchase History */}
          <Dialog open={showMedicineHistory} onOpenChange={setShowMedicineHistory}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <History className="w-4 h-4 mr-2" />
                Medicine History
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Pill className="w-5 h-5" />
                  Medicine Purchase History
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search medicine name..."
                      value={medicineSearch}
                      onChange={(e) => setMedicineSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                {medicineHistory && medicineHistory.length > 0 ? (
                  <Card>
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm">Purchase Orders for "{medicineSearch}"</CardTitle>
                      <CardDescription>{medicineHistory.length} records found</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>PO Number</TableHead>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Medicine</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Unit Price</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {medicineHistory.map((item: any) => (
                            <TableRow key={item.id}>
                              <TableCell className="font-mono">{item.purchase_order?.po_number || 'N/A'}</TableCell>
                              <TableCell>{item.purchase_order?.vendor?.name || 'N/A'}</TableCell>
                              <TableCell className="font-medium">{item.medicine_name}</TableCell>
                              <TableCell className="text-right">{item.quantity_ordered || 0}</TableCell>
                              <TableCell className="text-right">₹{(item.unit_price || 0).toFixed(2)}</TableCell>
                              <TableCell className="text-right">₹{(item.total || 0).toFixed(2)}</TableCell>
                              <TableCell>
                                <Badge variant={item.purchase_order?.status === 'received' ? 'default' : 'secondary'}>
                                  {item.purchase_order?.status || 'unknown'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {item.purchase_order?.created_at 
                                  ? format(new Date(item.purchase_order.created_at), 'dd MMM yyyy')
                                  : 'N/A'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                ) : medicineSearch.length > 2 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No purchase history found for this medicine</p>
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
          
          <Dialog open={showAddVendor} onOpenChange={setShowAddVendor}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Building2 className="w-4 h-4 mr-2" />
                Add Vendor
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Vendor</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Vendor Name *"
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({...vendorForm, name: e.target.value})}
                />
                <Input
                  placeholder="GSTIN"
                  value={vendorForm.gstin}
                  onChange={(e) => setVendorForm({...vendorForm, gstin: e.target.value})}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Phone"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({...vendorForm, phone: e.target.value})}
                  />
                  <Input
                    placeholder="Contact Person"
                    value={vendorForm.contact_person}
                    onChange={(e) => setVendorForm({...vendorForm, contact_person: e.target.value})}
                  />
                </div>
                <Input
                  placeholder="Email"
                  value={vendorForm.email}
                  onChange={(e) => setVendorForm({...vendorForm, email: e.target.value})}
                />
                <Textarea
                  placeholder="Address"
                  value={vendorForm.address}
                  onChange={(e) => setVendorForm({...vendorForm, address: e.target.value})}
                />
                <Button
                  className="w-full"
                  onClick={() => addVendorMutation.mutate()}
                  disabled={!vendorForm.name || addVendorMutation.isPending}
                >
                  {addVendorMutation.isPending ? 'Adding...' : 'Add Vendor'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showAddPurchase} onOpenChange={setShowAddPurchase}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Purchase
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record Purchase</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Invoice Number *"
                  value={purchaseForm.invoice_number}
                  onChange={(e) => setPurchaseForm({...purchaseForm, invoice_number: e.target.value})}
                />
                <Select
                  value={purchaseForm.vendor_id}
                  onValueChange={handleVendorSelect}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Vendor (or enter manually)" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors?.map((vendor) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        {vendor.name} {vendor.gstin && `(${vendor.gstin})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!purchaseForm.vendor_id && (
                  <>
                    <Input
                      placeholder="Supplier Name *"
                      value={purchaseForm.supplier_name}
                      onChange={(e) => setPurchaseForm({...purchaseForm, supplier_name: e.target.value})}
                    />
                    <Input
                      placeholder="Supplier GSTIN"
                      value={purchaseForm.supplier_gstin}
                      onChange={(e) => setPurchaseForm({...purchaseForm, supplier_gstin: e.target.value})}
                    />
                  </>
                )}
                <Input
                  type="date"
                  value={purchaseForm.purchase_date}
                  onChange={(e) => setPurchaseForm({...purchaseForm, purchase_date: e.target.value})}
                />
                <div className="grid grid-cols-3 gap-3">
                  <Input
                    type="number"
                    placeholder="Subtotal"
                    value={purchaseForm.subtotal}
                    onChange={(e) => {
                      const subtotal = parseFloat(e.target.value) || 0;
                      const gst = subtotal * 0.12;
                      setPurchaseForm({
                        ...purchaseForm,
                        subtotal: e.target.value,
                        gst_amount: gst.toFixed(2),
                        total_amount: (subtotal + gst).toFixed(2)
                      });
                    }}
                  />
                  <Input
                    type="number"
                    placeholder="GST"
                    value={purchaseForm.gst_amount}
                    onChange={(e) => setPurchaseForm({...purchaseForm, gst_amount: e.target.value})}
                  />
                  <Input
                    type="number"
                    placeholder="Total"
                    value={purchaseForm.total_amount}
                    onChange={(e) => setPurchaseForm({...purchaseForm, total_amount: e.target.value})}
                  />
                </div>
                <Textarea
                  placeholder="Notes"
                  value={purchaseForm.notes}
                  onChange={(e) => setPurchaseForm({...purchaseForm, notes: e.target.value})}
                />
                <Button
                  className="w-full"
                  onClick={() => addPurchaseMutation.mutate()}
                  disabled={!purchaseForm.invoice_number || (!purchaseForm.vendor_id && !purchaseForm.supplier_name) || addPurchaseMutation.isPending}
                >
                  {addPurchaseMutation.isPending ? 'Recording...' : 'Record Purchase'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Building2 className="w-10 h-10 text-primary" />
              <div>
                <p className="text-2xl font-bold">{vendors?.length || 0}</p>
                <p className="text-muted-foreground">Total Vendors</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <FileText className="w-10 h-10 text-info-main" />
              <div>
                <p className="text-2xl font-bold">{purchases?.length || 0}</p>
                <p className="text-muted-foreground">Total Purchases</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <ShoppingBag className="w-10 h-10 text-success-main" />
              <div>
                <p className="text-2xl font-bold">₹{totalPurchases.toLocaleString()}</p>
                <p className="text-muted-foreground">Total Value</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="purchases" className="w-full">
        <TabsList>
          <TabsTrigger value="purchases">Purchase History</TabsTrigger>
          <TabsTrigger value="vendors">Vendors Directory</TabsTrigger>
        </TabsList>

        <TabsContent value="purchases" className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by invoice or supplier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Vendor/Supplier</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchases?.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{purchase.invoice_number}</TableCell>
                      <TableCell>
                        <div>
                          <p>{purchase.supplier_name}</p>
                          {purchase.supplier_gstin && (
                            <p className="text-xs text-muted-foreground">GSTIN: {purchase.supplier_gstin}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(purchase.purchase_date), 'dd MMM yyyy')}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">₹{purchase.subtotal.toLocaleString()}</TableCell>
                      <TableCell className="text-right">₹{purchase.gst_amount.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-bold">₹{purchase.total_amount.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                  {!isLoading && purchases?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No purchases found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vendors">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>GSTIN</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Address</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendors?.map((vendor) => (
                    <TableRow key={vendor.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{vendor.name}</p>
                          {vendor.contact_person && (
                            <p className="text-xs text-muted-foreground">{vendor.contact_person}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {vendor.gstin ? (
                          <Badge variant="secondary">{vendor.gstin}</Badge>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {vendor.phone && (
                            <p className="text-sm flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {vendor.phone}
                            </p>
                          )}
                          {vendor.email && (
                            <p className="text-xs text-muted-foreground">{vendor.email}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {vendor.address || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                  {vendors?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                        No vendors found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PurchasesPage;