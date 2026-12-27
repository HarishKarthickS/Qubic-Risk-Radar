import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import Dashboard from './pages/Dashboard';
import Detections from './pages/Detections';
import WebhooksManagement from './pages/WebhooksManagement';
import Analytics from './pages/Analytics';
import IncidentsPage from './pages/IncidentsPage';
import IncidentDetailPage from './pages/IncidentDetailPage';
import VerifyEmailPage from './pages/VerifyEmailPage';

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <div className="app">
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/signup" element={<SignupPage />} />
                        <Route path="/verify-email" element={<VerifyEmailPage />} />
                        <Route element={<Layout />}>
                            <Route path="/" element={<Navigate to="/incidents" replace />} />
                            <Route path="/incidents" element={<IncidentsPage />} />
                            <Route path="/incidents/:id" element={<IncidentDetailPage />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/detections" element={<Detections />} />
                            <Route path="/webhooks" element={<WebhooksManagement />} />
                            <Route path="/analytics" element={<Analytics />} />
                        </Route>
                        <Route path="*" element={<Navigate to="/incidents" replace />} />
                    </Routes>
                </div>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
