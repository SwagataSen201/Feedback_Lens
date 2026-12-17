import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, DataProvider, useAuth } from './store/appStore';
import { AppLayout } from './components/layout/AppLayout';
import Login from './pages/Login';
import Overview from './pages/Overview';
import UploadReviews from './pages/UploadReviews';
import BatchDetail from './pages/BatchDetail';
import FeedbackAnalysis from './pages/FeedbackAnalysis';
import ReviewDetail from './pages/ReviewDetail';
import CustomerPainPoints from './pages/CustomerPainPoints';
import ThemeDetail from './pages/ThemeDetail';
import ClassifyQueue from './pages/ClassifyQueue';
import ProductOpportunities from './pages/ProductOpportunities';
import OpportunityDetail from './pages/OpportunityDetail';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import { Toaster } from './components/ui/toaster';
import { PermissionDenied } from './pages/PermissionDenied';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <DataProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/overview"
              element={
                <RequireAuth>
                  <Overview />
                </RequireAuth>
              }
            />
            <Route
              path="/uploads"
              element={
                <RequireAuth>
                  <UploadReviews />
                </RequireAuth>
              }
            />
            <Route
              path="/uploads/batch/:batchId"
              element={
                <RequireAuth>
                  <BatchDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/analysis"
              element={
                <RequireAuth>
                  <FeedbackAnalysis />
                </RequireAuth>
              }
            />
            <Route
              path="/analysis/review/:reviewId"
              element={
                <RequireAuth>
                  <ReviewDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/pain-points"
              element={
                <RequireAuth>
                  <CustomerPainPoints />
                </RequireAuth>
              }
            />
            <Route
              path="/pain-points/theme/:themeCode"
              element={
                <RequireAuth>
                  <ThemeDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/pain-points/classify"
              element={
                <RequireAuth>
                  <ClassifyQueue />
                </RequireAuth>
              }
            />
            <Route
              path="/opportunities"
              element={
                <RequireAuth>
                  <ProductOpportunities />
                </RequireAuth>
              }
            />
            <Route
              path="/opportunities/:opportunityId"
              element={
                <RequireAuth>
                  <OpportunityDetail />
                </RequireAuth>
              }
            />
            <Route
              path="/settings"
              element={
                <RequireAuth>
                  <Settings />
                </RequireAuth>
              }
            />
            <Route
              path="/settings/users"
              element={
                <RequireAuth>
                  <Settings />
                </RequireAuth>
              }
            />
            <Route path="/" element={<Navigate to="/overview" replace />} />
            <Route
              path="/denied"
              element={
                <RequireAuth>
                  <PermissionDenied />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Toaster />
        </BrowserRouter>
      </AuthProvider>
    </DataProvider>
  );
}
