'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import InvitationEditorForm from '@/components/dashboard/InvitationEditorForm';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import Link from 'next/link';
import { Lock, Clock } from 'lucide-react';

function CreateFormContent() {
  const searchParams = useSearchParams();
  const { user, role, isLoading } = useAuth();
  const templateId = searchParams.get('templateId') || undefined;
  const paymentId = searchParams.get('paymentId') || undefined;

  const [checkingPayment, setCheckingPayment] = useState(true);
  const [isSettled, setIsSettled] = useState(false);

  useEffect(() => {
    async function verifyPayment() {
      if (role === 'admin') {
        setIsSettled(true);
        setCheckingPayment(false);
        return;
      }
      if (!user || role === 'guest') {
        setCheckingPayment(false);
        return;
      }
      try {
        const payments = await storageAdapter.getPayments();
        const mySettled = payments.find(
          (p) =>
            p.user_id === user.id &&
            p.status === 'settled' &&
            (!paymentId || p.id === paymentId)
        );
        setIsSettled(Boolean(mySettled));
      } finally {
        setCheckingPayment(false);
      }
    }
    if (!isLoading) {
      verifyPayment();
    }
  }, [user, role, isLoading, paymentId]);

  if (isLoading || checkingPayment) {
    return <div className="p-12 text-center text-xs text-stone-500">Memeriksa akses &amp; status pembayaran...</div>;
  }

  // OWASP A01: Guests cannot access invitation creation directly
  if (role === 'guest') {
    return (
      <div className="max-w-md mx-auto my-20 bg-white p-8 border border-[#DFD5C7] shadow-xl text-center">
        <div className="w-14 h-14 bg-[#FAF7F2] border border-[#DFD5C7] text-[#8C6239] flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bodoni font-bold text-[#1A1714] mb-2">
          Akses Khusus Calon Pengantin
        </h2>
        <p className="text-xs text-[#6B5F52] mb-6">
          Silakan masuk atau daftar sebagai Customer terlebih dahulu sebelum membuat undangan.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center justify-center w-full py-3 px-4 bg-[#8C6239] text-white text-xs uppercase tracking-[0.14em] font-semibold hover:bg-[#724E2C] transition"
        >
          Masuk ke Akun
        </Link>
      </div>
    );
  }

  // Customers must wait for Admin verification (settled payment) before creating an invitation
  if (!isSettled) {
    return (
      <div className="max-w-md mx-auto my-20 bg-white p-8 border border-[#DFD5C7] shadow-xl text-center space-y-4">
        <div className="w-14 h-14 bg-amber-50 border border-amber-200 text-[#8C6239] flex items-center justify-center mx-auto">
          <Clock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bodoni font-bold text-[#1A1714]">
          Menunggu Verifikasi Pembayaran Admin
        </h2>
        <p className="text-xs text-[#6B5F52] leading-relaxed">
          Anda dapat mulai membuat undangan setelah Admin mengonfirmasi bukti transfer SeaBank Anda. Silakan pantau status verifikasi di Dashboard.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center w-full py-3 px-4 bg-[#1A1714] text-[#FAF7F2] text-xs uppercase tracking-[0.14em] font-semibold hover:bg-[#8C6239] transition"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return <InvitationEditorForm initialTemplateId={templateId} initialPaymentId={paymentId} isEdit={false} />;
}

export default function CreateInvitationPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-[#FAF7F2] pb-20">
        <Suspense fallback={<div className="p-12 text-center text-xs text-stone-500">Memuat editor...</div>}>
          <CreateFormContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
