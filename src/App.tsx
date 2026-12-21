// Build version: 2.7.0 - 2025-02-02T12:00:00Z - Added Chordia Credentials internal page
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import VisitLogger from "@/components/VisitLogger";
import { HelmetProvider } from "react-helmet-async";
import { ConsultationModalProvider } from "@/contexts/ConsultationModalContext";
import Index from "./pages/Index";
import About from "./pages/About";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import NotFound from "./pages/NotFound";
import MyWork from "./pages/MyWork";
import EnterpriseAIPreparedness from "./pages/EnterpriseAIPreparedness";
import WebInfrastructure from "./pages/WebInfrastructure";
import ExecVentureGauge from "./pages/ExecVentureGauge";
import ExecVentureGaugeApp from "./pages/ExecVentureGaugeApp";
import EndToEndAttribution from "./pages/EndToEndAttribution";
import ExecutiveDashboard from "./pages/ExecutiveDashboard";
import MetaAdsPerformance from "./pages/MetaAdsPerformance";
import RevenueEngineering from "./pages/RevenueEngineering";
import BofuIntentIntelligence from "./pages/BofuIntentIntelligence";
import LuxuryRealEstate from "./pages/LuxuryRealEstate";
import Insights from "./pages/Insights";
import InsightPost from "./pages/InsightPost";
import ChordiaCredentials from "./pages/ChordiaCredentials";
import Dashboard from "./pages/Dashboard";
import AuthCallback from "./pages/AuthCallback";
import CookieConsent from "./components/CookieConsent";
import ScrollToTop from "./components/ScrollToTop";
import PasswordProtectedPage from "./components/PasswordProtectedPage";

// Access code for case studies that have no gate of their own.
const CASE_STUDY_CODE = "CSUITE12";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ConsultationModalProvider>
            <ScrollToTop />
            <VisitLogger />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/about" element={<About />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path="/mywork" element={<MyWork />} />
              <Route path="/mywork/enterprise-ai-preparedness" element={<EnterpriseAIPreparedness />} />
              <Route path="/mywork/web-infrastructure" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><WebInfrastructure /></PasswordProtectedPage>} />
              <Route path="/mywork/exec-venture-gauge" element={<ExecVentureGauge />} />
              <Route path="/mywork/exec-venture-gauge/app" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><ExecVentureGaugeApp /></PasswordProtectedPage>} />
              <Route path="/mywork/end-to-end-attribution" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><EndToEndAttribution /></PasswordProtectedPage>} />
              <Route path="/mywork/executive-dashboard" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><ExecutiveDashboard /></PasswordProtectedPage>} />
              <Route path="/mywork/meta-ads-performance" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><MetaAdsPerformance /></PasswordProtectedPage>} />
              <Route path="/mywork/revenue-engineering" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><RevenueEngineering /></PasswordProtectedPage>} />
              <Route path="/mywork/bofu-intent-intelligence" element={<BofuIntentIntelligence />} />
              <Route path="/mywork/luxury-real-estate" element={<PasswordProtectedPage password={CASE_STUDY_CODE}><LuxuryRealEstate /></PasswordProtectedPage>} />
              {/* Insights/Blog Routes */}
              <Route path="/insights" element={<Insights />} />
              <Route path="/insights/:slug" element={<InsightPost />} />
              {/* Internal Pages - Not linked from navigation, access via direct URL only */}
              <Route path="/Chordia/Credentials" element={<ChordiaCredentials />} />
              {/* Private owner-only dashboard and its sign-in landing point */}
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            <CookieConsent />
          </ConsultationModalProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
