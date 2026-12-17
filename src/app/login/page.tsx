'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { AuthPortalExperience } from '@/components/auth/AuthModal';

function LoginPageContent() {
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode') === 'register' ? 'register' : 'login';

  return <AuthPortalExperience defaultMode={modeParam} isStandalonePage={true} />;
}

export default function LoginPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-[#FAF7F2]">
        <Suspense
          fallback={
            <div className="min-h-[70vh] flex items-center justify-center text-xs text-[#6B5F52]">
              Memuat portal autentikasi...
            </div>
          }
        >
          <LoginPageContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
