/* ============================================================================
 * LOCATION CONTEXT - CUSTOMER DELIVERY MODULE
 * ============================================================================
 * 
 * PURPOSE: Manages customer location detection and saved delivery addresses
 * for the B2C medicine delivery feature.
 * 
 * CURRENT STATUS: DISABLED (routes commented out)
 * 
 * REASON FOR KEEPING:
 * - May be useful for B2B if pharmacies need location-based features
 * - Can be repurposed for pharmacy location management
 * - Home delivery feature may be added as optional module for hospitals
 * 
 * B2B POTENTIAL USE CASES:
 * - Detect pharmacy branch location for inventory routing
 * - Calculate delivery zones for hospital pharmacy deliveries
 * - Vendor location management for purchase orders
 * ============================================================================
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from '@/components/ui/sonner';
import { Address } from './OrderContext';

type Coordinates = {
  latitude: number;
  longitude: number;
};

type LocationContextType = {
  currentLocation: Coordinates | null;
  savedAddresses: Address[];
  isLoading: boolean;
  detectLocation: () => Promise<Coordinates | null>;
  saveAddress: (address: Address) => void;
  removeAddress: (index: number) => void;
  getAddressFromCoordinates: (coords: Coordinates) => Promise<Address | null>;
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLocation, setCurrentLocation] = useState<Coordinates | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Load saved addresses from localStorage
    const storedAddresses = localStorage.getItem('medAddresses');
    if (storedAddresses) {
      setSavedAddresses(JSON.parse(storedAddresses));
    }
  }, []);

  useEffect(() => {
    if (savedAddresses.length > 0) {
      localStorage.setItem('medAddresses', JSON.stringify(savedAddresses));
    }
  }, [savedAddresses]);

  const detectLocation = async (): Promise<Coordinates | null> => {
    setIsLoading(true);
    try {
      if (!navigator.geolocation) {
        toast.error('Geolocation is not supported by your browser');
        return null;
      }

      return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const coords = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            setCurrentLocation(coords);
            resolve(coords);
          },
          (error) => {
            toast.error('Unable to retrieve your location');
            console.error('Error getting location:', error);
            reject(error);
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
        );
      });
    } catch (error) {
      toast.error('Failed to detect location');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const saveAddress = (address: Address) => {
    setSavedAddresses(prev => [...prev, address]);
    toast.success('Address saved successfully');
  };

  const removeAddress = (index: number) => {
    setSavedAddresses(prev => prev.filter((_, i) => i !== index));
    toast.success('Address removed');
  };

  const getAddressFromCoordinates = async (coords: Coordinates): Promise<Address | null> => {
    // In a real app, you would call a geocoding API here
    // For this demo, we'll simulate a response
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock address response
      const mockAddress: Address = {
        street: '123 Main Street',
        city: 'Sample City',
        state: 'Sample State',
        zipCode: '12345',
      };
      
      return mockAddress;
    } catch (error) {
      toast.error('Failed to get address from coordinates');
      return null;
    }
  };

  return (
    <LocationContext.Provider 
      value={{ 
        currentLocation, 
        savedAddresses, 
        isLoading, 
        detectLocation, 
        saveAddress, 
        removeAddress,
        getAddressFromCoordinates 
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};
