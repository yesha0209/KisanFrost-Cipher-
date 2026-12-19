import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage.tsx'
import DashboardLayout from './layouts/DashboardLayout.tsx'
import Dashboard from './pages/dashboard/Dashboard.tsx'
import WeatherMonitoring from './pages/dashboard/WeatherMonitoring.tsx'
import FrostRiskDetection from './pages/dashboard/FrostRiskDetection.tsx'
import MyCrops from './pages/dashboard/MyCrops.tsx'
import CropAdvisory from './pages/dashboard/CropAdvisory.tsx'
import AIAssistant from './pages/dashboard/AIAssistant.tsx'
import ReportsAnalytics from './pages/dashboard/ReportsAnalytics.tsx'
import Notifications from './pages/dashboard/Notifications.tsx'
import MyProfile from './pages/dashboard/MyProfile.tsx'
import Settings from './pages/dashboard/Settings.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/demo" element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="weather" element={<WeatherMonitoring />} />
          <Route path="risk" element={<FrostRiskDetection />} />
          <Route path="crops" element={<MyCrops />} />
          <Route path="advisory" element={<CropAdvisory />} />
          <Route path="assistant" element={<AIAssistant />} />
          <Route path="reports" element={<ReportsAnalytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<MyProfile />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
