import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Navbar from "@/components/Navbar";

// Public pages
import Home from "@/pages/Home";
import BecomeAHost from "@/pages/BecomeAHost";
import Properties from "@/pages/Properties";
import PropertyDetail from "@/pages/PropertyDetail";
import Bookings from "@/pages/Bookings";
import BookingDetail from "@/pages/BookingDetail";
import NotFound from "@/pages/not-found";

// Auth pages
import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";

// Payment pages
import PaymentPage from "@/pages/PaymentPage";
import MockCheckoutPage from "@/pages/MockCheckoutPage";
import PaymentSuccessPage from "@/pages/PaymentSuccessPage";
import PaymentFailedPage from "@/pages/PaymentFailedPage";

// Customer pages
import CustomerDashboard from "@/pages/customer/CustomerDashboard";
import CustomerRewards from "@/pages/customer/CustomerRewards";
import FavoritesPage from "@/pages/customer/FavoritesPage";

// Owner pages
import OwnerDashboard from "@/pages/owner/OwnerDashboard";
import MyProperties from "@/pages/owner/MyProperties";
import AddEditProperty from "@/pages/owner/AddEditProperty";
import RoomManagement from "@/pages/owner/RoomManagement";
import OwnerBookings from "@/pages/owner/OwnerBookings";
import OwnerBookingDetail from "@/pages/owner/OwnerBookingDetail";
import IncomeSummary from "@/pages/owner/IncomeSummary";
import OwnerProPage from "@/pages/owner/OwnerProPage";
import OwnerCalendar from "@/pages/owner/OwnerCalendar";
import OwnerEarnings from "@/pages/owner/OwnerEarnings";
import OwnerTasks from "@/pages/owner/OwnerTasks";
import OwnerReviews from "@/pages/owner/OwnerReviews";
import OwnerPricing from "@/pages/owner/OwnerPricing";
import OwnerPromotions from "@/pages/owner/OwnerPromotions";
import OwnerMessages from "@/pages/owner/OwnerMessages";
import OwnerReports from "@/pages/owner/OwnerReports";
import OwnerSettings from "@/pages/owner/OwnerSettings";

// Admin pages
import AdminDashboard from "@/pages/admin/AdminDashboard";
import ManageUsers from "@/pages/admin/ManageUsers";
import ManageCustomers from "@/pages/admin/ManageCustomers";
import ManageOwners from "@/pages/admin/ManageOwners";
import ManageAdminUsers from "@/pages/admin/ManageAdminUsers";
import ManageProperties from "@/pages/admin/ManageProperties";
import ManageBookings from "@/pages/admin/ManageBookings";
import AdminReports from "@/pages/admin/AdminReports";
import AdminFinance from "@/pages/admin/AdminFinance";
import AdminReviews from "@/pages/admin/AdminReviews";
import AdminRewards from "@/pages/admin/AdminRewards";
import AdminSupport from "@/pages/admin/AdminSupport";
import AdminMapIntelligence from "@/pages/admin/AdminMapIntelligence";
import AdminAuditLogs from "@/pages/admin/AdminAuditLogs";
import HomePageSettings from "@/pages/admin/HomePageSettings";
import AdminPaymentSettings from "@/pages/admin/AdminPaymentSettings";
import ManagePolicies from "@/pages/admin/ManagePolicies";
import PropertyPolicies from "@/pages/owner/PropertyPolicies";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

function DashboardRedirect() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  useEffect(() => {
    if (loading) return;
    if (!user) { navigate("/login"); return; }
    if (user.role === "super_admin") navigate("/admin/dashboard");
    else if (user.role === "owner") navigate("/owner/dashboard");
    else navigate("/customer/dashboard");
  }, [user, loading, navigate]);
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#C9774E", borderTopColor: "transparent" }} />
    </div>
  );
}

