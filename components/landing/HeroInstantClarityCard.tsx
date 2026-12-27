import React, { useMemo } from 'react';
import { AuthContext, type AuthContextValue } from '../app/AuthContext';
import UniversalConsultationForm from '../instantClarity/UniversalConsultationForm';

/**
 * Landing-page host wrapper for the Instant Clarity form.
 * Supplies a read-only guest AuthContext matching master's AuthContextValue
 * contract so UniversalConsultationForm can be mounted on `/` (outside
 * <AuthProvider>) without modifying any file inside components/instantClarity/.
 */
const HeroInstantClarityCard: React.FC = () => {
  const guestAuthValue = useMemo<AuthContextValue>(
    () => ({
      isConfigured: false,
      isLoading: false,
      accountLoadState: 'ready',
      isPreviewMode: false,
      isForcedDemoMode: false,
      isEmbeddedDemoMode: false,
      session: null,
      authUser: null,
      appUser: null,
      stats: { savedProfiles: 0, successfulReferrals: 0 },
      astrologyMode: 'vedic',
      setAstrologyMode: () => {},
      isPasswordRecovery: false,
      error: null,
      refreshUser: async () => {},
      clearPasswordRecovery: () => {},
      enterPreviewMode: () => {},
      exitPreviewMode: () => {},
      signOut: async () => {},
      getAccessToken: async () => null,
    }),
    []
  );

  return (
    <AuthContext.Provider value={guestAuthValue}>
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FAF7F2] p-2.5 sm:p-3.5 shadow-[0_18px_46px_-28px_rgba(61,56,48,0.28)]">
        <div className="no-scrollbar lg:max-h-[680px] lg:overflow-y-auto lg:overscroll-contain lg:pr-0.5">
          <UniversalConsultationForm embedded fallbackToPreviewSamples />
        </div>
      </div>
    </AuthContext.Provider>
  );
};

export default HeroInstantClarityCard;
