
import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Address } from '@/contexts/OrderContext';
import { MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type SavedAddressesProps = {
  addresses: Address[];
  onSelect: (address: Address) => void;
  onRemove: (index: number) => void;
};

const SavedAddresses: React.FC<SavedAddressesProps> = ({ addresses, onSelect, onRemove }) => {
  if (addresses.length === 0) {
    return (
      <Card className="w-full mt-4">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No saved addresses</h3>
            <p className="text-muted-foreground mt-2">
              Add a new address for faster checkout next time
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full mt-4">
      <CardHeader>
        <CardTitle className="text-lg">Saved Addresses</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-4">
          {addresses.map((address, index) => (
            <Card key={index} className="bg-muted/50 hover:bg-accent cursor-pointer">
              <CardContent className="pt-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{address.street}</p>
                    <p className="text-sm text-muted-foreground">
                      {address.city}, {address.state} {address.zipCode}
                    </p>
                    {address.landmark && (
                      <Badge variant="outline" className="mt-2">
                        Landmark: {address.landmark}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => onSelect(address)}
                    >
                      Use
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => onRemove(index)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default SavedAddresses;
