import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/sonner';
import { User, Search, Plus, Check } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

interface Patient {
  id: string;
  name: string;
  mobile: string;
  gender?: string;
  age?: number;
  address?: string;
  abha_address?: string;
  abha_number?: string;
  email?: string;
}

interface PatientSelectorProps {
  selectedPatient: Patient | null;
  onSelectPatient: (patient: Patient | null) => void;
  patientName: string;
  patientPhone: string;
  onPatientNameChange: (name: string) => void;
  onPatientPhoneChange: (phone: string) => void;
}

const PatientSelector: React.FC<PatientSelectorProps> = ({
  selectedPatient,
  onSelectPatient,
  patientName,
  patientPhone,
  onPatientNameChange,
  onPatientPhoneChange
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const queryClient = useQueryClient();

  const [newPatient, setNewPatient] = useState({
    name: '',
    mobile: '',
    gender: '',
    age: '',
    address: '',
    abha_address: '',
    abha_number: '',
    email: ''
  });

  const { data: patients, isLoading } = useQuery({
    queryKey: ['patients-search', searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return [];
      
      const { data, error } = await supabase
        .from('patients' as any)
        .select('*')
        .or(`name.ilike.%${searchTerm}%,mobile.ilike.%${searchTerm}%,abha_number.ilike.%${searchTerm}%`)
        .limit(10);

      if (error) throw error;
      return data as unknown as Patient[];
    },
    enabled: searchTerm.length >= 2
  });

  const addPatientMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from('patients' as any)
        .insert({
          name: newPatient.name,
          mobile: newPatient.mobile,
          gender: newPatient.gender || null,
          age: newPatient.age ? parseInt(newPatient.age) : null,
          address: newPatient.address || null,
          abha_address: newPatient.abha_address || null,
          abha_number: newPatient.abha_number || null,
          email: newPatient.email || null
        })
        .select()
        .single();

      if (error) throw error;
      return data as unknown as Patient;
    },
    onSuccess: (patient) => {
      toast.success('Patient added successfully');
      onSelectPatient(patient);
      onPatientNameChange(patient.name);
      onPatientPhoneChange(patient.mobile);
      setShowAddDialog(false);
      setNewPatient({
        name: '',
        mobile: '',
        gender: '',
        age: '',
        address: '',
        abha_address: '',
        abha_number: '',
        email: ''
      });
      queryClient.invalidateQueries({ queryKey: ['patients-search'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add patient');
    }
  });

  const handleSelectPatient = (patient: Patient) => {
    onSelectPatient(patient);
    onPatientNameChange(patient.name);
    onPatientPhoneChange(patient.mobile);
    setShowSearchDialog(false);
    setSearchTerm('');
  };

  const handleClearPatient = () => {
    onSelectPatient(null);
    onPatientNameChange('');
    onPatientPhoneChange('');
  };

  return (
    <div className="space-y-4">
      {selectedPatient ? (
        <div className="bg-muted/50 p-3 rounded-lg border border-primary/30">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-foreground">{selectedPatient.name}</p>
              <p className="text-sm text-muted-foreground">{selectedPatient.mobile}</p>
              {selectedPatient.age && selectedPatient.gender && (
                <p className="text-sm text-muted-foreground">{selectedPatient.age} yrs, {selectedPatient.gender}</p>
              )}
              {selectedPatient.abha_number && (
                <p className="text-xs text-primary">ABHA: {selectedPatient.abha_number}</p>
              )}
            </div>
            <Button size="sm" variant="ghost" onClick={handleClearPatient}>
              Change
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Input
            placeholder="Patient Name"
            value={patientName}
            onChange={(e) => onPatientNameChange(e.target.value)}
          />
          <Input
            placeholder="Phone Number"
            value={patientPhone}
            onChange={(e) => onPatientPhoneChange(e.target.value)}
          />
          
          <div className="flex gap-2">
            <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1">
                  <Search className="w-4 h-4 mr-1" />
                  Search Patient
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Search Patient</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Search by name, mobile or ABHA number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                  />
                  
                  {isLoading && <p className="text-center text-muted-foreground">Searching...</p>}
                  
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {patients?.map((patient) => (
                      <div
                        key={patient.id}
                        className="p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                        onClick={() => handleSelectPatient(patient)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{patient.name}</p>
                            <p className="text-sm text-muted-foreground">{patient.mobile}</p>
                            {patient.abha_number && (
                              <p className="text-xs text-primary">ABHA: {patient.abha_number}</p>
                            )}
                          </div>
                          <Check className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100" />
                        </div>
                      </div>
                    ))}
                    
                    {searchTerm.length >= 2 && patients?.length === 0 && (
                      <p className="text-center text-muted-foreground py-4">No patients found</p>
                    )}
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1">
                  <Plus className="w-4 h-4 mr-1" />
                  New Patient
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Add New Patient
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Patient Name *"
                    value={newPatient.name}
                    onChange={(e) => setNewPatient({...newPatient, name: e.target.value})}
                  />
                  <Input
                    placeholder="Mobile Number *"
                    value={newPatient.mobile}
                    onChange={(e) => setNewPatient({...newPatient, mobile: e.target.value})}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      value={newPatient.gender}
                      onValueChange={(value) => setNewPatient({...newPatient, gender: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="Age"
                      value={newPatient.age}
                      onChange={(e) => setNewPatient({...newPatient, age: e.target.value})}
                    />
                  </div>
                  <Textarea
                    placeholder="Address"
                    value={newPatient.address}
                    onChange={(e) => setNewPatient({...newPatient, address: e.target.value})}
                    rows={2}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      placeholder="ABHA Number"
                      value={newPatient.abha_number}
                      onChange={(e) => setNewPatient({...newPatient, abha_number: e.target.value})}
                    />
                    <Input
                      placeholder="ABHA Address"
                      value={newPatient.abha_address}
                      onChange={(e) => setNewPatient({...newPatient, abha_address: e.target.value})}
                    />
                  </div>
                  <Input
                    type="email"
                    placeholder="Email (Optional)"
                    value={newPatient.email}
                    onChange={(e) => setNewPatient({...newPatient, email: e.target.value})}
                  />
                  <Button
                    className="w-full"
                    onClick={() => addPatientMutation.mutate()}
                    disabled={!newPatient.name || !newPatient.mobile || addPatientMutation.isPending}
                  >
                    {addPatientMutation.isPending ? 'Adding...' : 'Add Patient'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientSelector;