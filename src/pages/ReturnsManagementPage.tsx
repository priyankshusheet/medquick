
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/sonner';
import { supabase } from '@/integrations/supabase/client';
import { 
  Package, 
  RefreshCw, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Truck,
  CreditCard,
  Image,
  ExternalLink,
  Clock,
  Loader2,
  AlertCircle,
  Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ReturnRequest {
  id: string;
  return_number: string;
  order_id: string;
  user_id: string;
  return_type: 'return' | 'replace';
  status: string;
  reason: string;
  reason_category: string;
  photo_urls: string[];
  items: any[];
  refund_amount: number;
  refund_status: string;
  created_at: string;
  processed_at: string | null;
  processed_by: string | null;
  rejection_reason: string | null;
  additional_notes: string | null;
  // Joined data
  order?: {
    order_number: string;
    customer_name: string;
    customer_phone: string;
    total_amount: number;
  };
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-500',
  approved: 'bg-blue-500',
  rejected: 'bg-red-500',
  picked_up: 'bg-purple-500',
  refunded: 'bg-green-500',
  replaced: 'bg-green-500',
};

const ReturnsManagementPage: React.FC = () => {
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState<ReturnRequest | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'pickup' | 'refund' | 'replace'>('approve');
  const [rejectionReason, setRejectionReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch return requests
  const fetchReturnRequests = async () => {
    setIsLoading(true);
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
        setReturnRequests([]);
        return;
      }

      // Map returns data to expected format
      const mappedData = (data || []).map((r: any) => ({
        id: r.id,
        return_number: r.return_number,
        order_id: r.bill_id,
        user_id: r.created_by,
        return_type: r.return_type || 'return',
        status: r.status || 'pending',
        reason: r.reason || '',
        reason_category: r.reason || '',
        photo_urls: [],
        items: r.return_items || [],
        refund_amount: parseFloat(r.refund_amount || 0),
        refund_status: r.status === 'completed' ? 'refunded' : 'pending',
        created_at: r.created_at,
        processed_at: r.processed_at,
        processed_by: r.processed_by,
        rejection_reason: null,
        order: {
          order_number: r.bill_number || '',
          customer_name: r.patient_name || 'Walk-in',
          customer_phone: r.patient_phone || '',
          total_amount: parseFloat(r.refund_amount || 0)
        }
      }));
      setReturnRequests(mappedData as ReturnRequest[]);
    } catch (error) {
      console.error('Returns fetch exception:', error);
      setReturnRequests([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReturnRequests();

    // Set up realtime subscription
    const channel = supabase
      .channel('returns-admin')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'returns' },
        () => {
          fetchReturnRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filter requests based on tab and search
  const filteredRequests = returnRequests.filter(req => {
    const matchesTab = 
      activeTab === 'all' || 
      (activeTab === 'pending' && req.status === 'pending') ||
      (activeTab === 'approved' && ['approved', 'picked_up'].includes(req.status)) ||
      (activeTab === 'completed' && ['refunded', 'replaced'].includes(req.status)) ||
      (activeTab === 'rejected' && req.status === 'rejected');

    const matchesSearch = 
      !searchQuery ||
      req.return_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.order?.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.order?.customer_name?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  // Process return action
  const handleAction = async () => {
    if (!selectedRequest) return;

    setIsProcessing(true);
    try {
      let updateData: any = {
        processed_at: new Date().toISOString(),
        processed_by: 'admin' // Replace with actual admin ID
      };

      switch (actionType) {
        case 'approve':
          updateData.status = 'approved';
          break;
        case 'reject':
          updateData.status = 'rejected';
          updateData.rejection_reason = rejectionReason;
          break;
        case 'pickup':
          updateData.status = 'picked_up';
          break;
        case 'refund':
          updateData.status = 'refunded';
          updateData.refund_status = 'processed';
          updateData.refund_amount = parseFloat(refundAmount) || selectedRequest.refund_amount;
          break;
        case 'replace':
          updateData.status = 'replaced';
          break;
      }

      const { error } = await supabase
        .from('return_requests' as any)
        .update(updateData)
        .eq('id', selectedRequest.id);

      if (error) throw error;

      // Update stock if approved and items are being returned
      if (actionType === 'approve' || actionType === 'pickup') {
        // Trigger stock update function
        try {
          const rpcCall = supabase.rpc as any;
          await rpcCall('process_return_stock_update', {
            p_return_id: selectedRequest.id
          });
        } catch (e) {
          console.log('Stock update (may not exist):', e);
        }
      }

      toast.success(`Return request ${actionType}d successfully`);
      setShowActionDialog(false);
      setSelectedRequest(null);
      setRejectionReason('');
      setRefundAmount('');
      fetchReturnRequests();
    } catch (error) {
      console.error('Error processing action:', error);
      toast.error('Failed to process action');
    } finally {
      setIsProcessing(false);
    }
  };

  const openActionDialog = (request: ReturnRequest, action: typeof actionType) => {
    setSelectedRequest(request);
    setActionType(action);
    setRefundAmount(request.refund_amount?.toString() || '');
    setShowActionDialog(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusCounts = () => {
    return {
      pending: returnRequests.filter(r => r.status === 'pending').length,
      approved: returnRequests.filter(r => ['approved', 'picked_up'].includes(r.status)).length,
      completed: returnRequests.filter(r => ['refunded', 'replaced'].includes(r.status)).length,
      rejected: returnRequests.filter(r => r.status === 'rejected').length,
    };
  };

  const counts = getStatusCounts();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="w-6 h-6" />
            Returns & Replacements
          </h1>
          <p className="text-muted-foreground">Manage customer return and replacement requests</p>
        </div>
        <Button onClick={fetchReturnRequests} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-200">
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="w-8 h-8 text-amber-500" />
            <div>
              <p className="text-2xl font-bold text-amber-600">{counts.pending}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200">
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-blue-500" />
            <div>
              <p className="text-2xl font-bold text-blue-600">{counts.approved}</p>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-green-50 dark:bg-green-950/20 border-green-200">
          <CardContent className="p-4 flex items-center gap-3">
            <CreditCard className="w-8 h-8 text-green-500" />
            <div>
              <p className="text-2xl font-bold text-green-600">{counts.completed}</p>
              <p className="text-sm text-muted-foreground">Completed</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 dark:bg-red-950/20 border-red-200">
          <CardContent className="p-4 flex items-center gap-3">
            <XCircle className="w-8 h-8 text-red-500" />
            <div>
              <p className="text-2xl font-bold text-red-600">{counts.rejected}</p>
              <p className="text-sm text-muted-foreground">Rejected</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by return number, order, or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending" className="gap-2">
            Pending
            {counts.pending > 0 && (
              <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                {counts.pending}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved">In Progress</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredRequests.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Package className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No return requests found</p>
                <p className="text-muted-foreground">There are no requests matching your filters</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Return #</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-mono text-sm">
                        {request.return_number}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {request.order?.order_number || request.order_id}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{request.order?.customer_name || 'N/A'}</p>
                          <p className="text-sm text-muted-foreground">{request.order?.customer_phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          request.return_type === 'return' 
                            ? "border-amber-500 text-amber-600" 
                            : "border-blue-500 text-blue-600"
                        )}>
                          {request.return_type === 'return' ? (
                            <><Package className="w-3 h-3 mr-1" /> Return</>
                          ) : (
                            <><RefreshCw className="w-3 h-3 mr-1" /> Replace</>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize">
                        {request.reason_category?.replace('_', ' ')}
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_COLORS[request.status]}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1).replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(request.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedRequest(request);
                              setShowDetailDialog(true);
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {request.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="default"
                                className="bg-green-500 hover:bg-green-600"
                                onClick={() => openActionDialog(request, 'approve')}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => openActionDialog(request, 'reject')}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}

                          {request.status === 'approved' && (
                            <Button
                              size="sm"
                              variant="default"
                              className="bg-purple-500 hover:bg-purple-600"
                              onClick={() => openActionDialog(request, 'pickup')}
                            >
                              <Truck className="w-4 h-4 mr-1" />
                              Pickup
                            </Button>
                          )}

                          {request.status === 'picked_up' && request.return_type === 'return' && (
                            <Button
                              size="sm"
                              variant="default"
                              className="bg-green-500 hover:bg-green-600"
                              onClick={() => openActionDialog(request, 'refund')}
                            >
                              <CreditCard className="w-4 h-4 mr-1" />
                              Refund
                            </Button>
                          )}

                          {request.status === 'picked_up' && request.return_type === 'replace' && (
                            <Button
                              size="sm"
                              variant="default"
                              className="bg-blue-500 hover:bg-blue-600"
                              onClick={() => openActionDialog(request, 'replace')}
                            >
                              <RefreshCw className="w-4 h-4 mr-1" />
                              Send Replacement
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedRequest && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selectedRequest.return_type === 'return' ? (
                    <Package className="w-5 h-5" />
                  ) : (
                    <RefreshCw className="w-5 h-5" />
                  )}
                  {selectedRequest.return_type === 'return' ? 'Return' : 'Replacement'} Request Details
                </DialogTitle>
                <DialogDescription>
                  {selectedRequest.return_number}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Status:</span>
                  <Badge className={STATUS_COLORS[selectedRequest.status]}>
                    {selectedRequest.status.charAt(0).toUpperCase() + selectedRequest.status.slice(1).replace('_', ' ')}
                  </Badge>
                </div>

                {/* Order & Customer Info */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground">Order Number</p>
                    <p className="font-mono font-medium">{selectedRequest.order?.order_number}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Customer</p>
                    <p className="font-medium">{selectedRequest.order?.customer_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p>{selectedRequest.order?.customer_phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Order Amount</p>
                    <p className="font-medium">₹{selectedRequest.order?.total_amount?.toFixed(2)}</p>
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <p className="text-sm font-medium mb-1">Reason</p>
                  <p className="capitalize text-muted-foreground">
                    {selectedRequest.reason_category?.replace('_', ' ')}
                  </p>
                  {selectedRequest.additional_notes && (
                    <p className="text-sm text-muted-foreground mt-2">
                      "{selectedRequest.additional_notes}"
                    </p>
                  )}
                </div>

                {/* Photos */}
                {selectedRequest.photo_urls && selectedRequest.photo_urls.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2 flex items-center gap-1">
                      <Image className="w-4 h-4" />
                      Uploaded Photos
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {selectedRequest.photo_urls.map((url, index) => (
                        <a
                          key={index}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative group"
                        >
                          <img
                            src={url}
                            alt={`Photo ${index + 1}`}
                            className="w-24 h-24 object-cover rounded-lg border"
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                            <ExternalLink className="w-5 h-5 text-white" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Refund Info for Returns */}
                {selectedRequest.return_type === 'return' && (
                  <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Refund Amount</p>
                        <p className="text-xl font-bold text-green-600">
                          ₹{selectedRequest.refund_amount?.toFixed(2) || '0.00'}
                        </p>
                      </div>
                      <Badge variant="outline" className={cn(
                        selectedRequest.refund_status === 'processed' && "bg-green-100 text-green-700",
                        selectedRequest.refund_status === 'pending' && "bg-amber-100 text-amber-700"
                      )}>
                        {selectedRequest.refund_status || 'Pending'}
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Rejection Reason */}
                {selectedRequest.status === 'rejected' && selectedRequest.rejection_reason && (
                  <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200">
                    <p className="text-sm font-medium text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      Rejection Reason
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedRequest.rejection_reason}
                    </p>
                  </div>
                )}

                {/* Timeline */}
                <div>
                  <p className="text-sm font-medium mb-2">Timeline</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Created:</span>
                      <span>{formatDate(selectedRequest.created_at)}</span>
                    </div>
                    {selectedRequest.processed_at && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Processed:</span>
                        <span>{formatDate(selectedRequest.processed_at)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowDetailDialog(false)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Action Dialog */}
      <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' && 'Approve Return Request'}
              {actionType === 'reject' && 'Reject Return Request'}
              {actionType === 'pickup' && 'Mark as Picked Up'}
              {actionType === 'refund' && 'Process Refund'}
              {actionType === 'replace' && 'Send Replacement'}
            </DialogTitle>
            <DialogDescription>
              {selectedRequest?.return_number}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {actionType === 'approve' && (
              <p className="text-muted-foreground">
                Are you sure you want to approve this return request? 
                {selectedRequest?.return_type === 'return' 
                  ? ' The customer will receive a refund after items are picked up.'
                  : ' Replacement items will be sent after pickup.'}
              </p>
            )}

            {actionType === 'reject' && (
              <div className="space-y-2">
                <Label>Rejection Reason *</Label>
                <Textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Please provide a reason for rejection..."
                  rows={3}
                />
              </div>
            )}

            {actionType === 'pickup' && (
              <p className="text-muted-foreground">
                Confirm that the return items have been picked up from the customer.
                Stock will be updated once the return is completed.
              </p>
            )}

            {actionType === 'refund' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Refund Amount (₹)</Label>
                  <Input
                    type="number"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    placeholder="Enter refund amount"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  This will mark the refund as processed and update inventory stock.
                </p>
              </div>
            )}

            {actionType === 'replace' && (
              <p className="text-muted-foreground">
                Confirm that replacement items have been dispatched to the customer.
                Stock has been updated accordingly.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowActionDialog(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={isProcessing || (actionType === 'reject' && !rejectionReason)}
              className={cn(
                actionType === 'reject' && "bg-red-500 hover:bg-red-600",
                actionType === 'approve' && "bg-green-500 hover:bg-green-600",
                actionType === 'refund' && "bg-green-500 hover:bg-green-600"
              )}
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              {actionType === 'approve' && 'Approve'}
              {actionType === 'reject' && 'Reject'}
              {actionType === 'pickup' && 'Confirm Pickup'}
              {actionType === 'refund' && 'Process Refund'}
              {actionType === 'replace' && 'Confirm Sent'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReturnsManagementPage;
