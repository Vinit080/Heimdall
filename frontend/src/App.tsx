import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import Dashboard from '@/pages/Dashboard'
import CasesList from '@/pages/cases/CasesList'
import CaseDetail from '@/pages/cases/CaseDetail'
import ThreatFeed from '@/pages/threats/ThreatFeed'
import CveDatabase from '@/pages/intelligence/CveDatabase'
import MitreMatrix from '@/pages/intelligence/MitreMatrix'
import PhishingAnalysis from '@/pages/intelligence/PhishingAnalysis'
import HoneypotDashboard from '@/pages/intelligence/HoneypotDashboard'
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import ProtectedRoute from '@/components/ProtectedRoute'

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<MainLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="cases" element={<CasesList />} />
              <Route path="cases/:id" element={<CaseDetail />} />
              <Route path="intelligence/iocs" element={<ThreatFeed />} />
              <Route path="intelligence/cve" element={<CveDatabase />} />
              <Route path="intelligence/mitre" element={<MitreMatrix />} />
              <Route path="intelligence/ai-analysis" element={<PhishingAnalysis />} />
              <Route path="intelligence/honeypot" element={<HoneypotDashboard />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
