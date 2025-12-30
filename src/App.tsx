
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { OrderProvider } from "./contexts/OrderContext";
import { LocationProvider } from "./contexts/LocationContext";
import { ThemeProvider } from "./contexts/ThemeContext";

import AuthPage from "./pages/AuthPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import AdminOrderDetailPage from "./pages/AdminOrderDetailPage";
import NotFound from "./pages/NotFound";
import BillingPage from "./pages/BillingPageNew";
import InventoryPage from "./pages/InventoryPage";
import ReportsPage from "./pages/ReportsPage";
import OCRPrescriptionPage from "./pages/OCRPrescriptionPage";
import HMISPage from "./pages/HMISPage";
import StaffLoginPage from "./pages/StaffLoginPage";
import ReturnsPage from "./pages/ReturnsPage";
import ReturnsManagementPage from "./pages/ReturnsManagementPage";
import StaffReturnsPage from "./pages/StaffReturnsPage";
import AdminReturnsDashboard from "./pages/AdminReturnsDashboard";
import PatientsPage from "./pages/PatientsPage";
import VendorsPage from "./pages/VendorsPage";
import PurchaseOrdersPage from "./pages/PurchaseOrdersPage";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";

/* ============================================================================
 * COMMENTED OUT: CUSTOMER/USER MEDICINE DELIVERY MODULE
 * ============================================================================
 * 
 * PURPOSE: These imports were part of the B2C medicine delivery feature where
 * end customers could browse medicines, place orders, and track deliveries.
 * 
 * REASON FOR COMMENTING: 
 * The application is pivoting to a B2B SaaS model focused on:
 * - Hospital/Pharmacy management software
 * - SuperAdmin → Admin (Hospital/Pharmacy) hierarchy
 * - Direct HMIS integration for automated prescription processing
 * - Stock management, billing, and inventory for healthcare facilities
 * 
 * FUTURE USE: 
 * Uncomment these when implementing:
 * - Patient-facing medicine ordering portal (optional add-on for hospitals)
 * - Home delivery feature for pharmacies
 * - E-commerce module for retail pharmacy chains
 * 
 * TO REACTIVATE: 
 * 1. Uncomment the imports below
 * 2. Uncomment the "User routes" section in the Routes
 * 3. Update navigation in AppHeader.tsx to show user menu items
 * ============================================================================
 */
// import Dashboard from "./pages/Dashboard";           // Customer dashboard - shows orders, prescriptions
// import PlaceOrder from "./pages/PlaceOrder";         // Medicine ordering page for customers
// import OrdersList from "./pages/OrdersList";         // Customer's order history
// import OrderDetailPage from "./pages/OrderDetailPage"; // Customer view of single order
// import AddressesPage from "./pages/AddressesPage";   // Customer saved addresses for delivery
// import PaymentSuccess from "./pages/PaymentSuccess"; // Post-payment confirmation page
// import CustomerReturnsPage from "./pages/CustomerReturnsPage"; // Customer return requests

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
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <OrderProvider>
            <LocationProvider>
              <BrowserRouter>
                <TooltipProvider>
                <Routes>
                    <Route path="/" element={<AuthPage />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/staff-login" element={<StaffLoginPage />} />
                    
                    {/* ========================================================================
                     * COMMENTED OUT: CUSTOMER/USER MEDICINE DELIVERY ROUTES
                     * ========================================================================
                     * 
                     * These routes were for the B2C medicine delivery feature:
                     * - /dashboard → Customer home showing recent orders & quick actions
                     * - /place-order → Medicine search, cart, and checkout flow
                     * - /orders → Customer's order history list
                     * - /order/:id → Detailed order tracking for customers
                     * - /addresses → Manage delivery addresses
                     * - /payment-success → Post-payment confirmation
                     * - /my-returns → Customer return request management
                     * 
                     * REASON: Pivoting to B2B SaaS for hospital/pharmacy management
                     * 
                     * TO REACTIVATE:
                     * 1. Uncomment imports at top of file
                     * 2. Uncomment routes below
                     * 3. Update AuthPage to redirect regular users here
                     * ========================================================================
                     */}
                    {/* <Route path="/payment-success" element={<PaymentSuccess />} /> */}
                    {/* 
                    <Route element={<ProtectedRoute />}>
                      <Route element={<AppLayout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/place-order" element={<PlaceOrder />} />
                        <Route path="/orders" element={<OrdersList />} />
                        <Route path="/order/:id" element={<OrderDetailPage />} />
                        <Route path="/addresses" element={<AddressesPage />} />
                        <Route path="/my-returns" element={<CustomerReturnsPage />} />
                      </Route>
                    </Route>
                    */}
                    
                    {/* Staff & Admin routes - Billing and Inventory */}
                    <Route element={<ProtectedRoute requireAdmin={true} allowStaff={true} requiredPermission="billing" />}>
                      <Route element={<AppLayout />}>
                        <Route path="/billing" element={<BillingPage />} />
                      <Route path="/patients" element={<PatientsPage />} />
                      <Route path="/returns" element={<ReturnsPage />} />
                      <Route path="/staff/returns" element={<StaffReturnsPage />} />
                    </Route>
                  </Route>
                  
                  <Route element={<ProtectedRoute requireAdmin={true} allowStaff={true} requiredPermission="inventory" />}>
                    <Route element={<AppLayout />}>
                      <Route path="/inventory" element={<InventoryPage />} />
                    </Route>
                  </Route>
                  
                  {/* Admin only routes */}
                  <Route element={<ProtectedRoute requireAdmin={true} />}>
                    <Route element={<AppLayout />}>
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/admin/orders" element={<AdminOrdersPage />} />
                      <Route path="/admin/order/:id" element={<AdminOrderDetailPage />} />
                      <Route path="/admin/returns" element={<ReturnsManagementPage />} />
                      <Route path="/admin/returns-dashboard" element={<AdminReturnsDashboard />} />
                      <Route path="/reports" element={<ReportsPage />} />
                      <Route path="/ocr-prescription" element={<OCRPrescriptionPage />} />
                      <Route path="/hmis" element={<HMISPage />} />
                      <Route path="/vendors" element={<VendorsPage />} />
                      <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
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
    </ThemeProvider>
  );
};

export default App;
