
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/components/ui/sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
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
  Eye,
  User,
  Phone,
  FileText,
  ShieldCheck,
  ShieldX,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// Staff verification reasons for approval/rejection
const STAFF_VERIFICATION_REASONS = [
  { 
    value: 'wrong_medicine', 
    label: 'Wrong medicine was given by the pharmacy',
    icon: '💊',
    color: 'text-red-500'
  },
  { 
    value: 'expired_damaged', 
    label: 'Expired or damaged medicine was sold',
    icon: '⚠️',
    color: 'text-orange-500'
  },
  { 
    value: 'manufacturing_defect', 
    label: 'Manufacturing defect (broken seal, leakage)',
    icon: '🔧',
    color: 'text-yellow-500'
  },
  { 
    value: 'immediate_return', 
    label: 'Immediately returned (same day or within a few hours)',
    icon: '⏱️',
    color: 'text-blue-500'
  },
  { 
    value: 'original_bill_intact', 
    label: 'Original bill & intact packaging available',
    icon: '📋',
    color: 'text-green-500'
  },
];

const REJECTION_REASONS = [
  { value: 'no_valid_reason', label: 'No valid reason for return' },
  { value: 'past_return_window', label: 'Past return window (48 hours)' },
  { value: 'product_used', label: 'Product has been used/opened' },
  { value: 'no_original_packaging', label: 'Original packaging missing' },
  { value: 'no_bill', label: 'Original bill not available' },
  { value: 'customer_fault', label: 'Damage caused by customer' },
  { value: 'policy_violation', label: 'Violates return policy' },
];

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
  processed_by_name?: string | null;
  staff_verification_reason?: string | null;
  rejection_reason: string | null;
  additional_notes: string | null;
  order?: {
    order_number: string;
    customer_name: string;
    customer_phone: string;
    customer_email?: string;
    total_amount: number;
  };
}

