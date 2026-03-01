import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Shell from './components/layout/Shell';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import VehicleRegistry from './pages/VehicleRegistry';
import TripDispatcher from './pages/TripDispatcher';
import Maintenance from './pages/Maintenance';
import Expenses from './pages/Expenses';
import DriverProfiles from './pages/DriverProfiles';
import Analytics from './pages/Analytics';

// Protect routes — redirect to login if not authenticated
const PrivateRoute = ({ children }) => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? children : <Navigate to="/login" replace />;
};

function AppRoutes() {
    const { isAuthenticated } = useAuth();
    return (
        <Routes>
            <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
            <Route path="/signup" element={isAuthenticated ? <Navigate to="/" replace /> : <Signup />} />
            <Route path="/forgot-password" element={isAuthenticated ? <Navigate to="/" replace /> : <ForgotPassword />} />
            <Route path="/reset-password" element={isAuthenticated ? <Navigate to="/" replace /> : <ResetPassword />} />
            <Route element={<PrivateRoute><Shell /></PrivateRoute>}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/vehicles" element={<VehicleRegistry />} />
                <Route path="/trips" element={<TripDispatcher />} />
                <Route path="/maintenance" element={<Maintenance />} />
                <Route path="/expenses" element={<Expenses />} />
                <Route path="/drivers" element={<DriverProfiles />} />
                <Route path="/analytics" element={<Analytics />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Toaster
                    position="top-right"
                    toastOptions={{ style: { fontFamily: 'Inter, sans-serif', fontSize: '0.875rem', borderRadius: '8px' } }}
                />
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}
