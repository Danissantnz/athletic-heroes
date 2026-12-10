import React, { useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import Layout from './components/Layout';
import TrainingLog from './pages/TrainingLog';
import TrainingGuide from './pages/TrainingGuide';
import Assessments from './pages/Assessments';
import SuperpowerLevels from './pages/SuperpowerLevels';
import Profile from './pages/Profile';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import SignUpSuccess from './pages/SignUpSuccess';
import ResetPassword from './pages/auth/ResetPassword';
import AuthCallback from './pages/auth/callback';
import PrivateRoute from './components/auth/PrivateRoute';
import ProtectedEmailConfirmedRoute from './components/auth/ProtectedEmailConfirmedRoute';
import ProtectedSubscriptionRoute from '@/components/auth/ProtectedSubscriptionRoute';
import StartHere from './pages/StartHere';
import InitialAssessment from './pages/InitialAssessment';
import Subscription from './pages/Subscription';
import CoachPortal from './pages/CoachPortal';
import OwnerHub from './pages/OwnerHub';
import JoinClub from './pages/JoinClub';
import AdminPanel from './pages/AdminPanel';
import PricingAdmin from './pages/admin/PricingAdmin';
import ExerciseGalleryMockup from './pages/ExerciseGalleryMockup';
import EmailConfirmationPage from './pages/EmailConfirmationPage';
import { Loader2 } from 'lucide-react';
import VideoModal from '@/components/VideoModal';
import MedalTierModal from '@/components/MedalTierModal';
import { useAnimation } from '@/contexts/AnimationContext';
import AboutPage from './pages/legal/AboutPage';
import TermsPage from './pages/legal/TermsPage';
import PrivacyPage from './pages/legal/PrivacyPage';
import RefundPage from './pages/legal/RefundPage';
import ContactPage from './pages/legal/ContactPage';
import DisclaimerPage from './pages/legal/DisclaimerPage';
import SEOHead from '@/components/SEOHead';
import SchemaMarkup from '@/components/SchemaMarkup';
import ErrorBoundary from '@/components/ErrorBoundary';

const PhaseRouteWrapper = ({ children }) => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const phase = searchParams.get('phase');
  const requiredPhase = phase ? parseInt(phase, 10) : null;

  return (
    <ProtectedSubscriptionRoute requiredPhase={requiredPhase}>
      {children}
    </ProtectedSubscriptionRoute>
  );
};

