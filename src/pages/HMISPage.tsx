import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  RefreshCw, 
  Hospital, 
  Clock, 
  FileText, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Receipt,
  Wifi,
  WifiOff,
  Search,
  User,
  Stethoscope
} from 'lucide-react';
import { format } from 'date-fns';

const HMISPage = () => {
  const queryClient = useQueryClient();
  const [hmisEndpoint, setHmisEndpoint] = useState(() => localStorage.getItem('hmis_endpoint') || '');
  const [selectedPrescription, setSelectedPrescription] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isConnected, setIsConnected] = useState(false);

  // Save endpoint to localStorage
  useEffect(() => {
    if (hmisEndpoint) {
      localStorage.setItem('hmis_endpoint', hmisEndpoint);
    }
  }, [hmisEndpoint]);

  // Fetch HMIS prescriptions with real-time updates
  const { data: prescriptions, isLoading, refetch } = useQuery({
    queryKey: ['hmis-prescriptions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hmis_prescriptions')
        .select(`
          *,
          hmis_prescription_items (
            *,
            medicine:medicines (id, name, gst_rate)
          ),
          bill:bills (bill_number, total_amount)
        `)
        .order('synced_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    refetchInterval: 30000 // Auto-refresh every 30 seconds
  });

  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('hmis-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hmis_prescriptions' },
        () => {
          refetch();
          toast.info('HMIS data updated');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  // Sync HMIS mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      setIsConnected(false);
      const { data, error } = await supabase.functions.invoke('sync-hmis', {
        body: { action: 'sync', hmisEndpoint }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setIsConnected(true);
      toast.success(data.message || 'HMIS sync completed');
      queryClient.invalidateQueries({ queryKey: ['hmis-prescriptions'] });
    },
    onError: (error: any) => {
      setIsConnected(false);
      toast.error(error.message);
    }
  });

  // Update availability mutation
  const updateAvailabilityMutation = useMutation({
    mutationFn: async (prescriptionId: string) => {
      const { data, error } = await supabase.functions.invoke('sync-hmis', {
        body: { action: 'update-availability', prescriptionId }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Availability updated from inventory');
      queryClient.invalidateQueries({ queryKey: ['hmis-prescriptions'] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  // Create bill from prescription mutation
  const createBillMutation = useMutation({
    mutationFn: async (prescription: any) => {
      const items = prescription.hmis_prescription_items?.filter((item: any) => item.is_available && item.medicine);
      
      if (!items?.length) {
        throw new Error('No available medicines to bill');
      }

      // Get actual prices from inventory
      const medicineIds = items.map((item: any) => item.medicine?.id).filter(Boolean);
      const { data: batches } = await supabase
        .from('inventory_batches')
        .select('medicine_id, selling_price, quantity')
        .in('medicine_id', medicineIds)
        .gt('quantity', 0)
        .order('expiry_date', { ascending: true });

      // Calculate totals with actual prices
      let subtotal = 0;
      const billItems: any[] = [];
      
      for (const item of items) {
        const batch = batches?.find(b => b.medicine_id === item.medicine?.id);
        const price = batch?.selling_price || 100;
        const qty = item.quantity || 1;
        const gstRate = item.medicine?.gst_rate || 12;
        const itemTotal = price * qty;
        const gstAmount = itemTotal * (gstRate / 100);
        
        subtotal += itemTotal;
        billItems.push({
          medicine_id: item.medicine?.id,
          quantity: qty,
          unit_price: price,
          gst_rate: gstRate,
          gst_amount: gstAmount,
          total: itemTotal + gstAmount
        });
      }

      const gstAmount = subtotal * 0.12;
      const totalAmount = subtotal + gstAmount;

      const { data: bill, error: billError } = await supabase
        .from('bills')
        .insert({
          bill_number: `BILL-${format(new Date(), 'yyyyMMdd')}-${Date.now().toString().slice(-4)}`,
          patient_name: prescription.patient_name,
          patient_phone: prescription.patient_phone,
          patient_address: prescription.patient_address,
          hmis_prescription_id: prescription.id,
          subtotal,
          gst_amount: gstAmount,
          total_amount: totalAmount,
          payment_method: 'cash',
          status: 'completed'
        } as any)
        .select()
        .single();

      if (billError) throw billError;

      // Update prescription status
      await supabase
        .from('hmis_prescriptions')
        .update({ 
          status: 'billed', 
          billed_at: new Date().toISOString(),
          bill_id: bill.id 
        })
        .eq('id', prescription.id);

      return bill;
    },
    onSuccess: (bill) => {
      toast.success(`Bill ${bill.bill_number} created successfully!`);
      queryClient.invalidateQueries({ queryKey: ['hmis-prescriptions'] });
      setSelectedPrescription(null);
    },
    onError: (error: any) => toast.error(error.message)
  });

  // Cancel prescription mutation
  const cancelMutation = useMutation({
    mutationFn: async (prescriptionId: string) => {
      const { error } = await supabase
        .from('hmis_prescriptions')
        .update({ status: 'cancelled' })
        .eq('id', prescriptionId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Prescription cancelled');
      queryClient.invalidateQueries({ queryKey: ['hmis-prescriptions'] });
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'synced':
        return <Badge className="bg-info-main"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>;
      case 'billed':
        return <Badge className="bg-success-main"><CheckCircle className="w-3 h-3 mr-1" /> Billed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Filter prescriptions
  const filteredPrescriptions = prescriptions?.filter(p => 
    p.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.hmis_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.doctor_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Hospital className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">HMIS Integration</h1>
            <p className="text-sm text-muted-foreground">Sync prescriptions from Hospital System</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <Badge className="bg-success-main"><Wifi className="w-3 h-3 mr-1" /> Connected</Badge>
          ) : (
            <Badge variant="secondary"><WifiOff className="w-3 h-3 mr-1" /> Disconnected</Badge>
          )}
          <Button onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending}>
            <RefreshCw className={`w-4 h-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            Sync Now
          </Button>
        </div>
      </div>

      {/* Configuration Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">HMIS Configuration</CardTitle>
          <CardDescription>
            Connect your Hospital Management System to automatically sync prescriptions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Input
              placeholder="Enter HMIS API Endpoint URL (e.g., https://hospital.example.com/api)"
              value={hmisEndpoint}
              onChange={(e) => setHmisEndpoint(e.target.value)}
              className="flex-1"
            />
            <Button 
              variant="outline" 
              onClick={() => syncMutation.mutate()}
              disabled={!hmisEndpoint}
            >
              Test & Sync
            </Button>
          </div>
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">How it works:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Prescriptions are automatically synced from the hospital system</li>
              <li>Check medicine availability against your inventory</li>
              <li>One-click billing creates a bill with patient details pre-filled</li>
              <li>Bills are linked back to the prescription in HMIS</li>
              <li>Real-time updates when doctors modify prescriptions</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <FileText className="w-10 h-10 text-primary" />
              <div>
                <p className="text-2xl font-bold">{prescriptions?.length || 0}</p>
                <p className="text-muted-foreground text-sm">Total Prescriptions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Clock className="w-10 h-10 text-warning-main" />
              <div>
                <p className="text-2xl font-bold">
                  {prescriptions?.filter(p => p.status === 'synced').length || 0}
                </p>
                <p className="text-muted-foreground text-sm">Pending Billing</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <CheckCircle className="w-10 h-10 text-success-main" />
              <div>
                <p className="text-2xl font-bold">
                  {prescriptions?.filter(p => p.status === 'billed').length || 0}
                </p>
                <p className="text-muted-foreground text-sm">Billed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <XCircle className="w-10 h-10 text-error-main" />
              <div>
                <p className="text-2xl font-bold">
                  {prescriptions?.filter(p => p.status === 'cancelled').length || 0}
                </p>
                <p className="text-muted-foreground text-sm">Cancelled</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by patient name, HMIS ID, or doctor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Prescriptions List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Synced Prescriptions</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>HMIS ID</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Bill</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPrescriptions?.map((prescription) => (
                  <TableRow key={prescription.id}>
                    <TableCell className="font-mono font-medium">{prescription.hmis_id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{prescription.patient_name}</p>
                          <p className="text-xs text-muted-foreground">{prescription.patient_phone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p>{prescription.doctor_name}</p>
                          <p className="text-xs text-muted-foreground">{prescription.doctor_department}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {format(new Date(prescription.prescription_date), 'dd MMM yyyy')}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {prescription.hmis_prescription_items?.length || 0} items
                      </Badge>
                    </TableCell>
                    <TableCell>{getStatusBadge(prescription.status)}</TableCell>
                    <TableCell>
                      {prescription.bill ? (
                        <span className="text-success-main font-medium font-mono">
                          {prescription.bill.bill_number}
                        </span>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setSelectedPrescription(prescription)}
                          >
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                              <Hospital className="w-5 h-5" />
                              Prescription {prescription.hmis_id}
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            {/* Patient & Doctor Info */}
                            <div className="grid grid-cols-2 gap-4">
                              <div className="p-4 bg-muted rounded-lg">
                                <div className="flex items-center gap-2 mb-2">
                                  <User className="w-4 h-4" />
                                  <span className="text-xs text-muted-foreground">Patient</span>
                                </div>
                                <p className="font-medium">{prescription.patient_name}</p>
                                <p className="text-sm">{prescription.patient_phone}</p>
                                <p className="text-sm text-muted-foreground">{prescription.patient_address}</p>
                              </div>
                              <div className="p-4 bg-muted rounded-lg">
                                <div className="flex items-center gap-2 mb-2">
                                  <Stethoscope className="w-4 h-4" />
                                  <span className="text-xs text-muted-foreground">Doctor</span>
                                </div>
                                <p className="font-medium">{prescription.doctor_name}</p>
                                <p className="text-sm">{prescription.doctor_department}</p>
                                <p className="text-sm text-muted-foreground">
                                  {format(new Date(prescription.prescription_date), 'dd MMM yyyy, hh:mm a')}
                                </p>
                              </div>
                            </div>

                            {/* Medicines */}
                            <div>
                              <h4 className="font-medium mb-2 flex items-center gap-2">
                                <FileText className="w-4 h-4" />
                                Prescribed Medicines
                              </h4>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Medicine</TableHead>
                                    <TableHead>Dosage</TableHead>
                                    <TableHead>Frequency</TableHead>
                                    <TableHead>Duration</TableHead>
                                    <TableHead>Qty</TableHead>
                                    <TableHead>Stock</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {prescription.hmis_prescription_items?.map((item: any) => (
                                    <TableRow key={item.id}>
                                      <TableCell className="font-medium">
                                        {item.medicine?.name || item.medicine_name}
                                      </TableCell>
                                      <TableCell>{item.dosage || '-'}</TableCell>
                                      <TableCell>{item.frequency || '-'}</TableCell>
                                      <TableCell>{item.duration || '-'}</TableCell>
                                      <TableCell>{item.quantity || '-'}</TableCell>
                                      <TableCell>
                                        {item.is_available ? (
                                          <Badge className="bg-success-main">
                                            <CheckCircle className="w-3 h-3 mr-1" /> In Stock
                                          </Badge>
                                        ) : (
                                          <Badge variant="secondary">
                                            <AlertCircle className="w-3 h-3 mr-1" /> Check Stock
                                          </Badge>
                                        )}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>

                            {/* Actions */}
                            {prescription.status === 'synced' && (
                              <div className="flex gap-2 justify-end pt-4 border-t">
                                <Button
                                  variant="outline"
                                  onClick={() => updateAvailabilityMutation.mutate(prescription.id)}
                                  disabled={updateAvailabilityMutation.isPending}
                                >
                                  <RefreshCw className={`w-4 h-4 mr-2 ${updateAvailabilityMutation.isPending ? 'animate-spin' : ''}`} />
                                  Check Stock
                                </Button>
                                <Button
                                  variant="outline"
                                  className="text-destructive border-destructive hover:bg-destructive/10"
                                  onClick={() => cancelMutation.mutate(prescription.id)}
                                  disabled={cancelMutation.isPending}
                                >
                                  <XCircle className="w-4 h-4 mr-2" />
                                  Cancel
                                </Button>
                                <Button
                                  onClick={() => createBillMutation.mutate(prescription)}
                                  disabled={createBillMutation.isPending}
                                >
                                  <Receipt className="w-4 h-4 mr-2" />
                                  Create Bill
                                </Button>
                              </div>
                            )}

                            {prescription.status === 'billed' && prescription.bill && (
                              <div className="p-4 bg-success-main/10 rounded-lg border border-success-main/30">
                                <p className="text-success-main font-medium">
                                  ✓ Billed as {prescription.bill.bill_number} - ₹{prescription.bill.total_amount?.toLocaleString()}
                                </p>
                              </div>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
                {!filteredPrescriptions?.length && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      {searchTerm ? 'No prescriptions match your search' : 'No prescriptions synced yet. Configure HMIS endpoint and sync.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default HMISPage;
