
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { OrderProvider } from "./contexts/OrderContext";
import { LocationProvider } from "./contexts/LocationContext";

import Dashboard from "./pages/Dashboard";
import PlaceOrder from "./pages/PlaceOrder";
import OrdersList from "./pages/OrdersList";
import OrderDetailPage from "./pages/OrderDetailPage";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import NotFound from "./pages/NotFound";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";

import './styles/globals.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OrderProvider>
          <LocationProvider>
            <BrowserRouter>
              <TooltipProvider>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  
                  <Route element={<ProtectedRoute />}>
                    <Route element={<AppLayout />}>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/place-order" element={<PlaceOrder />} />
                      <Route path="/orders" element={<OrdersList />} />
                      <Route path="/order/:id" element={<OrderDetailPage />} />
                    </Route>
                  </Route>
                  
                  <Route element={<ProtectedRoute requireAdmin={true} />}>
                    <Route element={<AppLayout />}>
                      <Route path="/admin/orders" element={<AdminOrdersPage />} />
                    </Route>
                  </Route>
                  
                  <Route path="*" element={<NotFound />} />
                </Routes>
                <Toaster />
                <Sonner />
              </TooltipProvider>
            </BrowserRouter>
          </LocationProvider>
        </OrderProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
