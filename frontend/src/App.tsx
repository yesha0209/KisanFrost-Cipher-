import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import SignUpPage from './pages/SignUpPage'
import LoginPage from './pages/LoginPage'
import DashboardLayout from './layouts/DashboardLayout'
import Dashboard from './pages/dashboard/Dashboard'
import WeatherPage from './pages/dashboard/WeatherPage'
import CropsPage from './pages/dashboard/CropsPage'
import AdvisoryPage from './pages/dashboard/AdvisoryPage'
import AssistantPage from './pages/dashboard/AssistantPage'
import ReportsPage from './pages/dashboard/ReportsPage'
import NotificationsPage from './pages/dashboard/NotificationsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Navigate to="home" replace />} />
          <Route path="home" element={<Dashboard />} />
          <Route path="weather" element={<WeatherPage />} />
          <Route path="crops" element={<CropsPage />} />
          <Route path="advisory" element={<AdvisoryPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
