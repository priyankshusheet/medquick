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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/sonner';
import {
  Building2,
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Package,
  IndianRupee,
  Star,
  TrendingUp,
} from 'lucide-react';
// AppLayout is handled by routes

interface Vendor {
  id: string;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  gstin: string | null;
  pan_number: string | null;
  payment_terms: string;
  credit_limit: number;
  is_active: boolean;
  created_at: string;
}

interface VendorFormData {
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  gstin: string;
  pan_number: string;
  payment_terms: string;
  credit_limit: number;
}

// Separate VendorForm component to prevent re-renders
const VendorFormComponent = ({
  initialData,
  onSubmit,
  onCancel,
  isEdit = false,
}: {
  initialData: VendorFormData;
  onSubmit: (data: VendorFormData) => void;
  onCancel: () => void;
  isEdit?: boolean;
}) => {
  const [formData, setFormData] = useState<VendorFormData>(initialData);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('Vendor name is required');
      return;
    }
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Label htmlFor="name">Vendor Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter vendor name"
            required
            autoComplete="off"
          />
        </div>

        <div>
          <Label htmlFor="contact_person">Contact Person</Label>
          <Input
            id="contact_person"
            value={formData.contact_person}
            onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
            placeholder="Contact person name"
            autoComplete="off"
          />
        </div>

        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
            placeholder="+91 XXXXX XXXXX"
            autoComplete="off"
          />
        </div>

        <div className="col-span-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            placeholder="vendor@example.com"
            autoComplete="off"
          />
        </div>

        <div className="col-span-2">
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            value={formData.address}
            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Full address"
            rows={2}
          />
        </div>

        <div>
          <Label htmlFor="gstin">GSTIN</Label>
          <Input
            id="gstin"
            value={formData.gstin}
            onChange={(e) => setFormData(prev => ({ ...prev, gstin: e.target.value }))}
            placeholder="22AAAAA0000A1Z5"
            autoComplete="off"
          />
        </div>

        <div>
          <Label htmlFor="pan_number">PAN Number</Label>
          <Input
            id="pan_number"
            value={formData.pan_number}
            onChange={(e) => setFormData(prev => ({ ...prev, pan_number: e.target.value }))}
            placeholder="AAAAA1234A"
            autoComplete="off"
          />
        </div>

        <div>
          <Label htmlFor="payment_terms">Payment Terms</Label>
          <Input
            id="payment_terms"
            value={formData.payment_terms}
            onChange={(e) => setFormData(prev => ({ ...prev, payment_terms: e.target.value }))}
            placeholder="Net 30"
            autoComplete="off"
          />
        </div>

        <div>
          <Label htmlFor="credit_limit">Credit Limit (₹)</Label>
          <Input
            id="credit_limit"
            type="number"
            value={formData.credit_limit}
            onChange={(e) => setFormData(prev => ({ ...prev, credit_limit: parseFloat(e.target.value) || 0 }))}
            min="0"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-blue-600 to-purple-600">
          {isEdit ? 'Update Vendor' : 'Add Vendor'}
        </Button>
      </div>
    </form>
  );
};

const VendorsPage = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  
  const emptyFormData: VendorFormData = {
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    gstin: '',
    pan_number: '',
    payment_terms: 'Net 30',
    credit_limit: 100000,
  };

  // Fetch vendors
  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors' as any)
        .select('*')
        .order('name');

      if (error) throw error;
      return data as unknown as Vendor[];
    },
  });

  // Fetch vendor stats (total orders and amount)
  const { data: vendorStats = {} } = useQuery({
    queryKey: ['vendor-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_orders' as any)
        .select('vendor_id, total_amount, status');

      if (error) throw error;

      const stats: Record<string, { totalOrders: number; totalAmount: number }> = {};
      (data || []).forEach((order: any) => {
        if (!stats[order.vendor_id]) {
          stats[order.vendor_id] = { totalOrders: 0, totalAmount: 0 };
        }
        stats[order.vendor_id].totalOrders++;
        if (order.status === 'received') {
          stats[order.vendor_id].totalAmount += order.total_amount || 0;
        }
      });

      return stats;
    },
  });

  // Add vendor mutation
  const addVendor = useMutation({
    mutationFn: async (data: VendorFormData) => {
      const { error } = await supabase
        .from('vendors' as any)
        .insert([{
          name: data.name,
          contact_person: data.contact_person || null,
          email: data.email || null,
          phone: data.phone || null,
          address: data.address || null,
          gstin: data.gstin || null,
          pan_number: data.pan_number || null,
          payment_terms: data.payment_terms,
          credit_limit: data.credit_limit,
          is_active: true,
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast.success('Vendor added successfully');
      setIsAddDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add vendor');
    },
  });

  // Update vendor mutation
  const updateVendor = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: VendorFormData }) => {
      const { error } = await supabase
        .from('vendors' as any)
        .update({
          name: data.name,
          contact_person: data.contact_person || null,
          email: data.email || null,
          phone: data.phone || null,
          address: data.address || null,
          gstin: data.gstin || null,
          pan_number: data.pan_number || null,
          payment_terms: data.payment_terms,
          credit_limit: data.credit_limit,
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast.success('Vendor updated successfully');
      setIsEditDialogOpen(false);
      setSelectedVendor(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update vendor');
    },
  });

  // Toggle vendor status mutation
  const toggleVendorStatus = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from('vendors' as any)
        .update({ is_active: isActive })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast.success('Vendor status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update vendor status');
    },
  });

  // Delete vendor mutation
  const deleteVendor = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vendors' as any)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast.success('Vendor deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete vendor');
    },
  });

  const openEditDialog = (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setIsEditDialogOpen(true);
  };

  const handleAddVendor = (data: VendorFormData) => {
    addVendor.mutate(data);
  };

  const handleUpdateVendor = (data: VendorFormData) => {
    if (selectedVendor) {
      updateVendor.mutate({ id: selectedVendor.id, data });
    }
  };

  const filteredVendors = vendors.filter((vendor) =>
    vendor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.contact_person?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.phone?.includes(searchQuery) ||
    vendor.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Stats cards
  const totalVendors = vendors.length;
  const activeVendors = vendors.filter((v) => v.is_active).length;
  const totalCreditLimit = vendors.reduce((sum, v) => sum + v.credit_limit, 0);

  const getEditFormData = (): VendorFormData => {
    if (!selectedVendor) return emptyFormData;
    return {
      name: selectedVendor.name,
      contact_person: selectedVendor.contact_person || '',
      email: selectedVendor.email || '',
      phone: selectedVendor.phone || '',
      address: selectedVendor.address || '',
      gstin: selectedVendor.gstin || '',
      pan_number: selectedVendor.pan_number || '',
      payment_terms: selectedVendor.payment_terms,
      credit_limit: selectedVendor.credit_limit,
    };
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Vendor Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your medicine suppliers and vendors
            </p>
          </div>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
                <Plus className="w-4 h-4 mr-2" />
                Add Vendor
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Vendor</DialogTitle>
                <DialogDescription>
                  Enter the details of the new vendor/supplier
                </DialogDescription>
              </DialogHeader>
              {isAddDialogOpen && (
                <VendorFormComponent
                  initialData={emptyFormData}
                  onSubmit={handleAddVendor}
                  onCancel={() => setIsAddDialogOpen(false)}
                  isEdit={false}
                />
              )}
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100">Total Vendors</p>
                    <p className="text-3xl font-bold">{totalVendors}</p>
                  </div>
                  <Building2 className="w-12 h-12 text-blue-200" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100">Active Vendors</p>
                    <p className="text-3xl font-bold">{activeVendors}</p>
                  </div>
                  <Star className="w-12 h-12 text-green-200" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100">Total Credit Limit</p>
                    <p className="text-3xl font-bold">₹{(totalCreditLimit / 100000).toFixed(1)}L</p>
                  </div>
                  <IndianRupee className="w-12 h-12 text-purple-200" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search vendors by name, contact, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Vendors Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Vendors</CardTitle>
            <CardDescription>
              {filteredVendors.length} vendor(s) found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">Loading vendors...</div>
            ) : filteredVendors.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No vendors found. Add your first vendor to get started.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>License</TableHead>
                      <TableHead>Payment Terms</TableHead>
                      <TableHead>Credit Limit</TableHead>
                      <TableHead>Orders</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVendors.map((vendor) => {
                      const stats = vendorStats[vendor.id] || { totalOrders: 0, totalAmount: 0 };
                      return (
                        <TableRow key={vendor.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                                <Building2 className="w-5 h-5 text-white" />
                              </div>
                              <div>
                                <p className="font-medium">{vendor.name}</p>
                                {vendor.contact_person && (
                                  <p className="text-sm text-muted-foreground">
                                    {vendor.contact_person}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {vendor.phone && (
                                <div className="flex items-center gap-1 text-sm">
                                  <Phone className="w-3 h-3" />
                                  {vendor.phone}
                                </div>
                              )}
                              {vendor.email && (
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                  <Mail className="w-3 h-3" />
                                  {vendor.email}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-sm">
                              {vendor.gstin && (
                                <p>GST: {vendor.gstin}</p>
                              )}
                              {vendor.pan_number && (
                                <p className="text-muted-foreground">
                                  PAN: {vendor.pan_number}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{vendor.payment_terms}</TableCell>
                          <TableCell>₹{vendor.credit_limit.toLocaleString()}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4 text-muted-foreground" />
                              <span>{stats.totalOrders}</span>
                              {stats.totalAmount > 0 && (
                                <span className="text-sm text-muted-foreground">
                                  (₹{(stats.totalAmount / 1000).toFixed(1)}K)
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={vendor.is_active ? 'default' : 'secondary'}
                              className={vendor.is_active ? 'bg-green-500' : ''}
                            >
                              {vendor.is_active ? 'Active' : 'Inactive'}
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
                                <DropdownMenuItem onClick={() => openEditDialog(vendor)}>
                                  <Edit className="w-4 h-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    toggleVendorStatus.mutate({
                                      id: vendor.id,
                                      isActive: !vendor.is_active,
                                    })
                                  }
                                >
                                  <TrendingUp className="w-4 h-4 mr-2" />
                                  {vendor.is_active ? 'Deactivate' : 'Activate'}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to delete this vendor?')) {
                                      deleteVendor.mutate(vendor.id);
                                    }
                                  }}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedVendor(null);
        }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Vendor</DialogTitle>
              <DialogDescription>
                Update vendor details
              </DialogDescription>
            </DialogHeader>
            {isEditDialogOpen && selectedVendor && (
              <VendorFormComponent
                initialData={getEditFormData()}
                onSubmit={handleUpdateVendor}
                onCancel={() => {
                  setIsEditDialogOpen(false);
                  setSelectedVendor(null);
                }}
                isEdit={true}
              />
            )}
          </DialogContent>
        </Dialog>
    </div>
  );
};

export default VendorsPage;
