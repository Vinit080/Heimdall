import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MainLayout from '@/layouts/MainLayout'
import Dashboard from '@/pages/Dashboard'
import CasesList from '@/pages/cases/CasesList'
import CaseDetail from '@/pages/cases/CaseDetail'
import ThreatFeed from '@/pages/threats/ThreatFeed'
import MitreMatrix from '@/pages/intelligence/MitreMatrix'
import HoneypotDashboard from '@/pages/intelligence/HoneypotDashboard'
import CyberGlobe from '@/pages/intelligence/CyberGlobe'
import FleetManager from '@/pages/intelligence/FleetManager'
import VirtualSoc from '@/pages/intelligence/VirtualSoc'
import ThreatHunt from '@/pages/hunting/ThreatHunt'
import Sandbox from '@/pages/Sandbox'
import AttackGraph from '@/pages/intelligence/AttackGraph'
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import HelpdeskPortal from '@/pages/support/HelpdeskPortal'
import LandingPage from '@/pages/landing/LandingPage'
import IocLookupPage from '@/pages/tools/IocLookupPage'
import LiveDemoPage from '@/pages/demo/LiveDemoPage'
import TermsPage from '@/pages/legal/TermsPage'
import PrivacyPage from '@/pages/legal/PrivacyPage'
import DataUsagePage from '@/pages/legal/DataUsagePage'
import SecurityDisclosurePage from '@/pages/legal/SecurityDisclosurePage'
import UserAgreementPage from '@/pages/legal/UserAgreementPage'
import NotFoundPage from '@/pages/NotFoundPage'
import CookieConsentBanner from '@/components/common/CookieConsentBanner'
import ProtectedRoute from '@/components/ProtectedRoute'
import ApiKeys from '@/pages/settings/ApiKeys'
import AdminPanel from '@/pages/settings/AdminPanel'
import Integrations from '@/pages/settings/Integrations'

const queryClient = new QueryClient()

const isSupportSubdomain =
  typeof window !== 'undefined' &&
  (window.location.hostname.startsWith('support.') ||
    window.location.search.includes('domain=support'));

function App() {
  if (isSupportSubdomain) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="*" element={<HelpdeskPortal />} />
          </Routes>
          <CookieConsentBanner />
        </BrowserRouter>
      </QueryClientProvider>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/overview" element={<LandingPage />} />
          <Route path="/demo" element={<LiveDemoPage />} />
          <Route path="/preview" element={<LiveDemoPage />} />
          <Route path="/tools/ioc-lookup" element={<IocLookupPage />} />
          <Route path="/support" element={<HelpdeskPortal />} />
          <Route path="/agreement" element={<UserAgreementPage />} />
          <Route path="/eula" element={<UserAgreementPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/data-usage" element={<DataUsagePage />} />
          <Route path="/security" element={<SecurityDisclosurePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<MainLayout />}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="cases" element={<CasesList />} />
              <Route path="cases/:id" element={<CaseDetail />} />
              <Route path="intelligence/iocs" element={<ThreatFeed />} />
              <Route path="intelligence/mitre" element={<MitreMatrix />} />
              <Route path="intelligence/graph" element={<AttackGraph />} />
              <Route path="intelligence/honeypot" element={<HoneypotDashboard />} />
              <Route path="intelligence/fleet" element={<FleetManager />} />
              <Route path="intelligence/virtual-soc" element={<VirtualSoc />} />
              <Route path="intelligence/map" element={<CyberGlobe />} />
              <Route path="intelligence/sandbox" element={<Sandbox />} />
              <Route path="hunting" element={<ThreatHunt />} />
              <Route path="settings/api-keys" element={<ApiKeys />} />
              <Route path="settings/integrations" element={<Integrations />} />
              <Route path="settings/admin" element={<AdminPanel />} />
            </Route>
          </Route>

          {/* Catch-all Aerospace 404 Not Found */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <CookieConsentBanner />
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
