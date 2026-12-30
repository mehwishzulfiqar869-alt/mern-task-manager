
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAnalytics from "./pages/AdminAnalytics";
import ForgotPassword from "./pages/ForgotPassword";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import ResetPassword from "./pages/ResetPassword";
import SocketConnection from "./components/SocketConnection";
import Notifications from "./pages/Notifications";

function App() {
  return (
    <BrowserRouter>
    <SocketConnection />
      <Routes>
        <Route path="/" element={<Navigate to="/signup" />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route path="/Dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route path="/admin" element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        <Route path="/admin/analytics" element={
            <AdminRoute>
              <AdminAnalytics />
            </AdminRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />}/>
        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />
        <Route path ="admin/notifications"element={
          <AdminRoute>
            <Notifications />
            </AdminRoute>
        }/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
