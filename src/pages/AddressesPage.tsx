import React from 'react';
import { useLocation } from '@/contexts/LocationContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AddressForm from '@/components/address/AddressForm';
import SavedAddresses from '@/components/address/SavedAddresses';
import { Address } from '@/contexts/OrderContext';
import { MapPin } from 'lucide-react';
import { toast } from '@/components/ui/sonner';

const AddressesPage = () => {
  const { savedAddresses, saveAddress, removeAddress } = useLocation();

  const handleAddressSubmit = (address: Address) => {
    saveAddress(address);
    toast.success('Address saved successfully');
  };

  const handleRemoveAddress = (index: number) => {
    removeAddress(index);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-primary/10 p-3 rounded-lg glow-box">
          <MapPin className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary glow-text">Delivery Addresses</h1>
          <p className="text-text-secondary">Manage your saved delivery addresses</p>
        </div>
      </div>

      <Card className="border-primary/30 bg-background-paper/90 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-text-primary">Add New Address</CardTitle>
        </CardHeader>
        <CardContent>
          <AddressForm onAddressSubmit={handleAddressSubmit} />
        </CardContent>
      </Card>

      {savedAddresses.length > 0 && (
        <Card className="border-primary/30 bg-background-paper/90 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-text-primary">Saved Addresses ({savedAddresses.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <SavedAddresses 
              addresses={savedAddresses} 
              onSelect={() => {}} 
              onRemove={handleRemoveAddress} 
            />
          </CardContent>
        </Card>
      )}

      {savedAddresses.length === 0 && (
        <Card className="border-dashed border-primary/30 bg-background-paper/90 backdrop-blur-sm">
          <CardContent className="py-8 text-center">
            <MapPin className="h-12 w-12 mx-auto text-text-secondary mb-4" />
            <p className="text-text-secondary">No saved addresses yet</p>
            <p className="text-sm text-text-disabled">Add your first address using the form above</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AddressesPage;