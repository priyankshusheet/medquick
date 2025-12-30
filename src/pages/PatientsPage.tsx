import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Users, 
  Search, 
  Plus, 
  Edit, 
  Phone, 
  MapPin, 
  Calendar,
  CreditCard,
  Heart,
  User,
  FileText
} from 'lucide-react';
import { format } from 'date-fns';

interface Patient {
  id?: string;
  name: string;
  mobile: string;
  alternate_mobile?: string;
  gender?: string;
  age?: number;
  date_of_birth?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  abha_address?: string;
  abha_number?: string;
  blood_group?: string;
  allergies?: string;
  medical_history?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  created_at?: string;
}

const PatientsPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showPatientDialog, setShowPatientDialog] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [patientForm, setPatientForm] = useState<Patient>({
    name: '',
    mobile: '',
    gender: '',
    age: undefined,
    address: '',
    city: '',
    state: '',
    pincode: '',
    abha_address: '',
    abha_number: '',
    blood_group: '',
    allergies: '',
    email: ''
  });

  // Fetch patients
  const { data: patients, isLoading } = useQuery({
    queryKey: ['patients', searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('patients' as any)
        .select('*')
        .order('created_at', { ascending: false });

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,mobile.ilike.%${searchTerm}%,abha_number.ilike.%${searchTerm}%`);
      }

      const { data, error } = await query.limit(100);
      if (error) throw error;
      return (data || []) as unknown as Patient[];
    }
  });

  // Create/Update patient mutation
  const savePatientMutation = useMutation({
    mutationFn: async () => {
      if (!patientForm.name || !patientForm.mobile) {
        throw new Error('Name and mobile number are required');
      }

      if (editingPatient?.id) {
        const { error } = await supabase
          .from('patients' as any)
          .update(patientForm)
          .eq('id', editingPatient.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('patients' as any)
          .insert(patientForm);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editingPatient ? 'Patient updated' : 'Patient created');
      setShowPatientDialog(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
    onError: (error: any) => {
      toast.error(error.message);
    }
  });

  const resetForm = () => {
    setPatientForm({
      name: '',
      mobile: '',
      gender: '',
      age: undefined,
      address: '',
      city: '',
      state: '',
      pincode: '',
      abha_address: '',
      abha_number: '',
      blood_group: '',
      allergies: '',
      email: ''
    });
    setEditingPatient(null);
  };

  const openEditDialog = (patient: Patient) => {
    setEditingPatient(patient);
    setPatientForm(patient);
    setShowPatientDialog(true);
  };

  const openNewDialog = () => {
    resetForm();
    setShowPatientDialog(true);
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6" />
            Patients
          </h1>
          <p className="text-muted-foreground">Manage patient records and ABHA details</p>
        </div>
        <Dialog open={showPatientDialog} onOpenChange={setShowPatientDialog}>
          <DialogTrigger asChild>
            <Button onClick={openNewDialog} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Patient
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                {editingPatient ? 'Edit Patient' : 'New Patient Registration'}
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Basic Info */}
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input
                  placeholder="Full Name"
                  value={patientForm.name}
                  onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Mobile Number *</Label>
                <Input
                  placeholder="10-digit mobile"
                  value={patientForm.mobile}
                  onChange={(e) => setPatientForm({ ...patientForm, mobile: e.target.value })}
                  maxLength={10}
                />
              </div>
              <div className="space-y-2">
                <Label>Alternate Mobile</Label>
                <Input
                  placeholder="Alternate number"
                  value={patientForm.alternate_mobile || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, alternate_mobile: e.target.value })}
                  maxLength={10}
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  placeholder="Email address"
                  value={patientForm.email || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select
                  value={patientForm.gender || ''}
                  onValueChange={(v) => setPatientForm({ ...patientForm, gender: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Age</Label>
                <Input
                  type="number"
                  placeholder="Age in years"
                  value={patientForm.age || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, age: parseInt(e.target.value) || undefined })}
                />
              </div>
              <div className="space-y-2">
                <Label>Blood Group</Label>
                <Select
                  value={patientForm.blood_group || ''}
                  onValueChange={(v) => setPatientForm({ ...patientForm, blood_group: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Blood Group" />
                  </SelectTrigger>
                  <SelectContent>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                      <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Address */}
              <div className="space-y-2 md:col-span-2">
                <Label>Address</Label>
                <Textarea
                  placeholder="Full address"
                  value={patientForm.address || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, address: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label>City</Label>
                <Input
                  placeholder="City"
                  value={patientForm.city || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, city: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>State</Label>
                <Input
                  placeholder="State"
                  value={patientForm.state || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, state: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Pincode</Label>
                <Input
                  placeholder="6-digit pincode"
                  value={patientForm.pincode || ''}
                  onChange={(e) => setPatientForm({ ...patientForm, pincode: e.target.value })}
                  maxLength={6}
                />
              </div>

              {/* ABHA Details */}
              <div className="md:col-span-2 border-t pt-4 mt-2">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-primary" />
                  ABHA Details (Ayushman Bharat Health Account)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>ABHA Number</Label>
                    <Input
                      placeholder="XX-XXXX-XXXX-XXXX"
                      value={patientForm.abha_number || ''}
                      onChange={(e) => {
                        let value = e.target.value.replace(/[^0-9-]/g, '');
                        if (value.length === 2 && !value.includes('-')) value += '-';
                        else if (value.length === 7 && value.split('-').length === 2) value += '-';
                        else if (value.length === 12 && value.split('-').length === 3) value += '-';
                        setPatientForm({ ...patientForm, abha_number: value });
                      }}
                      maxLength={17}
                    />
                    <p className="text-xs text-muted-foreground">14-digit ABHA number</p>
                  </div>
                  <div className="space-y-2">
                    <Label>ABHA Address</Label>
                    <Input
                      placeholder="username@abdm"
                      value={patientForm.abha_address || ''}
                      onChange={(e) => setPatientForm({ ...patientForm, abha_address: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">Your ABHA address</p>
                  </div>
                </div>
              </div>

              {/* Medical Info */}
              <div className="md:col-span-2 border-t pt-4 mt-2">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Medical Information
                </h4>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Allergies</Label>
                    <Textarea
                      placeholder="List any known allergies..."
                      value={patientForm.allergies || ''}
                      onChange={(e) => setPatientForm({ ...patientForm, allergies: e.target.value })}
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setShowPatientDialog(false)}>Cancel</Button>
              <Button 
                onClick={() => savePatientMutation.mutate()}
                disabled={savePatientMutation.isPending}
              >
                {savePatientMutation.isPending ? 'Saving...' : (editingPatient ? 'Update' : 'Create')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="py-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, mobile, or ABHA number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Patients Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Patient Records ({patients?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Gender / Age</TableHead>
                <TableHead>ABHA</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : patients?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No patients found
                  </TableCell>
                </TableRow>
              ) : (
                patients?.map((patient: Patient) => (
                  <TableRow key={patient.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">{patient.name}</div>
                          {patient.blood_group && (
                            <Badge variant="outline" className="text-xs">{patient.blood_group}</Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Phone className="w-3 h-3" />
                        {patient.mobile}
                      </div>
                      {patient.email && (
                        <div className="text-xs text-muted-foreground">{patient.email}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      {patient.gender && (
                        <Badge variant="secondary" className="mr-1">
                          {patient.gender === 'male' ? 'M' : patient.gender === 'female' ? 'F' : 'O'}
                        </Badge>
                      )}
                      {patient.age && <span>{patient.age} yrs</span>}
                    </TableCell>
                    <TableCell>
                      {patient.abha_number ? (
                        <div>
                          <div className="flex items-center gap-1 text-sm">
                            <CreditCard className="w-3 h-3 text-primary" />
                            {patient.abha_number}
                          </div>
                          {patient.abha_address && (
                            <div className="text-xs text-muted-foreground">{patient.abha_address}</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Not linked</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {patient.address ? (
                        <div className="text-sm max-w-[200px] truncate">
                          {patient.address}
                          {patient.city && `, ${patient.city}`}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {patient.created_at && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(patient.created_at), 'dd MMM yyyy')}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditDialog(patient)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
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

export default PatientsPage;