const StaffReturnsPage: React.FC = () => {
  const { user } = useAuth();
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState<ReturnRequest | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [staffVerificationReason, setStaffVerificationReason] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Get staff name from user
  const staffName = user?.name || 'Staff';
  const staffId = user?.id || 'unknown';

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
        processed_by_name: null,
        staff_verification_reason: null,
        rejection_reason: null,
        additional_notes: r.notes,
        order: {
          order_number: r.bill_number || '',
          customer_name: r.patient_name || 'Walk-in',
          customer_phone: r.patient_phone || '',
          customer_email: '',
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

    // Realtime subscription
    const channel = supabase
      .channel('staff-returns')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'returns' },
        (payload) => {
          console.log('Return update:', payload);
          fetchReturnRequests();
          if (payload.eventType === 'INSERT') {
            toast.info('New return request received!', {
              description: 'A customer has submitted a new return request.'
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filter requests
  const filteredRequests = returnRequests.filter(req => {
    const matchesTab = 
      activeTab === 'all' || 
      (activeTab === 'pending' && req.status === 'pending') ||
      (activeTab === 'approved' && ['approved', 'picked_up', 'refunded', 'replaced'].includes(req.status)) ||
      (activeTab === 'rejected' && req.status === 'rejected');

    const matchesSearch = 
      !searchQuery ||
      req.return_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.order?.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.order?.customer_name?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  // Approve return request
  const handleApprove = async () => {
    if (!selectedRequest || !staffVerificationReason) {
      toast.error('Please select a verification reason');
      return;
    }

    setIsProcessing(true);
    try {
      const updateData = {
        status: 'approved',
        processed_at: new Date().toISOString(),
        processed_by: staffId,
        processed_by_name: staffName,
        staff_verification_reason: staffVerificationReason,
        additional_notes: additionalNotes || null
      };

      const { error } = await supabase
        .from('return_requests' as any)
        .update(updateData)
        .eq('id', selectedRequest.id);

      if (error) throw error;

      // Update stock
      try {
        const rpcCall = supabase.rpc as any;
        await rpcCall('process_return_stock_update', { p_return_id: selectedRequest.id });
      } catch (e) {
        console.log('Stock update:', e);
      }

      toast.success('Return request approved successfully!', {
        description: `Request ${selectedRequest.return_number} has been approved.`
      });

      setShowApprovalDialog(false);
      resetDialogState();
      fetchReturnRequests();
    } catch (error) {
      console.error('Error approving request:', error);
      toast.error('Failed to approve request');
    } finally {
      setIsProcessing(false);
    }
  };

  // Reject return request
  const handleReject = async () => {
    if (!selectedRequest || !rejectionReason) {
      toast.error('Please select a rejection reason');
      return;
    }

    setIsProcessing(true);
    try {
      const updateData = {
        status: 'rejected',
        processed_at: new Date().toISOString(),
        processed_by: staffId,
        processed_by_name: staffName,
        rejection_reason: rejectionReason,
        additional_notes: additionalNotes || null
      };

      const { error } = await supabase
        .from('return_requests' as any)
        .update(updateData)
        .eq('id', selectedRequest.id);

      if (error) throw error;

      toast.success('Return request rejected', {
        description: `Request ${selectedRequest.return_number} has been rejected.`
      });

      setShowRejectionDialog(false);
      resetDialogState();
      fetchReturnRequests();
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error('Failed to reject request');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetDialogState = () => {
    setSelectedRequest(null);
    setStaffVerificationReason('');
    setRejectionReason('');
    setAdditionalNotes('');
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

  const getStatusCounts = () => ({
    pending: returnRequests.filter(r => r.status === 'pending').length,
    approved: returnRequests.filter(r => ['approved', 'picked_up', 'refunded', 'replaced'].includes(r.status)).length,
    rejected: returnRequests.filter(r => r.status === 'rejected').length,
  });

  const counts = getStatusCounts();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent flex items-center gap-2">
            <Package className="w-8 h-8 text-primary" />
            Returns Management
          </h1>
          <p className="text-muted-foreground mt-1">Review and process customer return requests</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="px-3 py-1">
            <User className="w-3 h-3 mr-1" />
            {staffName}
          </Badge>
          <Button onClick={fetchReturnRequests} variant="outline" size="sm" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/40 dark:to-amber-900/20 border-amber-200 dark:border-amber-800 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-20 h-20 bg-amber-500/10 rounded-full -mr-10 -mt-10" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-600 dark:text-amber-400">Pending Review</p>
                <p className="text-3xl font-bold text-amber-700 dark:text-amber-300">{counts.pending}</p>
              </div>
              <div className="w-14 h-14 rounded-full bg-amber-500/20 flex items-center justify-center">
                <Clock className="w-7 h-7 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/40 dark:to-green-900/20 border-green-200 dark:border-green-800 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-20 h-20 bg-green-500/10 rounded-full -mr-10 -mt-10" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600 dark:text-green-400">Approved</p>
                <p className="text-3xl font-bold text-green-700 dark:text-green-300">{counts.approved}</p>
              </div>
              <div className="w-14 h-14 rounded-full bg-green-500/20 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950/40 dark:to-red-900/20 border-red-200 dark:border-red-800 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-20 h-20 bg-red-500/10 rounded-full -mr-10 -mt-10" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600 dark:text-red-400">Rejected</p>
                <p className="text-3xl font-bold text-red-700 dark:text-red-300">{counts.rejected}</p>
              </div>
              <div className="w-14 h-14 rounded-full bg-red-500/20 flex items-center justify-center">
                <XCircle className="w-7 h-7 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Search & Tabs */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="space-y-4"
      >
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by return number, order, or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background/50 backdrop-blur-sm"
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="pending" className="gap-2 data-[state=active]:bg-amber-500 data-[state=active]:text-white">
              <Clock className="w-4 h-4" />
              Pending
              {counts.pending > 0 && (
                <Badge className="ml-1 bg-amber-600 text-white text-xs px-1.5">{counts.pending}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="approved" className="gap-2 data-[state=active]:bg-green-500 data-[state=active]:text-white">
              <CheckCircle2 className="w-4 h-4" />
              Approved
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-2 data-[state=active]:bg-red-500 data-[state=active]:text-white">
              <XCircle className="w-4 h-4" />
              Rejected
            </TabsTrigger>
            <TabsTrigger value="all" className="gap-2">
              <Package className="w-4 h-4" />
              All
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredRequests.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium">No return requests</h3>
                  <p className="text-muted-foreground text-center mt-1">
                    {activeTab === 'pending' ? 'No pending requests to review' : 'No requests found'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid gap-4"
              >
                {filteredRequests.map((request) => (
                  <motion.div key={request.id} variants={itemVariants}>
                    <Card className={cn(
                      "overflow-hidden transition-all duration-300 hover:shadow-lg",
                      request.status === 'pending' && "border-l-4 border-l-amber-500",
                      request.status === 'approved' && "border-l-4 border-l-green-500",
                      request.status === 'rejected' && "border-l-4 border-l-red-500"
                    )}>
                      <CardContent className="p-0">
                        <div className="flex flex-col lg:flex-row">
                          {/* Main Info */}
                          <div className="flex-1 p-5">
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-mono text-sm font-semibold">{request.return_number}</span>
                                  <Badge className={cn(
                                    "text-xs",
                                    request.return_type === 'return' 
                                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" 
                                      : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                  )}>
                                    {request.return_type === 'return' ? '↩ Return' : '🔄 Replace'}
                                  </Badge>
                                  <Badge className={cn(
                                    "text-xs",
                                    request.status === 'pending' && "bg-amber-500",
                                    request.status === 'approved' && "bg-green-500",
                                    request.status === 'rejected' && "bg-red-500",
                                    ['picked_up', 'refunded', 'replaced'].includes(request.status) && "bg-blue-500"
                                  )}>
                                    {request.status.charAt(0).toUpperCase() + request.status.slice(1).replace('_', ' ')}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Order: {request.order?.order_number || request.order_id}
                                </p>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {formatDate(request.created_at)}
                              </span>
                            </div>

                            {/* Customer Info */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm font-medium">{request.order?.customer_name || 'N/A'}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm">{request.order?.customer_phone || 'N/A'}</span>
                              </div>
                            </div>

                            {/* Customer Reason */}
                            <div className="bg-muted/50 rounded-lg p-3 mb-4">
                              <p className="text-xs text-muted-foreground mb-1">Customer's Reason</p>
                              <p className="text-sm font-medium capitalize">
                                {request.reason_category?.replace('_', ' ')}
                              </p>
                              {request.additional_notes && (
                                <p className="text-xs text-muted-foreground mt-1 italic">
                                  "{request.additional_notes}"
                                </p>
                              )}
                            </div>

                            {/* Photo Preview */}
                            {request.photo_urls && request.photo_urls.length > 0 && (
                              <div className="flex gap-2 overflow-x-auto pb-2">
                                {request.photo_urls.slice(0, 3).map((url, idx) => (
                                  <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                                    <img 
                                      src={url} 
                                      alt={`Photo ${idx + 1}`}
                                      className="w-16 h-16 object-cover rounded-lg border hover:opacity-80 transition-opacity"
                                    />
                                  </a>
                                ))}
                                {request.photo_urls.length > 3 && (
                                  <div className="w-16 h-16 rounded-lg border bg-muted flex items-center justify-center text-sm font-medium">
                                    +{request.photo_urls.length - 3}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Staff Info (if processed) */}
                            {request.processed_by && (
                              <div className="mt-4 pt-4 border-t">
                                <div className="flex items-center gap-2 text-sm">
                                  <Badge variant="outline" className="gap-1">
                                    <User className="w-3 h-3" />
                                    {request.processed_by_name || request.processed_by}
                                  </Badge>
                                  {request.staff_verification_reason && (
                                    <span className="text-muted-foreground text-xs">
                                      Reason: {STAFF_VERIFICATION_REASONS.find(r => r.value === request.staff_verification_reason)?.label || request.staff_verification_reason}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Actions Panel */}
                          <div className="lg:w-48 p-5 bg-muted/30 border-t lg:border-t-0 lg:border-l flex flex-row lg:flex-col gap-2 justify-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowDetailDialog(true);
                              }}
                              className="flex-1 lg:flex-none gap-2"
                            >
                              <Eye className="w-4 h-4" />
                              View Details
                            </Button>

                            {request.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedRequest(request);
                                    setShowApprovalDialog(true);
                                  }}
                                  className="flex-1 lg:flex-none gap-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg shadow-green-500/25"
                                >
                                  <ShieldCheck className="w-4 h-4" />
                                  Approve
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedRequest(request);
                                    setShowRejectionDialog(true);
                                  }}
                                  className="flex-1 lg:flex-none gap-2 shadow-lg shadow-red-500/25"
                                >
                                  <ShieldX className="w-4 h-4" />
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Return Request Details
            </DialogTitle>
            <DialogDescription>
              {selectedRequest?.return_number}
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6">
                {/* Status & Type */}
                <div className="flex items-center gap-2">
                  <Badge className={cn(
                    selectedRequest.return_type === 'return' 
                      ? "bg-amber-100 text-amber-700" 
                      : "bg-blue-100 text-blue-700"
                  )}>
                    {selectedRequest.return_type === 'return' ? '↩ Return' : '🔄 Replacement'}
                  </Badge>
                  <Badge className={cn(
                    selectedRequest.status === 'pending' && "bg-amber-500",
                    selectedRequest.status === 'approved' && "bg-green-500",
                    selectedRequest.status === 'rejected' && "bg-red-500"
                  )}>
                    {selectedRequest.status.toUpperCase()}
                  </Badge>
                </div>

                {/* Order & Customer */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground">Order Number</p>
                    <p className="font-mono font-medium">{selectedRequest.order?.order_number}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Order Amount</p>
                    <p className="font-medium">₹{selectedRequest.order?.total_amount?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Customer Name</p>
                    <p className="font-medium">{selectedRequest.order?.customer_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedRequest.order?.customer_phone}</p>
                  </div>
                </div>

                {/* Customer's Reason */}
                <div>
                  <h4 className="font-medium mb-2">Customer's Reason for {selectedRequest.return_type}</h4>
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
                    <p className="font-medium capitalize">{selectedRequest.reason_category?.replace('_', ' ')}</p>
                    {selectedRequest.additional_notes && (
                      <p className="text-sm text-muted-foreground mt-2">"{selectedRequest.additional_notes}"</p>
                    )}
                  </div>
                </div>

                {/* Photos */}
                {selectedRequest.photo_urls && selectedRequest.photo_urls.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      Uploaded Photos ({selectedRequest.photo_urls.length})
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedRequest.photo_urls.map((url, idx) => (
                        <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="relative group">
                          <img src={url} alt={`Photo ${idx + 1}`} className="w-full h-24 object-cover rounded-lg border" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                            <ExternalLink className="w-5 h-5 text-white" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Refund Info */}
                {selectedRequest.return_type === 'return' && selectedRequest.refund_amount > 0 && (
                  <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Refund Amount</p>
                        <p className="text-2xl font-bold text-green-600">₹{selectedRequest.refund_amount?.toFixed(2)}</p>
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

                {/* Staff Action Info */}
                {selectedRequest.processed_by && (
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-2">Processing Details</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Processed By</p>
                        <p className="font-medium">{selectedRequest.processed_by_name || selectedRequest.processed_by}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Processed At</p>
                        <p className="font-medium">{selectedRequest.processed_at ? formatDate(selectedRequest.processed_at) : 'N/A'}</p>
                      </div>
                      {selectedRequest.staff_verification_reason && (
                        <div className="col-span-2">
                          <p className="text-muted-foreground">Staff Verification Reason</p>
                          <p className="font-medium">
                            {STAFF_VERIFICATION_REASONS.find(r => r.value === selectedRequest.staff_verification_reason)?.label || selectedRequest.staff_verification_reason}
                          </p>
                        </div>
                      )}
                      {selectedRequest.rejection_reason && (
                        <div className="col-span-2">
                          <p className="text-muted-foreground">Rejection Reason</p>
                          <p className="font-medium text-red-600">
                            {REJECTION_REASONS.find(r => r.value === selectedRequest.rejection_reason)?.label || selectedRequest.rejection_reason}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <ShieldCheck className="w-5 h-5" />
              Approve Return Request
            </DialogTitle>
            <DialogDescription>
              Select the verification reason for approving this request
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm font-medium">{selectedRequest?.return_number}</p>
              <p className="text-xs text-muted-foreground">
                {selectedRequest?.order?.customer_name} • {selectedRequest?.return_type === 'return' ? 'Return' : 'Replacement'}
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-base font-medium">
                Verification Reason <span className="text-red-500">*</span>
              </Label>
              <p className="text-sm text-muted-foreground mb-3">
                Select the reason that applies to this return request
              </p>
              <RadioGroup value={staffVerificationReason} onValueChange={setStaffVerificationReason}>
                {STAFF_VERIFICATION_REASONS.map((reason) => (
                  <motion.div
                    key={reason.value}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <Label
                      htmlFor={reason.value}
                      className={cn(
                        "flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all",
                        staffVerificationReason === reason.value
                          ? "border-green-500 bg-green-50 dark:bg-green-950/20"
                          : "border-muted hover:border-green-300"
                      )}
                    >
                      <RadioGroupItem value={reason.value} id={reason.value} />
                      <span className="text-xl">{reason.icon}</span>
                      <span className="text-sm">{reason.label}</span>
                    </Label>
                  </motion.div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Additional Notes (Optional)</Label>
              <Textarea
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Any additional notes about this approval..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowApprovalDialog(false); resetDialogState(); }} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              onClick={handleApprove} 
              disabled={isProcessing || !staffVerificationReason}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 gap-2"
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Approve Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <ShieldX className="w-5 h-5" />
              Reject Return Request
            </DialogTitle>
            <DialogDescription>
              Select the reason for rejecting this request
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm font-medium">{selectedRequest?.return_number}</p>
              <p className="text-xs text-muted-foreground">
                {selectedRequest?.order?.customer_name} • {selectedRequest?.return_type === 'return' ? 'Return' : 'Replacement'}
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-base font-medium">
                Rejection Reason <span className="text-red-500">*</span>
              </Label>
              <RadioGroup value={rejectionReason} onValueChange={setRejectionReason}>
                {REJECTION_REASONS.map((reason) => (
                  <motion.div
                    key={reason.value}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <Label
                      htmlFor={`reject-${reason.value}`}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                        rejectionReason === reason.value
                          ? "border-red-500 bg-red-50 dark:bg-red-950/20"
                          : "border-muted hover:border-red-300"
                      )}
                    >
                      <RadioGroupItem value={reason.value} id={`reject-${reason.value}`} />
                      <span className="text-sm">{reason.label}</span>
                    </Label>
                  </motion.div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Additional Notes (Optional)</Label>
              <Textarea
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Any additional notes about this rejection..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowRejectionDialog(false); resetDialogState(); }} disabled={isProcessing}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleReject} 
              disabled={isProcessing || !rejectionReason}
              className="gap-2"
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StaffReturnsPage;
