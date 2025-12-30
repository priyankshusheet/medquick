import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  RotateCcw, 
  RefreshCw, 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  FileText, 
  CheckCircle, 
  XCircle,
  Clock,
  Package,
  AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';

interface ReturnItem {
  id: string;
  bill_item_id: string;
  medicine_id: string;
  medicine_name: string;
  batch_id: string;
  batch_number: string;
  quantity: number;
  max_quantity: number;
  unit_price: number;
  gst_rate: number;
  gst_amount: number;
  total: number;
  reason: string;
  condition: string;
  restock: boolean;
}

const ReturnsPage = () => {
  const queryClient = useQueryClient();
  const [billSearch, setBillSearch] = useState('');
  const [selectedBill, setSelectedBill] = useState<any>(null);
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [returnType, setReturnType] = useState<'return' | 'replace'>('return');
  const [returnReason, setReturnReason] = useState('');
  const [showNewReturn, setShowNewReturn] = useState(false);

  // Fetch all returns
  const { data: returns, isLoading, error: returnsError } = useQuery({
    queryKey: ['returns'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from('returns' as any)
          .select(`
            *,
            return_items (*)
          `)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Returns fetch error:', error);
          // If table doesn't exist, return empty array
          if (error.code === '42P01' || error.message?.includes('does not exist')) {
            return [];
          }
          throw error;
        }
        return data || [];
      } catch (err) {
        console.error('Returns query failed:', err);
        return [];
      }
    },
    retry: false
  });

  // Search bill
  const searchBillMutation = useMutation({
    mutationFn: async (billNumber: string) => {
      const { data, error } = await supabase
        .from('bills')
        .select(`
          *,
          bill_items (
            *,
            medicine:medicines (*),
            batch:inventory_batches (*)
          )
        `)
        .or(`bill_number.ilike.%${billNumber}%,patient_phone.ilike.%${billNumber}%`)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Bill not found');
      return data;
    },
    onSuccess: (data) => {
      setSelectedBill(data);
      setReturnItems([]);
      toast.success(`Found bill: ${data.bill_number}`);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Bill not found');
      setSelectedBill(null);
    }
  });

  // Create return mutation
  const createReturnMutation = useMutation({
    mutationFn: async () => {
      if (!selectedBill || returnItems.length === 0) {
        throw new Error('Please select items to return');
      }

      // Generate return number - use timestamp fallback since RPC may not exist yet
      let returnNumber = `RET-${Date.now()}`;
      try {
        const { data: returnNum } = await supabase.rpc('generate_return_number' as any);
        if (returnNum) returnNumber = returnNum;
      } catch (e) {
        // Use fallback
      }

      const subtotal = returnItems.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
      const gstAmount = returnItems.reduce((sum, item) => sum + item.gst_amount, 0);
      const refundAmount = subtotal + gstAmount;

      // Create return record
      const { data: returnRecord, error: returnError } = await supabase
        .from('returns' as any)
        .insert({
          return_number: returnNumber,
          bill_id: selectedBill.id,
          bill_number: selectedBill.bill_number,
          patient_name: selectedBill.patient_name,
          patient_phone: selectedBill.patient_phone,
          return_type: returnType,
          status: 'pending',
          reason: returnReason,
          subtotal,
          gst_amount: gstAmount,
          refund_amount: refundAmount
        })
        .select()
        .single();

      if (returnError) throw returnError;

      const returnRecordData = returnRecord as any;

      // Create return items
      const returnItemsData = returnItems.map(item => ({
        return_id: returnRecordData.id,
        bill_item_id: item.bill_item_id,
        medicine_id: item.medicine_id,
        medicine_name: item.medicine_name,
        batch_id: item.batch_id,
        batch_number: item.batch_number,
        quantity: item.quantity,
        unit_price: item.unit_price,
        gst_rate: item.gst_rate,
        gst_amount: item.gst_amount,
        total: item.total,
        reason: item.reason,
        condition: item.condition,
        restock: item.restock
      }));

      const { error: itemsError } = await supabase
        .from('return_items' as any)
        .insert(returnItemsData);

      if (itemsError) throw itemsError;

      return returnRecord;
    },
    onSuccess: (data: any) => {
      toast.success(`Return ${data.return_number} created successfully`);
      setShowNewReturn(false);
      setSelectedBill(null);
      setReturnItems([]);
      setReturnReason('');
      setBillSearch('');
      queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create return');
    }
  });

  // Process return mutation
  const processReturnMutation = useMutation({
    mutationFn: async ({ returnId, action }: { returnId: string; action: 'approve' | 'reject' | 'complete' }) => {
      if (action === 'complete') {
        // Get return items and restock if needed
        const { data: returnRecord } = await supabase
          .from('returns' as any)
          .select(`*, return_items (*)`)
          .eq('id', returnId)
          .single();

        if (returnRecord) {
          for (const item of (returnRecord as any).return_items || []) {
            if (item.restock && item.batch_id) {
              // Update batch quantity
              const { data: batch } = await supabase
                .from('inventory_batches')
                .select('quantity')
                .eq('id', item.batch_id)
                .single();

              if (batch) {
                await supabase
                  .from('inventory_batches')
                  .update({ quantity: batch.quantity + item.quantity })
                  .eq('id', item.batch_id);
              }
            }
          }
        }
      }

      const newStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'completed';

      const { error } = await supabase
        .from('returns' as any)
        .update({ 
          status: newStatus,
          processed_at: new Date().toISOString()
        })
        .eq('id', returnId);

      if (error) throw error;
    },
    onSuccess: (_, { action }) => {
      const messages = {
        approve: 'Return approved',
        reject: 'Return rejected',
        complete: 'Return completed and stock restored'
      };
      toast.success(messages[action]);
      queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Action failed');
    }
  });

  const addItemToReturn = (billItem: any) => {
    const existingIndex = returnItems.findIndex(item => item.bill_item_id === billItem.id);
    
    if (existingIndex >= 0) {
      toast.error('Item already added');
      return;
    }

    const gstAmount = (billItem.unit_price * 1 * billItem.gst_rate) / 100;
    
    setReturnItems([...returnItems, {
      id: crypto.randomUUID(),
      bill_item_id: billItem.id,
      medicine_id: billItem.medicine_id,
      medicine_name: billItem.medicine?.name || 'Unknown',
      batch_id: billItem.batch_id,
      batch_number: billItem.batch?.batch_number || '',
      quantity: 1,
      max_quantity: billItem.quantity,
      unit_price: parseFloat(billItem.unit_price),
      gst_rate: parseFloat(billItem.gst_rate),
      gst_amount: gstAmount,
      total: billItem.unit_price + gstAmount,
      reason: '',
      condition: 'unopened',
      restock: true
    }]);
  };

  const updateReturnItem = (id: string, field: string, value: any) => {
    setReturnItems(items => items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        
        if (field === 'quantity') {
          updated.gst_amount = (updated.unit_price * value * updated.gst_rate) / 100;
          updated.total = (updated.unit_price * value) + updated.gst_amount;
        }
        
        return updated;
      }
      return item;
    }));
  };

  const removeReturnItem = (id: string) => {
    setReturnItems(items => items.filter(item => item.id !== id));
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { className: string; icon: any }> = {
      pending: { className: 'bg-yellow-500', icon: Clock },
      approved: { className: 'bg-blue-500', icon: CheckCircle },
      rejected: { className: 'bg-red-500', icon: XCircle },
      completed: { className: 'bg-green-500', icon: CheckCircle }
    };
    const config = badges[status] || badges.pending;
    const Icon = config.icon;
    return (
      <Badge className={config.className}>
        <Icon className="w-3 h-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const totalRefund = returnItems.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Returns & Replacements</h1>
          <p className="text-muted-foreground">Manage medicine returns and replacements</p>
        </div>
        <Dialog open={showNewReturn} onOpenChange={setShowNewReturn}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <RotateCcw className="w-4 h-4" />
              New Return/Replace
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Return/Replacement</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              {/* Bill Search */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by bill number or phone..."
                    value={billSearch}
                    onChange={(e) => setBillSearch(e.target.value)}
                    className="pl-10"
                    onKeyDown={(e) => e.key === 'Enter' && searchBillMutation.mutate(billSearch)}
                  />
                </div>
                <Button 
                  onClick={() => searchBillMutation.mutate(billSearch)}
                  disabled={searchBillMutation.isPending}
                >
                  {searchBillMutation.isPending ? 'Searching...' : 'Search Bill'}
                </Button>
              </div>

              {/* Bill Details */}
              {selectedBill && (
                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-sm flex items-center justify-between">
                      <span>Bill: {selectedBill.bill_number}</span>
                      <Badge variant="outline">
                        {format(new Date(selectedBill.created_at), 'dd MMM yyyy')}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      {selectedBill.patient_name} | {selectedBill.patient_phone}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Return Type */}
                      <div className="flex gap-4">
                        <Label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="returnType"
                            checked={returnType === 'return'}
                            onChange={() => setReturnType('return')}
                            className="w-4 h-4"
                          />
                          <RotateCcw className="w-4 h-4" />
                          Return (Refund)
                        </Label>
                        <Label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="returnType"
                            checked={returnType === 'replace'}
                            onChange={() => setReturnType('replace')}
                            className="w-4 h-4"
                          />
                          <RefreshCw className="w-4 h-4" />
                          Replace
                        </Label>
                      </div>

                      {/* Bill Items */}
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Select Items to Return:</Label>
                        <div className="border rounded-lg max-h-48 overflow-y-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Medicine</TableHead>
                                <TableHead>Batch</TableHead>
                                <TableHead>Qty</TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedBill.bill_items?.map((item: any) => (
                                <TableRow key={item.id}>
                                  <TableCell className="font-medium">{item.medicine?.name}</TableCell>
                                  <TableCell>{item.batch?.batch_number}</TableCell>
                                  <TableCell>{item.quantity}</TableCell>
                                  <TableCell>₹{item.unit_price}</TableCell>
                                  <TableCell>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => addItemToReturn(item)}
                                      disabled={returnItems.some(ri => ri.bill_item_id === item.id)}
                                    >
                                      <Plus className="w-3 h-3" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>

                      {/* Return Items */}
                      {returnItems.length > 0 && (
                        <div>
                          <Label className="text-sm font-medium mb-2 block">Items to Return:</Label>
                          <div className="border rounded-lg">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Medicine</TableHead>
                                  <TableHead>Qty</TableHead>
                                  <TableHead>Condition</TableHead>
                                  <TableHead>Restock</TableHead>
                                  <TableHead>Total</TableHead>
                                  <TableHead></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {returnItems.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.medicine_name}</TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-2">
                                        <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-6 w-6"
                                          onClick={() => updateReturnItem(item.id, 'quantity', Math.max(1, item.quantity - 1))}
                                        >
                                          <Minus className="w-3 h-3" />
                                        </Button>
                                        <span className="w-8 text-center">{item.quantity}</span>
                                        <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-6 w-6"
                                          onClick={() => updateReturnItem(item.id, 'quantity', Math.min(item.max_quantity, item.quantity + 1))}
                                        >
                                          <Plus className="w-3 h-3" />
                                        </Button>
                                        <span className="text-xs text-muted-foreground">/{item.max_quantity}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <Select
                                        value={item.condition}
                                        onValueChange={(v) => updateReturnItem(item.id, 'condition', v)}
                                      >
                                        <SelectTrigger className="w-28 h-8">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="unopened">Unopened</SelectItem>
                                          <SelectItem value="opened">Opened</SelectItem>
                                          <SelectItem value="damaged">Damaged</SelectItem>
                                          <SelectItem value="expired">Expired</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </TableCell>
                                    <TableCell>
                                      <Checkbox
                                        checked={item.restock}
                                        onCheckedChange={(v) => updateReturnItem(item.id, 'restock', v)}
                                      />
                                    </TableCell>
                                    <TableCell className="font-medium">₹{item.total.toFixed(2)}</TableCell>
                                    <TableCell>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-6 w-6 text-red-500"
                                        onClick={() => removeReturnItem(item.id)}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      )}

                      {/* Reason */}
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Reason for Return:</Label>
                        <Textarea
                          placeholder="Enter reason for return..."
                          value={returnReason}
                          onChange={(e) => setReturnReason(e.target.value)}
                          rows={2}
                        />
                      </div>

                      {/* Summary */}
                      {returnItems.length > 0 && (
                        <Card className="bg-muted/50">
                          <CardContent className="py-3">
                            <div className="flex justify-between items-center">
                              <span className="font-medium">
                                {returnType === 'return' ? 'Total Refund:' : 'Replacement Value:'}
                              </span>
                              <span className="text-xl font-bold text-primary">₹{totalRefund.toFixed(2)}</span>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewReturn(false)}>Cancel</Button>
              <Button
                onClick={() => createReturnMutation.mutate()}
                disabled={createReturnMutation.isPending || returnItems.length === 0}
              >
                {createReturnMutation.isPending ? 'Creating...' : `Create ${returnType === 'return' ? 'Return' : 'Replacement'}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Returns List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Returns</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Return #</TableHead>
                <TableHead>Bill #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : returns?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No returns found
                  </TableCell>
                </TableRow>
              ) : (
                returns?.map((ret: any) => (
                  <TableRow key={ret.id}>
                    <TableCell className="font-medium">{ret.return_number}</TableCell>
                    <TableCell>{ret.bill_number}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{ret.patient_name || 'Walk-in'}</div>
                        <div className="text-xs text-muted-foreground">{ret.patient_phone}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ret.return_type === 'return' ? 'default' : 'secondary'}>
                        {ret.return_type === 'return' ? (
                          <><RotateCcw className="w-3 h-3 mr-1" />Return</>
                        ) : (
                          <><RefreshCw className="w-3 h-3 mr-1" />Replace</>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell>{ret.return_items?.length || 0} items</TableCell>
                    <TableCell className="font-medium">₹{parseFloat(ret.refund_amount || 0).toFixed(2)}</TableCell>
                    <TableCell>{getStatusBadge(ret.status)}</TableCell>
                    <TableCell>{format(new Date(ret.created_at), 'dd MMM yyyy')}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {ret.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-green-600"
                              onClick={() => processReturnMutation.mutate({ returnId: ret.id, action: 'approve' })}
                            >
                              <CheckCircle className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-red-600"
                              onClick={() => processReturnMutation.mutate({ returnId: ret.id, action: 'reject' })}
                            >
                              <XCircle className="w-3 h-3" />
                            </Button>
                          </>
                        )}
                        {ret.status === 'approved' && (
                          <Button
                            size="sm"
                            variant="default"
                            className="h-7"
                            onClick={() => processReturnMutation.mutate({ returnId: ret.id, action: 'complete' })}
                          >
                            <Package className="w-3 h-3 mr-1" />
                            Complete
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default ReturnsPage;
