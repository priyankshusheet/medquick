import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Package, 
  RefreshCw, 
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
  Phone,
  FileText,
  ShieldCheck,
  ShieldX,
  ArrowRight,
  Inbox,
  Bell,
  CalendarDays
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface ReturnRequest {
  id: string;
  return_number: string;
  order_id: string;
  return_type: 'return' | 'replace';
  status: string;
  reason: string;
  reason_category: string;
  photo_urls: string[];
  refund_amount: number;
  refund_status: string;
  created_at: string;
  processed_at: string | null;
  processed_by_name?: string | null;
  staff_verification_reason?: string | null;
  rejection_reason: string | null;
  order?: {
    order_number: string;
    total_amount: number;
  };
}

const STATUS_CONFIG = {
  pending: {
    label: 'Pending Review',
    color: 'bg-amber-500',
    bgColor: 'bg-amber-50 dark:bg-amber-950/20',
    borderColor: 'border-amber-200 dark:border-amber-800',
    textColor: 'text-amber-700 dark:text-amber-400',
    icon: Clock,
    description: 'Your request is being reviewed by our team'
  },
  approved: {
    label: 'Approved',
    color: 'bg-green-500',
    bgColor: 'bg-green-50 dark:bg-green-950/20',
    borderColor: 'border-green-200 dark:border-green-800',
    textColor: 'text-green-700 dark:text-green-400',
    icon: ShieldCheck,
    description: 'Your request has been approved'
  },
  rejected: {
    label: 'Rejected',
    color: 'bg-red-500',
    bgColor: 'bg-red-50 dark:bg-red-950/20',
    borderColor: 'border-red-200 dark:border-red-800',
    textColor: 'text-red-700 dark:text-red-400',
    icon: ShieldX,
    description: 'Your request has been rejected'
  },
  picked_up: {
    label: 'Picked Up',
    color: 'bg-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-950/20',
    borderColor: 'border-blue-200 dark:border-blue-800',
    textColor: 'text-blue-700 dark:text-blue-400',
    icon: Truck,
    description: 'Items have been picked up'
  },
  refunded: {
    label: 'Refunded',
    color: 'bg-emerald-500',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/20',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
    textColor: 'text-emerald-700 dark:text-emerald-400',
    icon: CreditCard,
    description: 'Refund has been processed'
  },
  replaced: {
    label: 'Replaced',
    color: 'bg-purple-500',
    bgColor: 'bg-purple-50 dark:bg-purple-950/20',
    borderColor: 'border-purple-200 dark:border-purple-800',
    textColor: 'text-purple-700 dark:text-purple-400',
    icon: Package,
    description: 'Replacement has been completed'
  }
};

const REJECTION_REASONS: Record<string, string> = {
  no_valid_reason: 'No valid reason for return',
  past_return_window: 'Past return window (48 hours)',
  product_used: 'Product has been used/opened',
  no_original_packaging: 'Original packaging missing',
  no_bill: 'Original bill not available',
  customer_fault: 'Damage caused by customer',
  policy_violation: 'Violates return policy',
};