const AppContent = () => {
  const { user, loading: authLoading, session, profile, assessmentRefreshKey } = useAuth();
  const { showMedalTierModal } = useAnimation();
  const [initialAssessmentCompleted, setInitialAssessmentCompleted] = useState(null);
  const [checkingAssessment, setCheckingAssessment] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [videoModalState, setVideoModalState] = useState({
    isOpen: false,
    title: '',
    videoUrl: '',
    posterUrl: '',
  });
  const [medalTierModalState, setMedalTierModalState] = useState({
    isOpen: false,
    tier: '',
  });

  const openVideoModal = (title, videoUrl, posterUrl = '') => {
    setVideoModalState({ isOpen: true, title, videoUrl, posterUrl });
  };

  const closeVideoModal = () => {
    setVideoModalState({ isOpen: false, title: '', videoUrl: '', posterUrl: '' });
  };

  const handleShowMedalTierModal = (tier) => {
    if (!showMedalTierModal) return;
    setMedalTierModalState({ isOpen: true, tier });
    setTimeout(() => {
      setMedalTierModalState({ isOpen: false, tier: '' });
    }, 1500);
  };

  const checkInitialAssessmentStatus = useCallback(() => {
    if (authLoading) {
        setCheckingAssessment(true);
        return;
    }

    if (!user || !profile) {
        setInitialAssessmentCompleted(false);
        setCheckingAssessment(false);
        return;
    }
    
    setCheckingAssessment(true);
    const hasCompletedInProfile = profile.initial_assessment_completed === true;
    const hasCompletedInStorage = localStorage.getItem('ah_initial_assessment') === 'true';

    const finalStatus = hasCompletedInProfile || hasCompletedInStorage;
    setInitialAssessmentCompleted(finalStatus);
    
    setCheckingAssessment(false);
  }, [user, authLoading, profile]);


  useEffect(() => {
    checkInitialAssessmentStatus();
  }, [checkInitialAssessmentStatus, session, assessmentRefreshKey]); 

  // Auto-redeem a pending club/coach code saved during signup or via /join/:code
  useEffect(() => {
    const autoRedeemClubCode = async () => {
      if (authLoading || !user || !profile || profile.club_id) return;
      const pending = (
        localStorage.getItem('ah_pending_club_code') ||
        user?.user_metadata?.club_code ||
        ''
      ).trim().toUpperCase();
      if (!pending) return;

      try {
        const { data, error } = await supabase.functions.invoke('redeem-club-code', {
          body: { code: pending },
        });
        localStorage.removeItem('ah_pending_club_code');
        if (!error && data?.success) {
          window.dispatchEvent(new Event('auth-subscription-refresh'));
        }
      } catch (err) {
        console.error('Auto club code redeem failed:', err);
      }
    };
    autoRedeemClubCode();
  }, [authLoading, user, profile]); 

  useEffect(() => {
    if (!authLoading && !checkingAssessment && user) {
      if (initialAssessmentCompleted === false && location.pathname !== '/initial-assessment' && location.pathname !== '/email-confirmation' && !location.pathname.startsWith('/join/')) {
        navigate('/initial-assessment', { replace: true });
      } else if (initialAssessmentCompleted === true && location.pathname === '/initial-assessment') {
        navigate('/profile', { replace: true });
      }
    }
  }, [authLoading, checkingAssessment, user, initialAssessmentCompleted, location.pathname, navigate]);

  if (authLoading || (user && checkingAssessment && initialAssessmentCompleted === null && !['/initial-assessment', '/email-confirmation', '/signin', '/signup', '/signup-success', '/reset-password', '/auth/callback'].includes(location.pathname))) {
    return (
      <div className="flex items-center justify-center h-screen bg-ah-slate">
        <Loader2 className="h-16 w-16 animate-spin text-ah-magenta" />
      </div>
    );
  }
  
  return (
    <ErrorBoundary>
      <SEOHead />
      <SchemaMarkup />
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signup-success" element={<SignUpSuccess />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/join/:code" element={<JoinClub />} />
        
        <Route 
          path="/email-confirmation" 
          element={
            <PrivateRoute>
              <EmailConfirmationPage />
            </PrivateRoute>
          } 
        />

        <Route 
          path="/initial-assessment" 
          element={
            <ProtectedEmailConfirmedRoute>
              {initialAssessmentCompleted === false || initialAssessmentCompleted === null ? <InitialAssessment onMedalTierAchieved={handleShowMedalTierModal} openVideoModal={openVideoModal} /> : <Navigate to="/profile" replace />}
            </ProtectedEmailConfirmedRoute>
          } 
        />
        <Route 
          path="/" 
          element={
            <ProtectedEmailConfirmedRoute>
              {initialAssessmentCompleted === true ? <Layout /> : 
              initialAssessmentCompleted === false ? <Navigate to="/initial-assessment" replace /> : 
              null }
            </ProtectedEmailConfirmedRoute>
          }
        >
          <Route index element={<Navigate to="/profile" replace />} />
          <Route path="start-here" element={<StartHere />} />
          
          {/* Protected Phase Routes */}
          <Route path="training-guide" element={<PhaseRouteWrapper><TrainingGuide /></PhaseRouteWrapper>} />
          <Route path="training-log" element={<PhaseRouteWrapper><TrainingLog openVideoModal={openVideoModal} /></PhaseRouteWrapper>} />
          <Route path="assessments" element={<PhaseRouteWrapper><Assessments onMedalTierAchieved={handleShowMedalTierModal} /></PhaseRouteWrapper>} />
          <Route path="superpower-levels" element={<ProtectedSubscriptionRoute><SuperpowerLevels /></ProtectedSubscriptionRoute>} />

          <Route path="profile" element={<Profile />} />
          <Route path="subscription" element={<Subscription />} />
          <Route path="coach" element={<CoachPortal />} />
          <Route path="owner" element={<OwnerHub />} />
          
          {/* Admin Routes */}
          <Route 
            path="admin" 
            element={
              <PrivateRoute adminOnly={true}>
                <AdminPanel />
              </PrivateRoute>
            } 
          />
          <Route 
            path="admin/pricing" 
            element={
              <PrivateRoute adminOnly={true}>
                <PricingAdmin />
              </PrivateRoute>
            } 
          />
          
          <Route path="exercise-mockup" element={<ExerciseGalleryMockup />} />

          <Route path="about" element={<AboutPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="refunds" element={<RefundPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="disclaimer" element={<DisclaimerPage />} />
        </Route>
        <Route path="*" element={<Navigate to={user ? "/profile" : "/signin"} replace />} />
      </Routes>
      <VideoModal {...videoModalState} onClose={closeVideoModal} />
      <MedalTierModal 
        isOpen={medalTierModalState.isOpen}
        tier={medalTierModalState.tier}
      />
    </ErrorBoundary>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;