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
import { Label } from '@/components/ui/label';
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
  Eye,
  User,
  Phone,
  FileText,
  ShieldCheck,
  ShieldX,
  TrendingUp,
  CalendarDays,
  Activity,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// Staff verification reasons
const STAFF_VERIFICATION_REASONS = [
  { value: 'wrong_medicine', label: 'Wrong medicine was given by the pharmacy', icon: '💊' },
  { value: 'expired_damaged', label: 'Expired or damaged medicine was sold', icon: '⚠️' },
  { value: 'manufacturing_defect', label: 'Manufacturing defect (broken seal, leakage)', icon: '🔧' },
  { value: 'immediate_return', label: 'Immediately returned (same day or within a few hours)', icon: '⏱️' },
  { value: 'original_bill_intact', label: 'Original bill & intact packaging available', icon: '📋' },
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

const AdminReturnsDashboard: React.FC = () => {
  const { user } = useAuth();
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<ReturnRequest | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');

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
        // Silently handle - table might not exist yet
        setReturnRequests([]);
        return;
      }

      // Apply date filter client-side if needed
      let filteredData = data || [];
      if (dateFilter === 'today') {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        filteredData = filteredData.filter((r: any) => new Date(r.created_at) >= today);
      } else if (dateFilter === 'week') {
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        filteredData = filteredData.filter((r: any) => new Date(r.created_at) >= weekAgo);
      } else if (dateFilter === 'month') {
        const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        filteredData = filteredData.filter((r: any) => new Date(r.created_at) >= monthAgo);
      }

      // Map returns data to the expected format
      const mappedData = filteredData.map((r: any) => ({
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

    // Realtime subscription for live updates
    const channel = supabase
      .channel('admin-returns-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'returns' },
        (payload) => {
          console.log('Admin: Return update:', payload);
          fetchReturnRequests();
          
          if (payload.eventType === 'UPDATE') {
            const newStatus = (payload.new as any)?.status;
            if (newStatus === 'approved') {
              toast.success('Return request approved!', {
                description: 'A staff member has approved a return request.'
              });
            } else if (newStatus === 'rejected') {
              toast.info('Return request rejected', {
                description: 'A staff member has rejected a return request.'
              });
            } else if (newStatus === 'completed') {
              toast.success('Return completed!', {
                description: 'Return has been processed and stock updated.'
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dateFilter]);

  // Filter requests
  const filteredRequests = returnRequests.filter(req => {
    const matchesTab = 
      activeTab === 'all' || 
      (activeTab === 'pending' && req.status === 'pending') ||
      (activeTab === 'approved' && req.status === 'approved') ||
      (activeTab === 'rejected' && req.status === 'rejected') ||
      (activeTab === 'processed' && ['picked_up', 'refunded', 'replaced'].includes(req.status));

    const matchesSearch = 
      !searchQuery ||
      req.return_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.order?.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.order?.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.processed_by_name?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  // Calculate stats
  const getStats = () => {
    const total = returnRequests.length;
    const pending = returnRequests.filter(r => r.status === 'pending').length;
    const approved = returnRequests.filter(r => r.status === 'approved').length;
    const rejected = returnRequests.filter(r => r.status === 'rejected').length;
    const totalRefund = returnRequests
      .filter(r => r.status === 'approved' && r.return_type === 'return')
      .reduce((sum, r) => sum + (r.refund_amount || 0), 0);
    
    const approvalRate = total > 0 ? Math.round((approved / (approved + rejected || 1)) * 100) : 0;
    
    return { total, pending, approved, rejected, totalRefund, approvalRate };
  };

  const stats = getStats();

  // Get staff performance
  const getStaffPerformance = () => {
    const staffMap = new Map<string, { name: string; approved: number; rejected: number }>();
    
    returnRequests
      .filter(r => r.processed_by)
      .forEach(r => {
        const key = r.processed_by!;
        const existing = staffMap.get(key) || { name: r.processed_by_name || key, approved: 0, rejected: 0 };
        if (r.status === 'approved') existing.approved++;
        else if (r.status === 'rejected') existing.rejected++;
        staffMap.set(key, existing);
      });
    
    return Array.from(staffMap.entries()).map(([id, data]) => ({ id, ...data }));
  };

  const staffPerformance = getStaffPerformance();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateShort = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-purple-600 to-pink-600 bg-clip-text text-transparent flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-primary" />
            Returns Analytics Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Complete visibility into all return requests and staff actions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border overflow-hidden">
            {['today', 'week', 'month', 'all'].map((filter) => (
              <Button
                key={filter}
                variant={dateFilter === filter ? 'default' : 'ghost'}
                size="sm"
                className="rounded-none"
                onClick={() => setDateFilter(filter as any)}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Button>
            ))}
          </div>
          <Button onClick={fetchReturnRequests} variant="outline" size="sm" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </motion.div>

      {/* Stats Dashboard */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
      >
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/40 dark:to-blue-900/20 border-blue-200 dark:border-blue-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">Total Requests</p>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{stats.total}</p>
              </div>
              <Package className="w-8 h-8 text-blue-500/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/40 dark:to-amber-900/20 border-amber-200 dark:border-amber-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400">Pending</p>
                <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">{stats.pending}</p>
              </div>
              <Clock className="w-8 h-8 text-amber-500/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/40 dark:to-green-900/20 border-green-200 dark:border-green-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-green-600 dark:text-green-400">Approved</p>
                <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.approved}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950/40 dark:to-red-900/20 border-red-200 dark:border-red-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-red-600 dark:text-red-400">Rejected</p>
                <p className="text-2xl font-bold text-red-700 dark:text-red-300">{stats.rejected}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-500/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/40 dark:to-purple-900/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-purple-600 dark:text-purple-400">Approval Rate</p>
                <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{stats.approvalRate}%</p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-500/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/40 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Total Refund</p>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">₹{stats.totalRefund}</p>
              </div>
              <CreditCard className="w-8 h-8 text-emerald-500/50" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Staff Performance & Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Staff Performance */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5" />
                Staff Performance
              </CardTitle>
              <CardDescription>Actions by staff members</CardDescription>
            </CardHeader>
            <CardContent>
              {staffPerformance.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No staff actions yet
                </div>
              ) : (
                <div className="space-y-3">
                  {staffPerformance.map((staff) => (
                    <div key={staff.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{staff.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {staff.approved + staff.rejected} actions
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          <ArrowUpRight className="w-3 h-3 mr-1" />
                          {staff.approved}
                        </Badge>
                        <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                          <ArrowDownRight className="w-3 h-3 mr-1" />
                          {staff.rejected}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2"
        >
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Live Activity Feed
              </CardTitle>
              <CardDescription>Real-time updates on return requests</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px] pr-4">
                <div className="space-y-3">
                  {returnRequests
                    .filter(r => r.processed_at)
                    .sort((a, b) => new Date(b.processed_at!).getTime() - new Date(a.processed_at!).getTime())
                    .slice(0, 10)
                    .map((request) => (
                      <motion.div
                        key={request.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg"
                      >
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center",
                          request.status === 'approved' ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"
                        )}>
                          {request.status === 'approved' ? (
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {request.return_number} - {request.order?.customer_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {request.status === 'approved' ? 'Approved' : 'Rejected'} by{' '}
                            <span className="font-medium">{request.processed_by_name || request.processed_by}</span>
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateShort(request.processed_at!)}
                        </span>
                      </motion.div>
                    ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Search & Tabs */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by return #, order #, customer, or staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-muted/50">
            <TabsTrigger value="all" className="gap-2">
              <Package className="w-4 h-4" />
              All ({stats.total})
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="w-4 h-4" />
              Pending ({stats.pending})
            </TabsTrigger>
            <TabsTrigger value="approved" className="gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Approved ({stats.approved})
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-2">
              <XCircle className="w-4 h-4" />
              Rejected ({stats.rejected})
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
                  <Package className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">No return requests found</h3>
                  <p className="text-muted-foreground">
                    {searchQuery ? 'Try a different search term' : 'No requests in this category'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-4 font-medium text-sm">Return #</th>
                        <th className="text-left p-4 font-medium text-sm">Customer</th>
                        <th className="text-left p-4 font-medium text-sm">Type</th>
                        <th className="text-left p-4 font-medium text-sm">Status</th>
                        <th className="text-left p-4 font-medium text-sm">Staff Action</th>
                        <th className="text-left p-4 font-medium text-sm">Reason</th>
                        <th className="text-left p-4 font-medium text-sm">Date</th>
                        <th className="text-center p-4 font-medium text-sm">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredRequests.map((request) => (
                        <motion.tr 
                          key={request.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="p-4">
                            <p className="font-mono text-sm font-medium">{request.return_number}</p>
                            <p className="text-xs text-muted-foreground">{request.order?.order_number}</p>
                          </td>
                          <td className="p-4">
                            <p className="font-medium text-sm">{request.order?.customer_name}</p>
                            <p className="text-xs text-muted-foreground">{request.order?.customer_phone}</p>
                          </td>
                          <td className="p-4">
                            <Badge className={cn(
                              "text-xs",
                              request.return_type === 'return' 
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" 
                                : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            )}>
                              {request.return_type === 'return' ? '↩ Return' : '🔄 Replace'}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <Badge className={cn(
                              "text-xs",
                              request.status === 'pending' && "bg-amber-500",
                              request.status === 'approved' && "bg-green-500",
                              request.status === 'rejected' && "bg-red-500"
                            )}>
                              {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                            </Badge>
                          </td>
                          <td className="p-4">
                            {request.processed_by_name ? (
                              <div>
                                <p className="text-sm font-medium">{request.processed_by_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {request.processed_at ? formatDateShort(request.processed_at) : ''}
                                </p>
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="p-4 max-w-[200px]">
                            <p className="text-sm truncate">
                              {request.status === 'approved' && request.staff_verification_reason ? (
                                <span className="flex items-center gap-1">
                                  <span>
                                    {STAFF_VERIFICATION_REASONS.find(r => r.value === request.staff_verification_reason)?.icon}
                                  </span>
                                  <span className="truncate">
                                    {STAFF_VERIFICATION_REASONS.find(r => r.value === request.staff_verification_reason)?.label || request.staff_verification_reason}
                                  </span>
                                </span>
                              ) : request.status === 'rejected' && request.rejection_reason ? (
                                <span className="text-red-600">
                                  {REJECTION_REASONS.find(r => r.value === request.rejection_reason)?.label || request.rejection_reason}
                                </span>
                              ) : request.status === 'pending' ? (
                                <span className="text-muted-foreground italic">Awaiting review</span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </p>
                          </td>
                          <td className="p-4">
                            <p className="text-sm">{formatDateShort(request.created_at)}</p>
                          </td>
                          <td className="p-4 text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowDetailDialog(true);
                              }}
                              className="gap-1"
                            >
                              <Eye className="w-4 h-4" />
                              View
                            </Button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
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
              Complete audit trail for {selectedRequest?.return_number}
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6">
                {/* Status Badge */}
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

                {/* Customer Details */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Customer Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Name</p>
                        <p className="font-medium">{selectedRequest.order?.customer_name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p className="font-medium">{selectedRequest.order?.customer_phone}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Order Number</p>
                        <p className="font-mono font-medium">{selectedRequest.order?.order_number}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Order Amount</p>
                        <p className="font-medium">₹{selectedRequest.order?.total_amount?.toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Customer's Reason */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Customer's Reason</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="font-medium capitalize mb-2">{selectedRequest.reason_category?.replace('_', ' ')}</p>
                    {selectedRequest.additional_notes && (
                      <p className="text-sm text-muted-foreground italic">"{selectedRequest.additional_notes}"</p>
                    )}
                  </CardContent>
                </Card>

                {/* Photos */}
                {selectedRequest.photo_urls && selectedRequest.photo_urls.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Image className="w-4 h-4" />
                        Uploaded Photos ({selectedRequest.photo_urls.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-2">
                        {selectedRequest.photo_urls.map((url, idx) => (
                          <a key={idx} href={url} target="_blank" rel="noopener noreferrer">
                            <img src={url} alt={`Photo ${idx + 1}`} className="w-full h-20 object-cover rounded-lg border hover:opacity-80 transition-opacity" />
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Staff Action Details */}
                {selectedRequest.processed_by && (
                  <Card className={cn(
                    selectedRequest.status === 'approved' ? "border-green-200 dark:border-green-800" : "border-red-200 dark:border-red-800"
                  )}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        {selectedRequest.status === 'approved' ? (
                          <ShieldCheck className="w-4 h-4 text-green-600" />
                        ) : (
                          <ShieldX className="w-4 h-4 text-red-600" />
                        )}
                        Staff Action - {selectedRequest.status === 'approved' ? 'APPROVED' : 'REJECTED'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Staff Member</p>
                            <p className="font-medium">{selectedRequest.processed_by_name || selectedRequest.processed_by}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Processed At</p>
                            <p className="font-medium">{selectedRequest.processed_at ? formatDate(selectedRequest.processed_at) : 'N/A'}</p>
                          </div>
                        </div>

                        {selectedRequest.status === 'approved' && selectedRequest.staff_verification_reason && (
                          <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                            <p className="text-xs text-muted-foreground mb-1">Verification Reason</p>
                            <p className="font-medium flex items-center gap-2">
                              <span className="text-lg">
                                {STAFF_VERIFICATION_REASONS.find(r => r.value === selectedRequest.staff_verification_reason)?.icon}
                              </span>
                              {STAFF_VERIFICATION_REASONS.find(r => r.value === selectedRequest.staff_verification_reason)?.label || selectedRequest.staff_verification_reason}
                            </p>
                          </div>
                        )}

                        {selectedRequest.status === 'rejected' && selectedRequest.rejection_reason && (
                          <div className="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                            <p className="text-xs text-muted-foreground mb-1">Rejection Reason</p>
                            <p className="font-medium text-red-700 dark:text-red-400">
                              {REJECTION_REASONS.find(r => r.value === selectedRequest.rejection_reason)?.label || selectedRequest.rejection_reason}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Refund Info */}
                {selectedRequest.return_type === 'return' && selectedRequest.refund_amount > 0 && (
                  <Card className="border-emerald-200 dark:border-emerald-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-emerald-600" />
                        Refund Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-bold text-emerald-600">₹{selectedRequest.refund_amount?.toFixed(2)}</p>
                        <Badge className={cn(
                          selectedRequest.refund_status === 'processed' ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                        )}>
                          {selectedRequest.refund_status || 'Pending'}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Timeline */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CalendarDays className="w-4 h-4" />
                      Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="relative space-y-4">
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                          <FileText className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">Request Created</p>
                          <p className="text-xs text-muted-foreground">{formatDate(selectedRequest.created_at)}</p>
                        </div>
                      </div>
                      
                      {selectedRequest.processed_at && (
                        <div className="flex gap-3">
                          <div className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center",
                            selectedRequest.status === 'approved' ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"
                          )}>
                            {selectedRequest.status === 'approved' ? (
                              <CheckCircle2 className="w-4 h-4 text-green-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {selectedRequest.status === 'approved' ? 'Approved' : 'Rejected'} by {selectedRequest.processed_by_name}
                            </p>
                            <p className="text-xs text-muted-foreground">{formatDate(selectedRequest.processed_at)}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminReturnsDashboard;
