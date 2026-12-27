import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  AuthExperienceRoute,
  OnboardingRoute,
  PublicOnlyRoute,
  RequireAuthRoute,
  RequireOnboardingRoute,
  RequireRoleRoute,
} from './components/routing/RouteGuards';
import { ServiceWorkspaceFrame } from './components/workspace';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import {
  isServiceAppPath,
  isServiceEntryPath,
  isWorkspacePath,
} from './lib/routes';
import { AdminDashboard } from './pages/AdminDashboard';
import { BookingDetailsPage } from './pages/BookingDetailsPage';
import { BookingPage } from './pages/BookingPage';
import { BookRideMarketingPage } from './pages/BookRideMarketingPage';
import { CarDetailsPage } from './pages/CarDetailsPage';
import { CarsPage } from './pages/CarsPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { DriverDashboard } from './pages/DriverDashboard';
import { DriverProfilePage } from './pages/DriverProfilePage';
import { DriversPage } from './pages/DriversPage';
import { HireDriverMarketingPage } from './pages/HireDriverMarketingPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { OwnerDashboard } from './pages/OwnerDashboard';
import { RegisterPage } from './pages/RegisterPage';
import { RentCarMarketingPage } from './pages/RentCarMarketingPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

function AppRoutes() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const isWorkspaceRoute = isWorkspacePath(pathname);
  const hidePublicNavbar =
    isWorkspaceRoute ||
    isServiceAppPath(pathname) ||
    (isServiceEntryPath(pathname) && (Boolean(user) || loading));

  const showFooter = pathname === '/';

  const authenticatedDriversView = (
    <ServiceWorkspaceFrame
      sectionLabel="Hire a Driver"
      title="Hire a Professional Driver"
    >
      <DriversPage />
    </ServiceWorkspaceFrame>
  );

  const authenticatedCarsView = (
    <ServiceWorkspaceFrame
      sectionLabel="Rent a Car"
      title="Car Rental Marketplace"
    >
      <CarsPage />
    </ServiceWorkspaceFrame>
  );

  const authenticatedBookingView = (
    <ServiceWorkspaceFrame
      sectionLabel="Book a Trip"
      title="Book a Trip"
    >
      <BookingPage />
    </ServiceWorkspaceFrame>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--pd-bg)] text-[var(--pd-ink)]">
      {!hidePublicNavbar ? <Navbar /> : null}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/drivers"
            element={
              <AuthExperienceRoute
                publicElement={<HireDriverMarketingPage />}
                authenticatedElement={authenticatedDriversView}
              />
            }
          />
          <Route
            path="/drivers/app"
            element={
              <RequireAuthRoute>
                {authenticatedDriversView}
              </RequireAuthRoute>
            }
          />
          <Route path="/drivers/:id" element={<DriverProfilePage />} />
          <Route
            path="/cars"
            element={
              <AuthExperienceRoute
                publicElement={<RentCarMarketingPage />}
                authenticatedElement={authenticatedCarsView}
              />
            }
          />
          <Route
            path="/cars/app"
            element={
              <RequireAuthRoute>
                {authenticatedCarsView}
              </RequireAuthRoute>
            }
          />
          <Route path="/cars/:id" element={<CarDetailsPage />} />
          <Route
            path="/book"
            element={
              <AuthExperienceRoute
                publicElement={<BookRideMarketingPage />}
                authenticatedElement={authenticatedBookingView}
              />
            }
          />
          <Route
            path="/book/app"
            element={
              <RequireAuthRoute>
                {authenticatedBookingView}
              </RequireAuthRoute>
            }
          />
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/onboarding"
            element={
              <OnboardingRoute>
                <OnboardingPage />
              </OnboardingRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireAuthRoute>
                <RequireOnboardingRoute>
                  <RequireRoleRoute allowedRoles={['CUSTOMER']}>
                    <CustomerDashboard />
                  </RequireRoleRoute>
                </RequireOnboardingRoute>
              </RequireAuthRoute>
            }
          />
          <Route
            path="/dashboard/bookings/:id"
            element={
              <RequireAuthRoute>
                <RequireOnboardingRoute>
                  <BookingDetailsPage />
                </RequireOnboardingRoute>
              </RequireAuthRoute>
            }
          />
          <Route
            path="/dashboard/driver"
            element={
              <RequireAuthRoute>
                <RequireOnboardingRoute>
                  <RequireRoleRoute allowedRoles={['DRIVER']}>
                    <DriverDashboard />
                  </RequireRoleRoute>
                </RequireOnboardingRoute>
              </RequireAuthRoute>
            }
          />
          <Route
            path="/dashboard/owner"
            element={
              <RequireAuthRoute>
                <RequireOnboardingRoute>
                  <RequireRoleRoute allowedRoles={['VEHICLE_OWNER']}>
                    <OwnerDashboard />
                  </RequireRoleRoute>
                </RequireOnboardingRoute>
              </RequireAuthRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuthRoute>
                <RequireOnboardingRoute>
                  <RequireRoleRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard />
                  </RequireRoleRoute>
                </RequireOnboardingRoute>
              </RequireAuthRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {showFooter ? <Footer /> : null}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
