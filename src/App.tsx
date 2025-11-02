import { Routes, Route } from 'react-router-dom';
import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';
import HomePage from './pages/Home';
import CarePlanSuite from './pages/CarePlanSuite';
import { BrightnessProvider } from './contexts/BrightnessContext';
import { ThemeProvider } from './contexts/ThemeContext';
import HelpCenter from './pages/HelpCenter';
import ContactSupport from './pages/ContactSupport';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import MedicalDisclaimer from './pages/MedicalDisclaimer';
import RefundPolicy from './pages/RefundPolicy';
import AboutPage from './pages/About';
import MissionPage from './pages/Mission';
import SecurityCompliancePage from './pages/SecurityCompliance';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import { SubscriptionProvider } from './contexts/SubscriptionContext';
import ProtectedRoute from './components/auth/ProtectedRoute';

function App() {
  return (
    <BrightnessProvider>
      <SubscriptionProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
          <Route 
            path="/gp-care-plan-generator" 
            element={
              <>
                <SignedIn>
                  <ProtectedRoute>
                    <ThemeProvider>
                      <CarePlanSuite />
                    </ThemeProvider>
                  </ProtectedRoute>
                </SignedIn>
                <SignedOut>
                  <RedirectToSignIn />
                </SignedOut>
              </>
            } 
          />
          <Route path="/help-center" element={<HelpCenter />} />
          <Route path="/contact-support" element={<ContactSupport />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/medical-disclaimer" element={<MedicalDisclaimer />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/mission" element={<MissionPage />} />
          <Route path="/security-compliance" element={<SecurityCompliancePage />} />
        </Routes>
      </SubscriptionProvider>
    </BrightnessProvider>
  );
}

export default App;
