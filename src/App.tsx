// Build version: 2.7.0 - 2025-02-02T12:00:00Z - Added Chordia Credentials internal page
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import VisitLogger from "@/components/VisitLogger";
import { HelmetProvider } from "react-helmet-async";
import { ConsultationModalProvider } from "@/contexts/ConsultationModalContext";
import Index from "./pages/Index";

// Keep the homepage eager; load every other page only when it is visited.
const About = lazy(() => import("./pages/About"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsAndConditions = lazy(() => import("./pages/TermsAndConditions"));
const NotFound = lazy(() => import("./pages/NotFound"));
const MyWork = lazy(() => import("./pages/MyWork"));
const EnterpriseAIPreparedness = lazy(() => import("./pages/EnterpriseAIPreparedness"));
const WebInfrastructure = lazy(() => import("./pages/WebInfrastructure"));
const ExecVentureGauge = lazy(() => import("./pages/ExecVentureGauge"));
const ExecVentureGaugeApp = lazy(() => import("./pages/ExecVentureGaugeApp"));
const EndToEndAttribution = lazy(() => import("./pages/EndToEndAttribution"));
const ExecutiveDashboard = lazy(() => import("./pages/ExecutiveDashboard"));
const MetaAdsPerformance = lazy(() => import("./pages/MetaAdsPerformance"));
const RevenueEngineering = lazy(() => import("./pages/RevenueEngineering"));
const BofuIntentIntelligence = lazy(() => import("./pages/BofuIntentIntelligence"));
const LuxuryRealEstate = lazy(() => import("./pages/LuxuryRealEstate"));
const Insights = lazy(() => import("./pages/Insights"));
const InsightPost = lazy(() => import("./pages/InsightPost"));
const ChordiaCredentials = lazy(() => import("./pages/ChordiaCredentials"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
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
            <Suspense fallback={<div className="min-h-screen bg-background" role="status" aria-label="Loading page" />}>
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
            </Suspense>
            <CookieConsent />
          </ConsultationModalProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
