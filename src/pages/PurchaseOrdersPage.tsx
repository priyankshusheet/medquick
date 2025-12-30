import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/sonner';
import {
  ShoppingCart,
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Check,
  X,
  Truck,
  Package,
  IndianRupee,
  FileText,
  Trash2,
  Calendar,
} from 'lucide-react';
// AppLayout is handled by routes
import { format } from 'date-fns';

interface Vendor {
  id: string;
  name: string;
}

interface Medicine {
  id: string;
  name: string;
  manufacturer: string;
}

interface POItem {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  gst_rate: number;
  total: number;
}

interface PurchaseOrder {
  id: string;
  po_number: string;
  vendor_id: string;
  vendor_name?: string;
  status: 'draft' | 'sent' | 'confirmed' | 'received' | 'cancelled';
  total_amount: number;
  gst_amount: number;
  discount_amount: number;
  notes: string | null;
  expected_delivery: string | null;
  created_at: string;
  items?: POItem[];
}

const statusColors: Record<string, string> = {
  draft: 'bg-gray-500',
  sent: 'bg-blue-500',
  confirmed: 'bg-yellow-500',
  received: 'bg-green-500',
  cancelled: 'bg-red-500',
};

const PurchaseOrdersPage = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  
  // Create PO form state
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const [poItems, setPOItems] = useState<POItem[]>([]);
  const [poNotes, setPONotes] = useState('');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  
  // Add item state
  const [selectedMedicine, setSelectedMedicine] = useState<string>('');
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemUnitPrice, setItemUnitPrice] = useState<number>(0);
  const [itemGSTRate, setItemGSTRate] = useState<number>(12);

  // Fetch vendors
  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors-active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors' as any)
        .select('id, name')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data as unknown as Vendor[];
    },
  });

  // Fetch medicines
  const { data: medicines = [] } = useQuery({
    queryKey: ['medicines-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('medicines')
        .select('id, name, manufacturer')
        .order('name');

      if (error) throw error;
      return data as Medicine[];
    },
  });

  // Fetch purchase orders
  const { data: purchaseOrders = [], isLoading } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: async () => {
      const { data: orders, error } = await supabase
        .from('purchase_orders' as any)
        .select(`
          *,
          vendors:vendor_id (name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (orders || []).map((order: any) => ({
        ...order,
        vendor_name: order.vendors?.name,
      })) as PurchaseOrder[];
    },
  });

  // Fetch PO items for selected PO
  const { data: selectedPOItems = [] } = useQuery({
    queryKey: ['po-items', selectedPO?.id],
    queryFn: async () => {
      if (!selectedPO?.id) return [];
      
      const { data, error } = await supabase
        .from('purchase_order_items' as any)
        .select(`
          *,
          medicines:medicine_id (name)
        `)
        .eq('po_id', selectedPO.id);

      if (error) throw error;

      return (data || []).map((item: any) => ({
        ...item,
        medicine_name: item.medicines?.name,
      }));
    },
    enabled: !!selectedPO?.id,
  });

  // Generate PO number
  const generatePONumber = () => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(Math.random() * 9000) + 1000;
    return `PO-${dateStr}-${randomNum}`;
  };

  // Create PO mutation
  const createPO = useMutation({
    mutationFn: async () => {
      if (!selectedVendor) throw new Error('Please select a vendor');
      if (poItems.length === 0) throw new Error('Please add at least one item');

      const subtotal = poItems.reduce((sum, item) => sum + item.total, 0);
      const gstAmount = poItems.reduce((sum, item) => 
        sum + (item.quantity * item.unit_price * item.gst_rate / 100), 0
      );
      const totalAmount = subtotal + gstAmount - discountAmount;

      // Generate unique PO number
      const poNumber = generatePONumber();

      // Create PO
      const { data: po, error: poError } = await supabase
        .from('purchase_orders' as any)
        .insert([{
          po_number: poNumber,
          vendor_id: selectedVendor,
          status: 'draft',
          total_amount: totalAmount,
          gst_amount: gstAmount,
          discount_amount: discountAmount,
          notes: poNotes || null,
          expected_delivery: expectedDelivery || null,
        }])
        .select()
        .single();

      if (poError) throw poError;

      // Create PO items
      const itemsToInsert = poItems.map((item) => ({
        po_id: (po as any).id,
        medicine_id: item.medicine_id,
        medicine_name: item.medicine_name,
        quantity_ordered: item.quantity,
        unit_price: item.unit_price,
        gst_rate: item.gst_rate,
        total: item.total + (item.quantity * item.unit_price * item.gst_rate / 100),
      }));

      const { error: itemsError } = await supabase
        .from('purchase_order_items' as any)
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;

      return po;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Purchase order created successfully');
      setIsCreateDialogOpen(false);
      resetCreateForm();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create purchase order');
    },
  });

  // Update PO status mutation
  const updatePOStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('purchase_orders' as any)
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;

      // If received, update inventory
      if (status === 'received') {
        const { data: items } = await supabase
          .from('purchase_order_items' as any)
          .select('medicine_id, quantity_ordered')
          .eq('po_id', id);

        if (items) {
          for (const item of items) {
            // Get current quantity from inventory_batches
            const { data: batch } = await supabase
              .from('inventory_batches')
              .select('id, quantity')
              .eq('medicine_id', (item as any).medicine_id)
              .order('expiry_date', { ascending: true })
              .limit(1)
              .single();

            if (batch) {
              // Update existing batch
              await supabase
                .from('inventory_batches')
                .update({ quantity: (batch as any).quantity + (item as any).quantity_ordered })
                .eq('id', (batch as any).id);
            }
          }
        }
      }
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['medicine-batches'] });
      toast.success(`Purchase order ${status === 'received' ? 'marked as received and inventory updated' : `updated to ${status}`}`);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update purchase order');
    },
  });

  // Delete PO mutation
  const deletePO = useMutation({
    mutationFn: async (id: string) => {
      // Delete items first
      await supabase
        .from('purchase_order_items' as any)
        .delete()
        .eq('po_id', id);

      // Delete PO
      const { error } = await supabase
        .from('purchase_orders' as any)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Purchase order deleted');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete purchase order');
    },
  });

  const resetCreateForm = () => {
    setSelectedVendor('');
    setPOItems([]);
    setPONotes('');
    setExpectedDelivery('');
    setDiscountAmount(0);
    setSelectedMedicine('');
    setItemQuantity(1);
    setItemUnitPrice(0);
    setItemGSTRate(12);
  };

  const addItemToPO = () => {
    if (!selectedMedicine || itemQuantity <= 0 || itemUnitPrice <= 0) {
      toast.error('Please fill all item details');
      return;
    }

    const medicine = medicines.find((m) => m.id === selectedMedicine);
    if (!medicine) return;

    const existing = poItems.find((item) => item.medicine_id === selectedMedicine);
    if (existing) {
      toast.error('Medicine already added. Edit quantity instead.');
      return;
    }

    const total = itemQuantity * itemUnitPrice;

    setPOItems([
      ...poItems,
      {
        medicine_id: selectedMedicine,
        medicine_name: medicine.name,
        quantity: itemQuantity,
        unit_price: itemUnitPrice,
        gst_rate: itemGSTRate,
        total,
      },
    ]);

    setSelectedMedicine('');
    setItemQuantity(1);
    setItemUnitPrice(0);
  };

  const removeItemFromPO = (medicineId: string) => {
    setPOItems(poItems.filter((item) => item.medicine_id !== medicineId));
  };

  const filteredOrders = purchaseOrders.filter((po) => {
    const matchesSearch = 
      po.po_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      po.vendor_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || po.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const subtotal = poItems.reduce((sum, item) => sum + item.total, 0);
  const gstTotal = poItems.reduce((sum, item) => 
    sum + (item.quantity * item.unit_price * item.gst_rate / 100), 0
  );
  const grandTotal = subtotal + gstTotal - discountAmount;

  // Stats
  const totalOrders = purchaseOrders.length;
  const pendingOrders = purchaseOrders.filter((po) => ['draft', 'sent', 'confirmed'].includes(po.status)).length;
  const totalValue = purchaseOrders
    .filter((po) => po.status === 'received')
    .reduce((sum, po) => sum + po.total_amount, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              Purchase Orders
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage purchase orders from vendors
            </p>
          </div>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-orange-600 to-red-600">
                <Plus className="w-4 h-4 mr-2" />
                Create PO
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Purchase Order</DialogTitle>
                <DialogDescription>
                  Create a new purchase order for medicines
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* Vendor Selection */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Select Vendor *</Label>
                    <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a vendor" />
                      </SelectTrigger>
                      <SelectContent>
                        {vendors.map((vendor) => (
                          <SelectItem key={vendor.id} value={vendor.id}>
                            {vendor.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Expected Delivery</Label>
                    <Input
                      type="date"
                      value={expectedDelivery}
                      onChange={(e) => setExpectedDelivery(e.target.value)}
                    />
                  </div>
                </div>

                {/* Add Items */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Add Items</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-5 gap-3">
                      <div className="col-span-2">
                        <Label>Medicine</Label>
                        <Select value={selectedMedicine} onValueChange={setSelectedMedicine}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select medicine" />
                          </SelectTrigger>
                          <SelectContent>
                            {medicines.map((med) => (
                              <SelectItem key={med.id} value={med.id}>
                                {med.name} ({med.manufacturer})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Quantity</Label>
                        <Input
                          type="number"
                          min="1"
                          value={itemQuantity}
                          onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                        />
                      </div>
                      <div>
                        <Label>Unit Price (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={itemUnitPrice}
                          onChange={(e) => setItemUnitPrice(parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button onClick={addItemToPO} className="w-full">
                          <Plus className="w-4 h-4 mr-1" />
                          Add
                        </Button>
                      </div>
                    </div>

                    {/* Items Table */}
                    {poItems.length > 0 && (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Medicine</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Unit Price</TableHead>
                            <TableHead className="text-right">GST %</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                            <TableHead></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {poItems.map((item) => (
                            <TableRow key={item.medicine_id}>
                              <TableCell>{item.medicine_name}</TableCell>
                              <TableCell className="text-right">{item.quantity}</TableCell>
                              <TableCell className="text-right">₹{item.unit_price.toFixed(2)}</TableCell>
                              <TableCell className="text-right">{item.gst_rate}%</TableCell>
                              <TableCell className="text-right">₹{item.total.toFixed(2)}</TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeItemFromPO(item.medicine_id)}
                                >
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>

                {/* Summary */}
                {poItems.length > 0 && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Subtotal</span>
                          <span>₹{subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>GST</span>
                          <span>₹{gstTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Discount</span>
                          <Input
                            type="number"
                            min="0"
                            value={discountAmount}
                            onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                            className="w-24 text-right"
                          />
                        </div>
                        <div className="flex justify-between text-lg font-bold border-t pt-2">
                          <span>Grand Total</span>
                          <span>₹{grandTotal.toFixed(2)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Notes */}
                <div>
                  <Label>Notes</Label>
                  <Textarea
                    value={poNotes}
                    onChange={(e) => setPONotes(e.target.value)}
                    placeholder="Add any notes or special instructions..."
                    rows={2}
                  />
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsCreateDialogOpen(false);
                      resetCreateForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => createPO.mutate()}
                    disabled={createPO.isPending}
                    className="bg-gradient-to-r from-orange-600 to-red-600"
                  >
                    Create Purchase Order
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100">Total Orders</p>
                    <p className="text-3xl font-bold">{totalOrders}</p>
                  </div>
                  <ShoppingCart className="w-12 h-12 text-orange-200" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-yellow-100">Pending Orders</p>
                    <p className="text-3xl font-bold">{pendingOrders}</p>
                  </div>
                  <Package className="w-12 h-12 text-yellow-200" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100">Total Purchase Value</p>
                    <p className="text-3xl font-bold">₹{(totalValue / 1000).toFixed(1)}K</p>
                  </div>
                  <IndianRupee className="w-12 h-12 text-green-200" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search by PO number or vendor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle>Purchase Orders</CardTitle>
            <CardDescription>
              {filteredOrders.length} order(s) found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">Loading orders...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No purchase orders found. Create your first PO to get started.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PO Number</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Expected Delivery</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.map((po) => (
                      <TableRow key={po.id}>
                        <TableCell className="font-mono font-medium">
                          {po.po_number}
                        </TableCell>
                        <TableCell>{po.vendor_name}</TableCell>
                        <TableCell>
                          {format(new Date(po.created_at), 'dd/MM/yyyy')}
                        </TableCell>
                        <TableCell>
                          {po.expected_delivery
                            ? format(new Date(po.expected_delivery), 'dd/MM/yyyy')
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          ₹{po.total_amount.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[po.status]}>
                            {po.status.charAt(0).toUpperCase() + po.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedPO(po);
                                  setIsViewDialogOpen(true);
                                }}
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {po.status === 'draft' && (
                                <DropdownMenuItem
                                  onClick={() => updatePOStatus.mutate({ id: po.id, status: 'sent' })}
                                >
                                  <Truck className="w-4 h-4 mr-2" />
                                  Mark as Sent
                                </DropdownMenuItem>
                              )}
                              {po.status === 'sent' && (
                                <DropdownMenuItem
                                  onClick={() => updatePOStatus.mutate({ id: po.id, status: 'confirmed' })}
                                >
                                  <Check className="w-4 h-4 mr-2" />
                                  Mark as Confirmed
                                </DropdownMenuItem>
                              )}
                              {po.status === 'confirmed' && (
                                <DropdownMenuItem
                                  onClick={() => updatePOStatus.mutate({ id: po.id, status: 'received' })}
                                >
                                  <Package className="w-4 h-4 mr-2" />
                                  Mark as Received
                                </DropdownMenuItem>
                              )}
                              {['draft', 'sent'].includes(po.status) && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="text-red-600"
                                    onClick={() => updatePOStatus.mutate({ id: po.id, status: 'cancelled' })}
                                  >
                                    <X className="w-4 h-4 mr-2" />
                                    Cancel Order
                                  </DropdownMenuItem>
                                </>
                              )}
                              {po.status === 'draft' && (
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to delete this PO?')) {
                                      deletePO.mutate(po.id);
                                    }
                                  }}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* View PO Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Purchase Order: {selectedPO?.po_number}
              </DialogTitle>
              <DialogDescription>
                Created on {selectedPO && format(new Date(selectedPO.created_at), 'dd MMMM yyyy')}
              </DialogDescription>
            </DialogHeader>

            {selectedPO && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Vendor</p>
                    <p className="font-medium">{selectedPO.vendor_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge className={statusColors[selectedPO.status]}>
                      {selectedPO.status.charAt(0).toUpperCase() + selectedPO.status.slice(1)}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Expected Delivery</p>
                    <p className="font-medium flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {selectedPO.expected_delivery
                        ? format(new Date(selectedPO.expected_delivery), 'dd MMMM yyyy')
                        : 'Not specified'}
                    </p>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">GST</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedPOItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-4">Loading items...</TableCell>
                      </TableRow>
                    ) : (
                      selectedPOItems.map((item: any) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.medicine_name}</TableCell>
                          <TableCell className="text-right">{item.quantity_ordered || item.quantity || 0}</TableCell>
                          <TableCell className="text-right">₹{(item.unit_price || 0).toFixed(2)}</TableCell>
                          <TableCell className="text-right">{item.gst_rate || 12}%</TableCell>
                          <TableCell className="text-right">₹{(item.total || 0).toFixed(2)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span>GST Amount</span>
                    <span>₹{selectedPO.gst_amount.toFixed(2)}</span>
                  </div>
                  {selectedPO.discount_amount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-₹{selectedPO.discount_amount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total Amount</span>
                    <span>₹{selectedPO.total_amount.toFixed(2)}</span>
                  </div>
                </div>

                {selectedPO.notes && (
                  <div>
                    <p className="text-sm text-muted-foreground">Notes</p>
                    <p className="text-sm">{selectedPO.notes}</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
    </div>
  );
};

export default PurchaseOrdersPage;
