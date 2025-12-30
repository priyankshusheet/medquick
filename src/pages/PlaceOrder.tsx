
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from '@/contexts/AuthContext';
import { useOrders, Address } from '@/contexts/OrderContext';
import { useLocation } from '@/contexts/LocationContext';
import PrescriptionUpload from '@/components/prescription/PrescriptionUpload';
import AddressForm from '@/components/address/AddressForm';
import SavedAddresses from '@/components/address/SavedAddresses';
import { toast } from '@/components/ui/sonner';

const PlaceOrder = () => {
  const { user } = useAuth();
  const { createOrder } = useOrders();
  const { savedAddresses, saveAddress, removeAddress } = useLocation();
  const navigate = useNavigate();
  
  const [prescriptionUrl, setPrescriptionUrl] = useState('');
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [phone, setPhone] = useState(user?.phone || '');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [currentStep, setCurrentStep] = useState(1);

  const handlePrescriptionUpload = (imageUrl: string) => {
    setPrescriptionUrl(imageUrl);
    setCurrentStep(2);
  };

  const handleAddressSubmit = (address: Address) => {
    setSelectedAddress(address);
    saveAddress(address);
    setCurrentStep(3);
  };

  const handleAddressSelect = (address: Address) => {
    setSelectedAddress(address);
    setCurrentStep(3);
  };

  const handlePlaceOrder = async () => {
    if (!user || !prescriptionUrl || !selectedAddress) {
      toast.error('Please complete all required fields');
      return;
    }

    const order = await createOrder(
      user.id,
      prescriptionUrl,
      selectedAddress,
      phone,
      alternatePhone || undefined
    );

    if (order) {
      navigate(`/order/${order.id}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Place a New Order</h1>

      <div className="mb-8">
        <div className="flex items-center w-full">
          <div className={`flex-1 h-2 ${currentStep >= 1 ? 'bg-medical-blue' : 'bg-gray-200'}`}></div>
          <div className={`flex-1 h-2 ${currentStep >= 2 ? 'bg-medical-blue' : 'bg-gray-200'}`}></div>
          <div className={`flex-1 h-2 ${currentStep >= 3 ? 'bg-medical-blue' : 'bg-gray-200'}`}></div>
        </div>
        <div className="flex justify-between mt-2 text-sm">
          <span className={currentStep >= 1 ? 'text-medical-blue font-medium' : ''}>Upload Prescription</span>
          <span className={currentStep >= 2 ? 'text-medical-blue font-medium' : ''}>Delivery Address</span>
          <span className={currentStep >= 3 ? 'text-medical-blue font-medium' : ''}>Complete Order</span>
        </div>
      </div>

      {currentStep === 1 && (
        <PrescriptionUpload onUpload={handlePrescriptionUpload} />
      )}

      {currentStep === 2 && (
        <div className="space-y-6">
          <AddressForm onAddressSubmit={handleAddressSubmit} />
          {savedAddresses.length > 0 && (
            <SavedAddresses 
              addresses={savedAddresses} 
              onSelect={handleAddressSelect} 
              onRemove={removeAddress} 
            />
          )}
        </div>
      )}

      {currentStep === 3 && (
        <div className="space-y-6">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-xl">Contact Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number*
                  </label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="alternatePhone" className="block text-sm font-medium text-gray-700 mb-1">
                    Alternate Phone Number (Optional)
                  </label>
                  <Input
                    id="alternatePhone"
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-xl">Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium">Delivery Address</h3>
                  {selectedAddress ? (
                    <div className="mt-2 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">{selectedAddress.street}</p>
                        <p className="text-muted-foreground">
                          {selectedAddress.city}, {selectedAddress.state} - <span className="font-medium">{selectedAddress.zipCode}</span>
                        </p>
                        {selectedAddress.landmark && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-medium">Landmark:</span> {selectedAddress.landmark}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 p-3 bg-muted rounded-md text-muted-foreground">
                      No address selected
                    </div>
                  )}
                </div>
                
                <div>
                  <h3 className="font-medium">Prescription</h3>
                  <div className="mt-2">
                    {prescriptionUrl.startsWith('data:image') ? (
                      <img 
                        src={prescriptionUrl} 
                        alt="Prescription" 
                        className="h-32 object-contain border rounded"
                      />
                    ) : (
                      <div className="p-3 bg-gray-50 rounded-md">
                        <p>Prescription document uploaded</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground">
                    By placing this order, you agree that a pharmacy representative may call you to verify prescription details.
                  </p>
                </div>
                
                <Button 
                  className="w-full bg-medical-green hover:bg-green-600"
                  onClick={handlePlaceOrder}
                >
                  Place Order
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setCurrentStep(2)}
                >
                  Back to Address
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PlaceOrder;
