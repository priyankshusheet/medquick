import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/components/ui/sonner';
import { 
  User, 
  Phone, 
  MapPin, 
  Search, 
  Plus, 
  CreditCard,
  Calendar,
  Heart
} from 'lucide-react';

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
}

interface PatientDetailsFormProps {
  onPatientSelect: (patient: Patient | null) => void;
  initialPhone?: string;
  initialName?: string;
}

const PatientDetailsForm: React.FC<PatientDetailsFormProps> = ({ 
  onPatientSelect, 
  initialPhone = '', 
  initialName = '' 
}) => {
  const [searchPhone, setSearchPhone] = useState(initialPhone);
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientForm, setPatientForm] = useState<Patient>({
    name: initialName,
    mobile: initialPhone,
    gender: '',
    age: undefined,
    address: '',
    city: '',
    state: '',
    pincode: '',
    abha_address: '',
    abha_number: ''
  });

  // Search patients by phone
  const { data: searchResults, refetch: searchPatients } = useQuery({
    queryKey: ['patient-search', searchPhone],
    queryFn: async () => {
      if (!searchPhone || searchPhone.length < 4) return [];
      
      const { data, error } = await supabase
        .from('patients' as any)
        .select('*')
        .or(`mobile.ilike.%${searchPhone}%,name.ilike.%${searchPhone}%`)
        .limit(5);

      if (error) throw error;
      return (data || []) as unknown as Patient[];
    },
    enabled: false
  });

  const handleSearch = () => {
    if (searchPhone.length >= 4) {
      searchPatients();
    }
  };

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient);
    onPatientSelect(patient);
    setSearchPhone('');
  };

  const handleCreatePatient = async () => {
    try {
      if (!patientForm.name || !patientForm.mobile) {
        toast.error('Name and mobile number are required');
        return;
      }

      // Validate ABHA number format (14 digits)
      if (patientForm.abha_number && !/^\d{2}-\d{4}-\d{4}-\d{4}$/.test(patientForm.abha_number)) {
        toast.error('ABHA number should be in format: XX-XXXX-XXXX-XXXX');
        return;
      }

      const { data, error } = await supabase
        .from('patients' as any)
        .insert(patientForm)
        .select()
        .single();

      if (error) throw error;

      const patient = data as unknown as Patient;
      toast.success('Patient created successfully');
      setSelectedPatient(patient);
      onPatientSelect(patient);
      setShowNewPatient(false);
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
        abha_number: ''
      });
    } catch (error: any) {
      toast.error(error.message || 'Failed to create patient');
    }
  };

  const clearPatient = () => {
    setSelectedPatient(null);
    onPatientSelect(null);
  };

  // Update form when initial values change
  useEffect(() => {
    if (initialPhone) setSearchPhone(initialPhone);
    if (initialName || initialPhone) {
      setPatientForm(prev => ({
        ...prev,
        name: initialName,
        mobile: initialPhone
      }));
    }
  }, [initialPhone, initialName]);

  return (
    <div className="space-y-3">
      {/* Selected Patient Display */}
      {selectedPatient ? (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="py-3">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  <span className="font-semibold">{selectedPatient.name}</span>
                  {selectedPatient.gender && (
                    <span className="text-xs bg-muted px-2 py-0.5 rounded">
                      {selectedPatient.gender === 'male' ? 'M' : selectedPatient.gender === 'female' ? 'F' : 'O'}
                    </span>
                  )}
                  {selectedPatient.age && (
                    <span className="text-xs text-muted-foreground">{selectedPatient.age} yrs</span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {selectedPatient.mobile}
                  </span>
                  {selectedPatient.abha_number && (
                    <span className="flex items-center gap-1">
                      <CreditCard className="w-3 h-3" />
                      ABHA: {selectedPatient.abha_number}
                    </span>
                  )}
                </div>
                {selectedPatient.address && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    {selectedPatient.address}, {selectedPatient.city}
                  </div>
                )}
              </div>
              <Button size="sm" variant="ghost" onClick={clearPatient}>
                Change
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Search */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by phone or name..."
                value={searchPhone}
                onChange={(e) => setSearchPhone(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
            <Button variant="outline" onClick={handleSearch}>Search</Button>
            <Dialog open={showNewPatient} onOpenChange={setShowNewPatient}>
              <DialogTrigger asChild>
                <Button variant="default" className="gap-1">
                  <Plus className="w-4 h-4" />
                  New
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    New Patient Registration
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
                    <Label>Gender</Label>
                    <Select
                      value={patientForm.gender}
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
                      ABHA Details (Ayushman Bharat)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>ABHA Number</Label>
                        <Input
                          placeholder="XX-XXXX-XXXX-XXXX"
                          value={patientForm.abha_number || ''}
                          onChange={(e) => {
                            let value = e.target.value.replace(/[^0-9-]/g, '');
                            // Auto-format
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
                        <p className="text-xs text-muted-foreground">Your ABHA address (username@abdm)</p>
                      </div>
                    </div>
                  </div>
                </div>
                <DialogFooter className="mt-4">
                  <Button variant="outline" onClick={() => setShowNewPatient(false)}>Cancel</Button>
                  <Button onClick={handleCreatePatient}>Create Patient</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Search Results */}
          {searchResults && searchResults.length > 0 && (
            <Card>
              <CardContent className="p-2">
                <div className="divide-y">
                  {searchResults.map((patient: Patient) => (
                    <div
                      key={patient.id}
                      className="flex items-center justify-between py-2 px-2 hover:bg-muted/50 rounded cursor-pointer"
                      onClick={() => handleSelectPatient(patient)}
                    >
                      <div>
                        <div className="font-medium">{patient.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {patient.mobile}
                          {patient.age && ` • ${patient.age} yrs`}
                          {patient.gender && ` • ${patient.gender}`}
                        </div>
                      </div>
                      <Button size="sm" variant="ghost">Select</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default PatientDetailsForm;
