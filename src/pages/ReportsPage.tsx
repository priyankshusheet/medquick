import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Package, FileText, Calendar, Download } from 'lucide-react';
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, subDays } from 'date-fns';

const COLORS = ['hsl(168, 100%, 50%)', 'hsl(300, 100%, 50%)', 'hsl(207, 100%, 50%)', 'hsl(40, 100%, 50%)', 'hsl(150, 100%, 50%)'];

const ReportsPage = () => {
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  // Daily Sales Report
  const { data: salesData } = useQuery({
    queryKey: ['sales-report', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bills')
        .select('*')
        .gte('created_at', `${dateRange.start}T00:00:00`)
        .lte('created_at', `${dateRange.end}T23:59:59`)
        .eq('status', 'completed')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    }
  });

  // Stock Value Report
  const { data: stockData } = useQuery({
    queryKey: ['stock-value'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_batches')
        .select('*, medicine:medicines(name)')
        .gt('quantity', 0)
        .eq('is_active', true);

      if (error) throw error;
      
      return data?.map(batch => ({
        ...batch,
        stockValue: batch.quantity * batch.purchase_price,
        potentialValue: batch.quantity * batch.selling_price
      }));
    }
  });

  // Purchase Report
  const { data: purchaseData } = useQuery({
    queryKey: ['purchase-report', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchases')
        .select('*')
        .gte('purchase_date', dateRange.start)
        .lte('purchase_date', dateRange.end)
        .order('purchase_date', { ascending: false });

      if (error) throw error;
      return data;
    }
  });

  // Calculate summary stats
  const totalSales = salesData?.reduce((sum, bill) => sum + parseFloat(String(bill.total_amount)), 0) || 0;
  const totalGst = salesData?.reduce((sum, bill) => sum + parseFloat(String(bill.gst_amount)), 0) || 0;
  const totalBills = salesData?.length || 0;
  const avgBillValue = totalBills > 0 ? totalSales / totalBills : 0;

  const totalStockValue = stockData?.reduce((sum, item) => sum + item.stockValue, 0) || 0;
  const totalPotentialValue = stockData?.reduce((sum, item) => sum + item.potentialValue, 0) || 0;
  const potentialProfit = totalPotentialValue - totalStockValue;

  const totalPurchases = purchaseData?.reduce((sum, p) => sum + parseFloat(String(p.total_amount)), 0) || 0;

  // Group sales by date for chart
  const salesByDate = salesData?.reduce((acc: any, bill) => {
    const date = format(new Date(bill.created_at), 'MMM dd');
    acc[date] = (acc[date] || 0) + parseFloat(String(bill.total_amount));
    return acc;
  }, {});

  const salesChartData = Object.entries(salesByDate || {}).map(([date, amount]) => ({
    date,
    sales: amount
  })).reverse();

  // Payment method breakdown
  const paymentBreakdown = salesData?.reduce((acc: any, bill) => {
    acc[bill.payment_method] = (acc[bill.payment_method] || 0) + parseFloat(String(bill.total_amount));
    return acc;
  }, {});

  const paymentChartData = Object.entries(paymentBreakdown || {}).map(([method, amount]) => ({
    name: method.toUpperCase(),
    value: amount
  }));

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-foreground">Reports Dashboard</h1>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="w-40"
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="w-40"
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Total Sales</p>
                <p className="text-2xl font-bold text-primary">₹{totalSales.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">{totalBills} bills</p>
              </div>
              <DollarSign className="w-10 h-10 text-primary/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-success-main/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Stock Value</p>
                <p className="text-2xl font-bold text-success-main">₹{totalStockValue.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">At purchase price</p>
              </div>
              <Package className="w-10 h-10 text-success-main/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-info-main/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Potential Profit</p>
                <p className="text-2xl font-bold text-info-main">₹{potentialProfit.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">If all stock sold</p>
              </div>
              <TrendingUp className="w-10 h-10 text-info-main/50" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning-main/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">GST Collected</p>
                <p className="text-2xl font-bold text-warning-main">₹{totalGst.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">In selected period</p>
              </div>
              <FileText className="w-10 h-10 text-warning-main/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales" className="w-full">
        <TabsList>
          <TabsTrigger value="sales">Daily Sales</TabsTrigger>
          <TabsTrigger value="stock">Stock Value</TabsTrigger>
          <TabsTrigger value="profitloss">Profit & Loss</TabsTrigger>
          <TabsTrigger value="purchases">Purchases</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Sales Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(235, 25%, 25%)" />
                      <XAxis dataKey="date" stroke="hsl(240, 10%, 70%)" fontSize={12} />
                      <YAxis stroke="hsl(240, 10%, 70%)" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(235, 35%, 15%)', border: '1px solid hsl(235, 25%, 25%)' }}
                        labelStyle={{ color: 'white' }}
                      />
                      <Bar dataKey="sales" fill="hsl(168, 100%, 50%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payment Methods</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {paymentChartData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(235, 35%, 15%)', border: '1px solid hsl(235, 25%, 25%)' }}
                        formatter={(value: any) => [`₹${value.toFixed(2)}`, 'Amount']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Bills</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill No.</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salesData?.slice(0, 10).map((bill) => (
                    <TableRow key={bill.id}>
                      <TableCell className="font-medium">{bill.bill_number}</TableCell>
                      <TableCell>{format(new Date(bill.created_at), 'dd MMM yyyy HH:mm')}</TableCell>
                      <TableCell>{bill.patient_name || 'Walk-in'}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{bill.payment_method?.toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">₹{parseFloat(String(bill.total_amount)).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stock">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Stock Value by Medicine</CardTitle>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Stock Value</p>
                <p className="text-xl font-bold text-primary">₹{totalStockValue.toFixed(2)}</p>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Purchase Price</TableHead>
                    <TableHead className="text-right">Selling Price</TableHead>
                    <TableHead className="text-right">Stock Value</TableHead>
                    <TableHead className="text-right">Potential Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockData?.slice(0, 20).map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.medicine?.name}</TableCell>
                      <TableCell>{item.batch_number}</TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right">₹{parseFloat(item.purchase_price).toFixed(2)}</TableCell>
                      <TableCell className="text-right">₹{parseFloat(item.selling_price).toFixed(2)}</TableCell>
                      <TableCell className="text-right">₹{item.stockValue.toFixed(2)}</TableCell>
                      <TableCell className="text-right text-success-main">₹{item.potentialValue.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profitloss">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="border-success-main/30">
              <CardContent className="pt-6 text-center">
                <TrendingUp className="w-12 h-12 text-success-main mx-auto mb-2" />
                <p className="text-muted-foreground">Total Revenue</p>
                <p className="text-3xl font-bold text-success-main">₹{totalSales.toFixed(2)}</p>
              </CardContent>
            </Card>

            <Card className="border-error-main/30">
              <CardContent className="pt-6 text-center">
                <TrendingDown className="w-12 h-12 text-error-main mx-auto mb-2" />
                <p className="text-muted-foreground">Total Purchases</p>
                <p className="text-3xl font-bold text-error-main">₹{totalPurchases.toFixed(2)}</p>
              </CardContent>
            </Card>

            <Card className="border-primary/30">
              <CardContent className="pt-6 text-center">
                <DollarSign className="w-12 h-12 text-primary mx-auto mb-2" />
                <p className="text-muted-foreground">Net Profit/Loss</p>
                <p className={`text-3xl font-bold ${totalSales - totalPurchases >= 0 ? 'text-success-main' : 'text-error-main'}`}>
                  ₹{(totalSales - totalPurchases).toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Profit Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span>Gross Sales</span>
                  <span className="font-medium">₹{totalSales.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span>Less: Cost of Goods (Purchases)</span>
                  <span className="font-medium text-error-main">-₹{totalPurchases.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span>GST Collected</span>
                  <span className="font-medium">₹{totalGst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-2 text-lg">
                  <span className="font-bold">Net Profit/Loss</span>
                  <span className={`font-bold ${totalSales - totalPurchases >= 0 ? 'text-success-main' : 'text-error-main'}`}>
                    ₹{(totalSales - totalPurchases).toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="purchases">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Purchase Records</CardTitle>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Purchases</p>
                <p className="text-xl font-bold text-primary">₹{totalPurchases.toFixed(2)}</p>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice No.</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>GSTIN</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchaseData?.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{purchase.invoice_number}</TableCell>
                      <TableCell>{format(new Date(purchase.purchase_date), 'dd MMM yyyy')}</TableCell>
                      <TableCell>{purchase.supplier_name}</TableCell>
                      <TableCell>{purchase.supplier_gstin || '-'}</TableCell>
                      <TableCell className="text-right">₹{parseFloat(String(purchase.subtotal)).toFixed(2)}</TableCell>
                      <TableCell className="text-right">₹{parseFloat(String(purchase.gst_amount)).toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium">₹{parseFloat(String(purchase.total_amount)).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {!purchaseData?.length && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No purchase records found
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

export default ReportsPage;
