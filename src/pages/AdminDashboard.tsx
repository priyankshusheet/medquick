import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Package, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  TrendingDown,
  FileText,
  DollarSign,
  Hospital,
  BarChart3,
  Scan,
  ShoppingCart,
  Bell,
  Calendar
} from 'lucide-react';
import { format, addDays, isBefore } from 'date-fns';
import GlowingText from '@/components/ui/GlowingText';
import ParticlesBackground from '@/components/ui/ParticlesBackground';
import AnimatedButton from '@/components/ui/AnimatedButton';

const AdminDashboard = () => {
  // Fetch expiring medicines (within 30 days)
  const { data: expiringMedicines } = useQuery({
    queryKey: ['expiring-medicines'],
    queryFn: async () => {
      const thirtyDaysFromNow = format(addDays(new Date(), 30), 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('inventory_batches')
        .select(`
          *,
          medicine:medicines (name, category)
        `)
        .lte('expiry_date', thirtyDaysFromNow)
        .gt('quantity', 0)
        .order('expiry_date', { ascending: true })
        .limit(10);

      if (error) throw error;
      return data;
    }
  });

  // Fetch low stock items (quantity < 10)
  const { data: lowStockItems } = useQuery({
    queryKey: ['low-stock-items'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_batches')
        .select(`
          *,
          medicine:medicines (name, category)
        `)
        .lt('quantity', 10)
        .gt('quantity', 0)
        .order('quantity', { ascending: true })
        .limit(10);

      if (error) throw error;
      return data;
    }
  });

  // Fetch today's billing stats
  const { data: todayStats } = useQuery({
    queryKey: ['today-billing-stats'],
    queryFn: async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('bills')
        .select('total_amount, status')
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);

      if (error) throw error;
      
      const totalSales = data?.reduce((sum, bill) => sum + (bill.total_amount || 0), 0) || 0;
      const completedBills = data?.filter(b => b.status === 'completed').length || 0;
      const pendingBills = data?.filter(b => b.status === 'pending').length || 0;
      
      return { totalSales, completedBills, pendingBills, totalBills: data?.length || 0 };
    }
  });

  // Fetch pending HMIS prescriptions
  const { data: pendingHMIS } = useQuery({
    queryKey: ['pending-hmis'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hmis_prescriptions')
        .select('id')
        .eq('status', 'synced');

      if (error) throw error;
      return data?.length || 0;
    }
  });

  // Fetch total inventory value
  const { data: inventoryStats } = useQuery({
    queryKey: ['inventory-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_batches')
        .select('quantity, selling_price, purchase_price')
        .gt('quantity', 0);

      if (error) throw error;
      
      const totalValue = data?.reduce((sum, batch) => sum + (batch.quantity * batch.selling_price), 0) || 0;
      const totalCost = data?.reduce((sum, batch) => sum + (batch.quantity * batch.purchase_price), 0) || 0;
      const totalItems = data?.reduce((sum, batch) => sum + batch.quantity, 0) || 0;
      
      return { totalValue, totalCost, totalItems, potentialProfit: totalValue - totalCost };
    }
  });

  const cardVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring' as const, stiffness: 100 }
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  return (
    <div className="relative min-h-screen bg-background-default py-6">
      <ParticlesBackground variant="default" />
      
      <motion.div 
        className="container mx-auto px-4 space-y-6 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.div variants={cardVariants}>
          <Card className="border-secondary/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-secondary-dark to-primary-dark opacity-90" />
            <CardContent className="pt-6 pb-6 relative z-10">
              <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex items-center gap-6">
                  {/* Big Logo */}
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                    className="w-32 h-32 md:w-36 md:h-36 rounded-2xl overflow-hidden shadow-2xl bg-white p-2 border-2 border-white/30"
                  >
                    <img 
                      src="/logo.png" 
                      alt="HealTether" 
                      className="w-full h-full object-contain" 
                    />
                  </motion.div>
                  <div>
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                      <GlowingText>HealTether</GlowingText>
                    </h1>
                    <p className="text-white/80 text-lg">Admin Dashboard</p>
                    <p className="text-text-secondary text-sm">B2B Pharmacy Management System</p>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Badge className="bg-white/20 text-white text-sm px-3 py-1">
                    <Calendar className="w-4 h-4 mr-2" />
                    {format(new Date(), 'dd MMM yyyy')}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Alerts Section */}
        {((expiringMedicines && expiringMedicines.length > 0) || (lowStockItems && lowStockItems.length > 0)) && (
          <motion.div variants={cardVariants}>
            <Card className="border-warning-main/30 bg-warning-main/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-warning-main">
                  <Bell className="w-5 h-5" />
                  Alerts & Notifications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {expiringMedicines && expiringMedicines.length > 0 && (
                    <div className="p-4 bg-error-main/10 rounded-lg border border-error-main/30">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-5 h-5 text-error-main" />
                        <span className="font-semibold text-error-main">Expiring Soon</span>
                        <Badge variant="destructive">{expiringMedicines.length}</Badge>
                      </div>
                      <ul className="space-y-1 text-sm">
                        {expiringMedicines.slice(0, 3).map((item: any) => (
                          <li key={item.id} className="flex justify-between">
                            <span>{item.medicine?.name || 'Unknown'}</span>
                            <span className="text-error-main">{format(new Date(item.expiry_date), 'dd MMM')}</span>
                          </li>
                        ))}
                        {expiringMedicines.length > 3 && (
                          <li className="text-text-secondary">+{expiringMedicines.length - 3} more</li>
                        )}
                      </ul>
                    </div>
                  )}
                  
                  {lowStockItems && lowStockItems.length > 0 && (
                    <div className="p-4 bg-warning-main/10 rounded-lg border border-warning-main/30">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="w-5 h-5 text-warning-main" />
                        <span className="font-semibold text-warning-main">Low Stock</span>
                        <Badge className="bg-warning-main">{lowStockItems.length}</Badge>
                      </div>
                      <ul className="space-y-1 text-sm">
                        {lowStockItems.slice(0, 3).map((item: any) => (
                          <li key={item.id} className="flex justify-between">
                            <span>{item.medicine?.name || 'Unknown'}</span>
                            <span className="text-warning-main">{item.quantity} left</span>
                          </li>
                        ))}
                        {lowStockItems.length > 3 && (
                          <li className="text-text-secondary">+{lowStockItems.length - 3} more</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Stats Grid */}
        <motion.div variants={cardVariants} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-primary/20 bg-background-paper/80">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success-main/10">
                  <DollarSign className="w-6 h-6 text-success-main" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary">₹{(todayStats?.totalSales || 0).toLocaleString()}</p>
                  <p className="text-xs text-text-secondary">Today's Sales</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-background-paper/80">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-info-main/10">
                  <FileText className="w-6 h-6 text-info-main" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary">{todayStats?.totalBills || 0}</p>
                  <p className="text-xs text-text-secondary">Today's Bills</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-background-paper/80">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-secondary/10">
                  <Hospital className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary">{pendingHMIS || 0}</p>
                  <p className="text-xs text-text-secondary">Pending HMIS</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-background-paper/80">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-text-primary">{(inventoryStats?.totalItems || 0).toLocaleString()}</p>
                  <p className="text-xs text-text-secondary">Total Stock</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Inventory Value Card */}
        <motion.div variants={cardVariants}>
          <Card className="border-primary/20 bg-background-paper/80">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-success-main" />
                Inventory Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-4 bg-background-accent rounded-lg">
                  <p className="text-xl font-bold text-primary">₹{(inventoryStats?.totalValue || 0).toLocaleString()}</p>
                  <p className="text-xs text-text-secondary">Stock Value (Selling)</p>
                </div>
                <div className="p-4 bg-background-accent rounded-lg">
                  <p className="text-xl font-bold text-info-main">₹{(inventoryStats?.totalCost || 0).toLocaleString()}</p>
                  <p className="text-xs text-text-secondary">Stock Value (Cost)</p>
                </div>
                <div className="p-4 bg-background-accent rounded-lg">
                  <p className="text-xl font-bold text-success-main">₹{(inventoryStats?.potentialProfit || 0).toLocaleString()}</p>
                  <p className="text-xs text-text-secondary">Potential Profit</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Actions Grid */}
        <motion.div variants={cardVariants}>
          <h2 className="text-xl font-semibold mb-4 text-text-primary">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <Link to="/billing">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <ShoppingCart className="w-8 h-8 mx-auto text-primary mb-2" />
                  <p className="font-medium text-text-primary">Billing</p>
                  <p className="text-xs text-text-secondary">Create bills</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/inventory">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <Package className="w-8 h-8 mx-auto text-info-main mb-2" />
                  <p className="font-medium text-text-primary">Inventory</p>
                  <p className="text-xs text-text-secondary">Manage stock</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/hmis">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <Hospital className="w-8 h-8 mx-auto text-secondary mb-2" />
                  <p className="font-medium text-text-primary">HMIS</p>
                  <p className="text-xs text-text-secondary">Hospital sync</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/ocr-prescription">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <Scan className="w-8 h-8 mx-auto text-warning-main mb-2" />
                  <p className="font-medium text-text-primary">OCR Scan</p>
                  <p className="text-xs text-text-secondary">Scan prescriptions</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/reports">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <BarChart3 className="w-8 h-8 mx-auto text-success-main mb-2" />
                  <p className="font-medium text-text-primary">Reports</p>
                  <p className="text-xs text-text-secondary">View analytics</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/admin/orders">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <FileText className="w-8 h-8 mx-auto text-error-main mb-2" />
                  <p className="font-medium text-text-primary">Orders</p>
                  <p className="text-xs text-text-secondary">Manage orders</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </motion.div>

        {/* Additional Features */}
        <motion.div variants={cardVariants}>
          <h2 className="text-xl font-semibold mb-4 text-text-primary">Management</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <Link to="/patients">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <Hospital className="w-8 h-8 mx-auto text-primary mb-2" />
                  <p className="font-medium text-text-primary">Patients</p>
                  <p className="text-xs text-text-secondary">ABHA Records</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/vendors">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <Package className="w-8 h-8 mx-auto text-secondary mb-2" />
                  <p className="font-medium text-text-primary">Vendors</p>
                  <p className="text-xs text-text-secondary">Supplier directory</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/purchase-orders">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <ShoppingCart className="w-8 h-8 mx-auto text-info-main mb-2" />
                  <p className="font-medium text-text-primary">Purchase</p>
                  <p className="text-xs text-text-secondary">Order from vendors</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/admin/returns">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <TrendingDown className="w-8 h-8 mx-auto text-warning-main mb-2" />
                  <p className="font-medium text-text-primary">Returns</p>
                  <p className="text-xs text-text-secondary">Return & Replace</p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/staff-login">
              <Card className="border-primary/20 bg-background-paper/80 hover:bg-background-accent transition-colors cursor-pointer h-full">
                <CardContent className="pt-6 text-center">
                  <Bell className="w-8 h-8 mx-auto text-success-main mb-2" />
                  <p className="font-medium text-text-primary">Staff Portal</p>
                  <p className="text-xs text-text-secondary">Staff login</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