// Navbar is hidden on auth pages and standalone payment checkout pages
function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const noNav = ["/login", "/register", "/payment/mock-checkout"].some((p) => location.startsWith(p))
    || location.startsWith("/owner/")
    || location.startsWith("/admin/");
  const isHome = location === "/";
  return (
    <div className="min-h-screen flex flex-col">
      {!noNav && <Navbar overlay={isHome} />}
      {!noNav && !isHome && <div className="h-16 shrink-0" aria-hidden="true" />}
      <main className="flex-1">{children}</main>
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Switch>
        {/* Public */}
        <Route path="/" component={Home} />
        <Route path="/become-a-host" component={BecomeAHost} />
        <Route path="/properties" component={Properties} />
        <Route path="/properties/:id" component={PropertyDetail} />
        <Route path="/bookings" component={Bookings} />
        <Route path="/bookings/:id" component={BookingDetail} />

        {/* Auth */}
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />

        {/* Payment flow — accessible to logged-in customers */}
        <Route path="/payment/mock-checkout" component={MockCheckoutPage} />
        <Route path="/payment/success" component={PaymentSuccessPage} />
        <Route path="/payment/failed" component={PaymentFailedPage} />
        <Route path="/payment/:id" component={PaymentPage} />

        {/* Role redirect */}
        <Route path="/dashboard" component={DashboardRedirect} />

        {/* Customer */}
        <Route path="/customer/dashboard">
          {() => <ProtectedRoute roles={["customer"]}><CustomerDashboard /></ProtectedRoute>}
        </Route>
        <Route path="/rewards">
          {() => <ProtectedRoute roles={["customer"]}><CustomerRewards /></ProtectedRoute>}
        </Route>
        <Route path="/favorites">
          {() => <ProtectedRoute roles={["customer"]}><FavoritesPage /></ProtectedRoute>}
        </Route>

        {/* Owner */}
        <Route path="/owner/dashboard">
          {() => <ProtectedRoute roles={["owner"]}><OwnerDashboard /></ProtectedRoute>}
        </Route>
        <Route path="/owner/properties">
          {() => <ProtectedRoute roles={["owner"]}><MyProperties /></ProtectedRoute>}
        </Route>
        <Route path="/owner/properties/new">
          {() => <ProtectedRoute roles={["owner"]}><AddEditProperty /></ProtectedRoute>}
        </Route>
        <Route path="/owner/properties/:id/edit">
          {() => <ProtectedRoute roles={["owner"]}><AddEditProperty /></ProtectedRoute>}
        </Route>
        <Route path="/owner/properties/:id/rooms">
          {() => <ProtectedRoute roles={["owner"]}><RoomManagement /></ProtectedRoute>}
        </Route>
        <Route path="/owner/bookings">
          {() => <ProtectedRoute roles={["owner"]}><OwnerBookings /></ProtectedRoute>}
        </Route>
        <Route path="/owner/bookings/:id">
          {() => <ProtectedRoute roles={["owner"]}><OwnerBookingDetail /></ProtectedRoute>}
        </Route>
        <Route path="/owner/income">
          {() => <ProtectedRoute roles={["owner"]}><IncomeSummary /></ProtectedRoute>}
        </Route>
        <Route path="/owner/calendar">
          {() => <ProtectedRoute roles={["owner"]}><OwnerCalendar /></ProtectedRoute>}
        </Route>
        <Route path="/owner/messages">
          {() => <ProtectedRoute roles={["owner"]}><OwnerMessages /></ProtectedRoute>}
        </Route>
        <Route path="/owner/pricing">
          {() => <ProtectedRoute roles={["owner"]}><OwnerPricing /></ProtectedRoute>}
        </Route>
        <Route path="/owner/promotions">
          {() => <ProtectedRoute roles={["owner"]}><OwnerPromotions /></ProtectedRoute>}
        </Route>
        <Route path="/owner/reviews">
          {() => <ProtectedRoute roles={["owner"]}><OwnerReviews /></ProtectedRoute>}
        </Route>
        <Route path="/owner/earnings">
          {() => <ProtectedRoute roles={["owner"]}><OwnerEarnings /></ProtectedRoute>}
        </Route>
        <Route path="/owner/tasks">
          {() => <ProtectedRoute roles={["owner"]}><OwnerTasks /></ProtectedRoute>}
        </Route>
        <Route path="/owner/reports">
          {() => <ProtectedRoute roles={["owner"]}><OwnerReports /></ProtectedRoute>}
        </Route>
        <Route path="/owner/settings">
          {() => <ProtectedRoute roles={["owner"]}><OwnerSettings /></ProtectedRoute>}
        </Route>
        <Route path="/owner/properties/:id/policies">
          {() => <ProtectedRoute roles={["owner"]}><PropertyPolicies /></ProtectedRoute>}
        </Route>

        {/* Super Admin */}
        <Route path="/admin/dashboard">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminDashboard /></ProtectedRoute>}
        </Route>
        <Route path="/admin/users">
          {() => <ProtectedRoute roles={["super_admin"]}><ManageUsers /></ProtectedRoute>}
        </Route>
        <Route path="/admin/customers">
          {() => <ProtectedRoute roles={["super_admin"]}><ManageCustomers /></ProtectedRoute>}
        </Route>
        <Route path="/admin/owners">
          {() => <ProtectedRoute roles={["super_admin"]}><ManageOwners /></ProtectedRoute>}
        </Route>
        <Route path="/admin/admin-users">
          {() => <ProtectedRoute roles={["super_admin"]}><ManageAdminUsers /></ProtectedRoute>}
        </Route>
        <Route path="/admin/finance">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminFinance /></ProtectedRoute>}
        </Route>
        <Route path="/admin/reviews">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminReviews /></ProtectedRoute>}
        </Route>
        <Route path="/admin/rewards">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminRewards /></ProtectedRoute>}
        </Route>
        <Route path="/admin/support">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminSupport /></ProtectedRoute>}
        </Route>
        <Route path="/admin/map">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminMapIntelligence /></ProtectedRoute>}
        </Route>
        <Route path="/admin/audit">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminAuditLogs /></ProtectedRoute>}
        </Route>
        <Route path="/admin/properties">
          {() => <ProtectedRoute roles={["super_admin"]}><ManageProperties /></ProtectedRoute>}
        </Route>
        <Route path="/admin/bookings">
          {() => <ProtectedRoute roles={["super_admin"]}><ManageBookings /></ProtectedRoute>}
        </Route>
        <Route path="/admin/reports">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminReports /></ProtectedRoute>}
        </Route>
        <Route path="/admin/home-settings">
          {() => <ProtectedRoute roles={["super_admin"]}><HomePageSettings /></ProtectedRoute>}
        </Route>
        <Route path="/admin/payment-settings">
          {() => <ProtectedRoute roles={["super_admin"]}><AdminPaymentSettings /></ProtectedRoute>}
        </Route>
        <Route path="/admin/policies">
          {() => <ProtectedRoute roles={["super_admin"]}><ManagePolicies /></ProtectedRoute>}
        </Route>

        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <CurrencyProvider>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <AuthProvider>
                <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                  <Router />
                </WouterRouter>
                <Toaster />
              </AuthProvider>
            </TooltipProvider>
          </QueryClientProvider>
        </CurrencyProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