const CustomerReturnsPage: React.FC = () => {
  const { user } = useAuth();
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<ReturnRequest | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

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

    // Realtime subscription for live updates
    const channel = supabase
      .channel('customer-returns-live')
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'returns',
          filter: `user_id=eq.${user?.id}`
        },
        (payload) => {
          console.log('Customer: Return request update:', payload);
          fetchReturnRequests();
          
          if (payload.eventType === 'UPDATE') {
            const newStatus = (payload.new as any)?.status;
            if (newStatus === 'approved') {
              toast.success('🎉 Your return request has been approved!', {
                description: 'We will process your refund/replacement soon.',
                duration: 5000
              });
            } else if (newStatus === 'rejected') {
              toast.error('Your return request has been rejected', {
                description: 'View the details to see the reason.',
                duration: 5000
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  // Filter requests
  const filteredRequests = returnRequests.filter(req => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pending') return req.status === 'pending';
    if (activeTab === 'processed') return ['approved', 'rejected', 'picked_up', 'refunded', 'replaced'].includes(req.status);
    return true;
  });

  const getStatusConfig = (status: string) => {
    return STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 100 } }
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
            My Returns & Replacements
          </h1>
          <p className="text-muted-foreground mt-1">
            Track the status of your return and replacement requests
          </p>
        </div>
        <Button onClick={fetchReturnRequests} variant="outline" size="sm" className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </motion.div>

      {/* Status Legend */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4">
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <div key={key} className="flex items-center gap-2">
                  <div className={cn("w-3 h-3 rounded-full", config.color)} />
                  <span className="text-sm text-muted-foreground">{config.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted/50">
          <TabsTrigger value="all" className="gap-2">
            <Package className="w-4 h-4" />
            All ({returnRequests.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2">
            <Clock className="w-4 h-4" />
            Pending ({returnRequests.filter(r => r.status === 'pending').length})
          </TabsTrigger>
          <TabsTrigger value="processed" className="gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Processed
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredRequests.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Inbox className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold">No return requests</h3>
                  <p className="text-muted-foreground text-center mt-2 max-w-md">
                    You haven't submitted any return or replacement requests yet.
                    If you have an issue with an order, you can request a return within 48 hours of delivery.
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid gap-4"
            >
              <AnimatePresence>
                {filteredRequests.map((request) => {
                  const statusConfig = getStatusConfig(request.status);
                  const StatusIcon = statusConfig.icon;
                  
                  return (
                    <motion.div key={request.id} variants={itemVariants} layout>
                      <Card 
                        className={cn(
                          "overflow-hidden transition-all duration-300 hover:shadow-lg cursor-pointer",
                          "border-l-4",
                          statusConfig.borderColor
                        )}
                        onClick={() => {
                          setSelectedRequest(request);
                          setShowDetailDialog(true);
                        }}
                        style={{ borderLeftColor: `var(--${request.status === 'pending' ? 'amber' : request.status === 'approved' ? 'green' : request.status === 'rejected' ? 'red' : 'blue'}-500)` }}
                      >
                        <CardContent className="p-0">
                          <div className="flex flex-col md:flex-row">
                            {/* Status Indicator */}
                            <div className={cn("w-full md:w-48 p-5 flex flex-col items-center justify-center gap-2", statusConfig.bgColor)}>
                              <div className={cn(
                                "w-14 h-14 rounded-full flex items-center justify-center",
                                request.status === 'pending' && "bg-amber-100 dark:bg-amber-900/50",
                                request.status === 'approved' && "bg-green-100 dark:bg-green-900/50",
                                request.status === 'rejected' && "bg-red-100 dark:bg-red-900/50",
                                ['picked_up', 'refunded', 'replaced'].includes(request.status) && "bg-blue-100 dark:bg-blue-900/50"
                              )}>
                                <StatusIcon className={cn("w-7 h-7", statusConfig.textColor)} />
                              </div>
                              <Badge className={statusConfig.color}>{statusConfig.label}</Badge>
                              <p className="text-xs text-center text-muted-foreground mt-1">
                                {statusConfig.description}
                              </p>
                            </div>

                            {/* Details */}
                            <div className="flex-1 p-5">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-mono text-sm font-semibold">{request.return_number}</span>
                                    <Badge variant="outline" className={cn(
                                      "text-xs",
                                      request.return_type === 'return' 
                                        ? "bg-amber-100/50 text-amber-700 border-amber-200" 
                                        : "bg-blue-100/50 text-blue-700 border-blue-200"
                                    )}>
                                      {request.return_type === 'return' ? '↩ Return' : '🔄 Replace'}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    Order: {request.order?.order_number || request.order_id}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs text-muted-foreground">Submitted</p>
                                  <p className="text-sm font-medium">{formatDate(request.created_at)}</p>
                                </div>
                              </div>

                              {/* Reason */}
                              <div className="mb-3">
                                <p className="text-sm text-muted-foreground">Your reason:</p>
                                <p className="text-sm font-medium capitalize">{request.reason_category?.replace('_', ' ')}</p>
                              </div>

                              {/* Refund Amount (for returns) */}
                              {request.return_type === 'return' && request.refund_amount > 0 && (
                                <div className="flex items-center gap-2 mb-3">
                                  <CreditCard className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-sm">Refund Amount:</span>
                                  <span className="font-semibold text-green-600">₹{request.refund_amount.toFixed(2)}</span>
                                  {request.status === 'approved' && request.refund_status === 'pending' && (
                                    <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                                      Processing
                                    </Badge>
                                  )}
                                </div>
                              )}

                              {/* Photo Thumbnails */}
                              {request.photo_urls && request.photo_urls.length > 0 && (
                                <div className="flex gap-2 mt-3">
                                  {request.photo_urls.slice(0, 3).map((url, idx) => (
                                    <img 
                                      key={idx}
                                      src={url} 
                                      alt={`Photo ${idx + 1}`}
                                      className="w-12 h-12 object-cover rounded border"
                                    />
                                  ))}
                                  {request.photo_urls.length > 3 && (
                                    <div className="w-12 h-12 rounded border bg-muted flex items-center justify-center text-xs font-medium">
                                      +{request.photo_urls.length - 3}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Rejection Reason (if rejected) */}
                              {request.status === 'rejected' && request.rejection_reason && (
                                <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                                  <p className="text-xs text-red-600 font-medium mb-1">Reason for rejection:</p>
                                  <p className="text-sm text-red-700 dark:text-red-400">
                                    {REJECTION_REASONS[request.rejection_reason] || request.rejection_reason}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* View Details Arrow */}
                            <div className="hidden md:flex items-center px-4 text-muted-foreground hover:text-primary transition-colors">
                              <ArrowRight className="w-5 h-5" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </TabsContent>
      </Tabs>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Request Details
            </DialogTitle>
            <DialogDescription>
              {selectedRequest?.return_number}
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6">
                {/* Status Card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  {(() => {
                    const statusConfig = getStatusConfig(selectedRequest.status);
                    const StatusIcon = statusConfig.icon;
                    return (
                      <Card className={cn(statusConfig.bgColor, statusConfig.borderColor)}>
                        <CardContent className="p-6 text-center">
                          <div className={cn(
                            "w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-3",
                            selectedRequest.status === 'pending' && "bg-amber-100 dark:bg-amber-900/50",
                            selectedRequest.status === 'approved' && "bg-green-100 dark:bg-green-900/50",
                            selectedRequest.status === 'rejected' && "bg-red-100 dark:bg-red-900/50"
                          )}>
                            <StatusIcon className={cn("w-8 h-8", statusConfig.textColor)} />
                          </div>
                          <h3 className={cn("text-lg font-bold", statusConfig.textColor)}>
                            {statusConfig.label}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            {statusConfig.description}
                          </p>
                        </CardContent>
                      </Card>
                    );
                  })()}
                </motion.div>

                {/* Order Info */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground">Order Number</p>
                    <p className="font-mono font-medium">{selectedRequest.order?.order_number}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Request Type</p>
                    <Badge className={cn(
                      selectedRequest.return_type === 'return' 
                        ? "bg-amber-100 text-amber-700" 
                        : "bg-blue-100 text-blue-700"
                    )}>
                      {selectedRequest.return_type === 'return' ? '↩ Return' : '🔄 Replacement'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Submitted</p>
                    <p className="text-sm font-medium">{formatDate(selectedRequest.created_at)}</p>
                  </div>
                  {selectedRequest.processed_at && (
                    <div>
                      <p className="text-xs text-muted-foreground">Processed</p>
                      <p className="text-sm font-medium">{formatDate(selectedRequest.processed_at)}</p>
                    </div>
                  )}
                </div>

                {/* Reason */}
                <div>
                  <h4 className="font-medium mb-2">Your Reason</h4>
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="font-medium capitalize">{selectedRequest.reason_category?.replace('_', ' ')}</p>
                    {selectedRequest.reason && (
                      <p className="text-sm text-muted-foreground mt-1">{selectedRequest.reason}</p>
                    )}
                  </div>
                </div>

                {/* Photos */}
                {selectedRequest.photo_urls && selectedRequest.photo_urls.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      Uploaded Photos
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedRequest.photo_urls.map((url, idx) => (
                        <a key={idx} href={url} target="_blank" rel="noopener noreferrer">
                          <img src={url} alt={`Photo ${idx + 1}`} className="w-full h-20 object-cover rounded-lg border hover:opacity-80 transition-opacity" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Refund Info */}
                {selectedRequest.return_type === 'return' && selectedRequest.refund_amount > 0 && (
                  <Card className="border-emerald-200 dark:border-emerald-800">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-emerald-600" />
                          <span className="font-medium">Refund Amount</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-emerald-600">₹{selectedRequest.refund_amount.toFixed(2)}</p>
                          <Badge variant="outline" className={cn(
                            selectedRequest.refund_status === 'processed' 
                              ? "bg-green-100 text-green-700" 
                              : "bg-amber-100 text-amber-700"
                          )}>
                            {selectedRequest.refund_status === 'processed' ? 'Completed' : 'Processing'}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Rejection Reason */}
                {selectedRequest.status === 'rejected' && selectedRequest.rejection_reason && (
                  <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2 text-red-600">
                        <AlertCircle className="w-4 h-4" />
                        Rejection Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-red-700 dark:text-red-400">
                        {REJECTION_REASONS[selectedRequest.rejection_reason] || selectedRequest.rejection_reason}
                      </p>
                      <p className="text-sm text-muted-foreground mt-2">
                        If you believe this was a mistake, please contact customer support.
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Timeline */}
                <div>
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" />
                    Timeline
                  </h4>
                  <div className="relative pl-6 space-y-4">
                    <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-muted" />
                    
                    <div className="relative flex gap-3">
                      <div className="absolute -left-4 w-4 h-4 rounded-full bg-blue-500 border-2 border-white dark:border-gray-900" />
                      <div>
                        <p className="font-medium text-sm">Request Submitted</p>
                        <p className="text-xs text-muted-foreground">{formatDate(selectedRequest.created_at)}</p>
                      </div>
                    </div>
                    
                    {selectedRequest.processed_at && (
                      <div className="relative flex gap-3">
                        <div className={cn(
                          "absolute -left-4 w-4 h-4 rounded-full border-2 border-white dark:border-gray-900",
                          selectedRequest.status === 'approved' ? "bg-green-500" : "bg-red-500"
                        )} />
                        <div>
                          <p className="font-medium text-sm">
                            {selectedRequest.status === 'approved' ? 'Approved' : 'Rejected'}
                            {selectedRequest.processed_by_name && ` by ${selectedRequest.processed_by_name}`}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatDate(selectedRequest.processed_at)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>Close</Button>
            {selectedRequest?.status === 'rejected' && (
              <Button className="gap-2">
                <Phone className="w-4 h-4" />
                Contact Support
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerReturnsPage;
