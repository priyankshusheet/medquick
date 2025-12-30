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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Package, AlertTriangle, Calendar, Search, Edit, Trash2, Upload } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import CSVUpload from '@/components/inventory/CSVUpload';

const InventoryPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [showCSVUpload, setShowCSVUpload] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<any>(null);

  // Form states
  const [medicineForm, setMedicineForm] = useState({
    name: '', generic_name: '', manufacturer: '', hsn_code: '', gst_rate: 12, unit: 'strip', barcode: '', category: ''
  });
  const [batchForm, setBatchForm] = useState({
    batch_number: '', quantity: 0, purchase_price: 0, selling_price: 0, mrp: 0, expiry_date: '', manufacture_date: '', supplier: ''
  });
  // Fetch all medicines with inventory
  const { data: medicines, isLoading } = useQuery({
    queryKey: ['medicines-inventory', searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('medicines')
        .select(`
          *,
          inventory_batches (*)
        `)
        .order('name');

      if (searchTerm) {
        query = query.ilike('name', `%${searchTerm}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  // Fetch expiring batches (within 90 days)
  const { data: expiringBatches } = useQuery({
    queryKey: ['expiring-batches'],
    queryFn: async () => {
      const ninetyDaysFromNow = new Date();
      ninetyDaysFromNow.setDate(ninetyDaysFromNow.getDate() + 90);
      
      const { data, error } = await supabase
        .from('inventory_batches')
        .select('*, medicine:medicines(*)')
        .lte('expiry_date', ninetyDaysFromNow.toISOString().split('T')[0])
        .gt('quantity', 0)
        .order('expiry_date');

      if (error) throw error;
      return data;
    }
  });

  // Fetch low stock items (less than 10)
  const { data: lowStockItems } = useQuery({
    queryKey: ['low-stock'],
    queryFn: async () => {
      const { data: medicines, error } = await supabase
        .from('medicines')
        .select(`
          *,
          inventory_batches (quantity)
        `);

      if (error) throw error;
      
      return medicines?.filter(m => {
        const totalStock = m.inventory_batches?.reduce((sum: number, b: any) => sum + b.quantity, 0) || 0;
        return totalStock < 10;
      }).map(m => ({
        ...m,
        totalStock: m.inventory_batches?.reduce((sum: number, b: any) => sum + b.quantity, 0) || 0
      }));
    }
  });

  // Add medicine mutation
  const addMedicineMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from('medicines')
        .insert(medicineForm)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Medicine added successfully');
      setShowAddMedicine(false);
      setMedicineForm({ name: '', generic_name: '', manufacturer: '', hsn_code: '', gst_rate: 12, unit: 'strip', barcode: '', category: '' });
      queryClient.invalidateQueries({ queryKey: ['medicines-inventory'] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  // Add batch mutation
  const addBatchMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from('inventory_batches')
        .insert({ ...batchForm, medicine_id: selectedMedicine.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Batch added successfully');
      setShowAddBatch(false);
      setBatchForm({ batch_number: '', quantity: 0, purchase_price: 0, selling_price: 0, mrp: 0, expiry_date: '', manufacture_date: '', supplier: '' });
      queryClient.invalidateQueries({ queryKey: ['medicines-inventory'] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  // Adjust stock mutation
  const adjustStockMutation = useMutation({
    mutationFn: async ({ batchId, adjustmentType, quantity, reason }: any) => {
      // Get current batch
      const { data: batch } = await supabase
        .from('inventory_batches')
        .select('quantity')
        .eq('id', batchId)
        .single();

      // Create adjustment record
      await supabase
        .from('stock_adjustments')
        .insert({ batch_id: batchId, adjustment_type: adjustmentType, quantity, reason });

      // Update batch quantity
      await supabase
        .from('inventory_batches')
        .update({ quantity: (batch?.quantity || 0) - quantity })
        .eq('id', batchId);
    },
    onSuccess: () => {
      toast.success('Stock adjusted');
      queryClient.invalidateQueries({ queryKey: ['medicines-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['expiring-batches'] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  const getExpiryBadge = (expiryDate: string) => {
    const days = differenceInDays(new Date(expiryDate), new Date());
    if (days < 0) return <Badge variant="destructive">Expired</Badge>;
    if (days < 30) return <Badge className="bg-error-main">Expires in {days}d</Badge>;
    if (days < 90) return <Badge className="bg-warning-main text-black">Expires in {days}d</Badge>;
    return <Badge variant="secondary">{format(new Date(expiryDate), 'MMM yyyy')}</Badge>;
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-foreground">Inventory Management</h1>
        <div className="flex gap-2">
          <Dialog open={showCSVUpload} onOpenChange={setShowCSVUpload}>
            <DialogTrigger asChild>
              <Button variant="outline"><Upload className="w-4 h-4 mr-2" /> CSV Upload</Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Bulk Upload Medicines via CSV</DialogTitle>
              </DialogHeader>
              <CSVUpload onComplete={() => {
                setShowCSVUpload(false);
                queryClient.invalidateQueries({ queryKey: ['medicines-inventory'] });
              }} />
            </DialogContent>
          </Dialog>
          <Dialog open={showAddMedicine} onOpenChange={setShowAddMedicine}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" /> Add Medicine</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Medicine</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Medicine Name *" value={medicineForm.name} onChange={e => setMedicineForm({...medicineForm, name: e.target.value})} />
              <Input placeholder="Generic Name" value={medicineForm.generic_name} onChange={e => setMedicineForm({...medicineForm, generic_name: e.target.value})} />
              <Input placeholder="Manufacturer" value={medicineForm.manufacturer} onChange={e => setMedicineForm({...medicineForm, manufacturer: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <Input placeholder="HSN Code" value={medicineForm.hsn_code} onChange={e => setMedicineForm({...medicineForm, hsn_code: e.target.value})} />
                <Input type="number" placeholder="GST %" value={medicineForm.gst_rate} onChange={e => setMedicineForm({...medicineForm, gst_rate: parseFloat(e.target.value)})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input placeholder="Unit (strip/bottle)" value={medicineForm.unit} onChange={e => setMedicineForm({...medicineForm, unit: e.target.value})} />
                <Input placeholder="Barcode" value={medicineForm.barcode} onChange={e => setMedicineForm({...medicineForm, barcode: e.target.value})} />
              </div>
              <Input placeholder="Category" value={medicineForm.category} onChange={e => setMedicineForm({...medicineForm, category: e.target.value})} />
              <Button className="w-full" onClick={() => addMedicineMutation.mutate()} disabled={!medicineForm.name || addMedicineMutation.isPending}>
                {addMedicineMutation.isPending ? 'Adding...' : 'Add Medicine'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-primary/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Package className="w-10 h-10 text-primary" />
              <div>
                <p className="text-2xl font-bold">{medicines?.length || 0}</p>
                <p className="text-muted-foreground">Total Medicines</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-warning-main/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Calendar className="w-10 h-10 text-warning-main" />
              <div>
                <p className="text-2xl font-bold">{expiringBatches?.length || 0}</p>
                <p className="text-muted-foreground">Expiring Soon</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-error-main/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <AlertTriangle className="w-10 h-10 text-error-main" />
              <div>
                <p className="text-2xl font-bold">{lowStockItems?.length || 0}</p>
                <p className="text-muted-foreground">Low Stock Items</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Medicines</TabsTrigger>
          <TabsTrigger value="expiring">Expiring Soon</TabsTrigger>
          <TabsTrigger value="lowstock">Low Stock</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search medicines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 max-w-sm"
            />
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-center">Total Stock</TableHead>
                    <TableHead>Batches</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {medicines?.map((medicine: any) => {
                    const totalStock = medicine.inventory_batches?.reduce((sum: number, b: any) => sum + b.quantity, 0) || 0;
                    return (
                      <TableRow key={medicine.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{medicine.name}</p>
                            <p className="text-xs text-muted-foreground">{medicine.manufacturer}</p>
                          </div>
                        </TableCell>
                        <TableCell>{medicine.category || '-'}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={totalStock < 10 ? 'destructive' : 'secondary'}>{totalStock}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {medicine.inventory_batches?.slice(0, 3).map((batch: any) => (
                              <span key={batch.id} className="text-xs bg-muted px-2 py-1 rounded">
                                {batch.batch_number}: {batch.quantity}
                              </span>
                            ))}
                            {medicine.inventory_batches?.length > 3 && (
                              <span className="text-xs text-muted-foreground">+{medicine.inventory_batches.length - 3} more</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setSelectedMedicine(medicine); setShowAddBatch(true); }}
                          >
                            <Plus className="w-4 h-4 mr-1" /> Batch
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expiring">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-warning-main" />
                Batches Expiring Within 90 Days
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiringBatches?.map((batch: any) => (
                    <TableRow key={batch.id}>
                      <TableCell className="font-medium">{batch.medicine?.name}</TableCell>
                      <TableCell>{batch.batch_number}</TableCell>
                      <TableCell>{batch.quantity}</TableCell>
                      <TableCell>{getExpiryBadge(batch.expiry_date)}</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => adjustStockMutation.mutate({
                            batchId: batch.id,
                            adjustmentType: 'expired',
                            quantity: batch.quantity,
                            reason: 'Expired stock removal'
                          })}
                        >
                          <Trash2 className="w-4 h-4 mr-1" /> Remove
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!expiringBatches?.length && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No batches expiring soon
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lowstock">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-error-main" />
                Low Stock Items (Less than 10)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Manufacturer</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockItems?.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.manufacturer || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="destructive">{item.totalStock}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => { setSelectedMedicine(item); setShowAddBatch(true); }}
                        >
                          <Plus className="w-4 h-4 mr-1" /> Add Stock
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!lowStockItems?.length && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                        All items are well stocked
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Batch Dialog */}
      <Dialog open={showAddBatch} onOpenChange={setShowAddBatch}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Batch for {selectedMedicine?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Batch Number *" value={batchForm.batch_number} onChange={e => setBatchForm({...batchForm, batch_number: e.target.value})} />
            <Input type="number" placeholder="Quantity *" value={batchForm.quantity || ''} onChange={e => setBatchForm({...batchForm, quantity: parseInt(e.target.value)})} />
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" placeholder="Purchase Price" value={batchForm.purchase_price || ''} onChange={e => setBatchForm({...batchForm, purchase_price: parseFloat(e.target.value)})} />
              <Input type="number" placeholder="Selling Price *" value={batchForm.selling_price || ''} onChange={e => setBatchForm({...batchForm, selling_price: parseFloat(e.target.value)})} />
              <Input type="number" placeholder="MRP *" value={batchForm.mrp || ''} onChange={e => setBatchForm({...batchForm, mrp: parseFloat(e.target.value)})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground">Expiry Date *</label>
                <Input type="date" value={batchForm.expiry_date} onChange={e => setBatchForm({...batchForm, expiry_date: e.target.value})} />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Manufacture Date</label>
                <Input type="date" value={batchForm.manufacture_date} onChange={e => setBatchForm({...batchForm, manufacture_date: e.target.value})} />
              </div>
            </div>
            <Input placeholder="Supplier" value={batchForm.supplier} onChange={e => setBatchForm({...batchForm, supplier: e.target.value})} />
            <Button 
              className="w-full" 
              onClick={() => addBatchMutation.mutate()} 
              disabled={!batchForm.batch_number || !batchForm.quantity || !batchForm.selling_price || !batchForm.mrp || !batchForm.expiry_date || addBatchMutation.isPending}
            >
              {addBatchMutation.isPending ? 'Adding...' : 'Add Batch'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InventoryPage;
