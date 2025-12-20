
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Address } from '@/contexts/OrderContext';
import { toast } from '@/components/ui/sonner';
import { MapPin } from 'lucide-react';
import { useLocation } from '@/contexts/LocationContext';

type AddressFormProps = {
  onAddressSubmit: (address: Address) => void;
};

const AddressForm: React.FC<AddressFormProps> = ({ onAddressSubmit }) => {
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [landmark, setLandmark] = useState('');
  const { detectLocation, getAddressFromCoordinates, isLoading } = useLocation();

  const handleAutoDetect = async () => {
    const coords = await detectLocation();
    if (coords) {
      const address = await getAddressFromCoordinates(coords);
      if (address) {
        setStreet(address.street);
        setCity(address.city);
        setState(address.state);
        setZipCode(address.zipCode);
        toast.success('Address detected successfully');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!street || !city || !state || !zipCode) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    const address: Address = {
      street,
      city,
      state,
      zipCode,
      landmark: landmark || undefined,
    };
    
    onAddressSubmit(address);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">Delivery Address</CardTitle>
        <CardDescription>
          Enter your delivery address or auto-detect your location
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Button 
              type="button" 
              variant="outline" 
              className="w-full flex items-center gap-2"
              onClick={handleAutoDetect}
              disabled={isLoading}
            >
              <MapPin className="h-4 w-4" />
              {isLoading ? 'Detecting...' : 'Auto Detect My Location'}
            </Button>
          </div>

          <div className="space-y-2">
            <Input
              id="street"
              placeholder="Street Address*"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="city"
              placeholder="City*"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
            <Input
              id="state"
              placeholder="State/Province*"
              value={state}
              onChange={(e) => setState(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="zipCode"
              placeholder="ZIP / Postal Code*"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              required
            />
            <Input
              id="landmark"
              placeholder="Landmark (Optional)"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-medical-green hover:bg-green-600"
          >
            Save Address
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AddressForm;
