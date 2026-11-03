'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { useAuth } from '@/lib/auth-context';
import { Template } from '@/types';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { ShieldCheck, CreditCard, ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, role } = useAuth();

  const templateId = searchParams?.get('templateId') || '';
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'bca' | 'mandiri' | 'bri' | 'qris'>('bca');

  useEffect(() => {
    async function loadTemplate() {
      if (!templateId) {
        setLoading(false);
        return;
      }
      try {
        const tpl = await storageAdapter.getTemplateById(templateId);
        setTemplate(tpl);
      } catch (err) {
        console.error('Error loading template:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTemplate();
  }, [templateId]);

  const handlePayment = async () => {
    if (!template || !user) return;
    setProcessing(true);

    try {
      const payment = await storageAdapter.createPayment({
        invitation_id: '',
        user_id: user.id,
        amount: template.price,
        currency: 'IDR',
        provider: 'manual',
        status: 'settled',
      });

      router.push(
        `/dashboard/invitations/create?templateId=${template.id}&paymentId=${payment.id}`
      );
    } catch (err) {
      console.error('Payment error:', err);
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-800 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-stone-600 mb-4">Template tidak ditemukan.</p>
        <Link
          href="/templates"
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-stone-900 text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  if (!user || role === 'guest') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-stone-600 mb-4">Silakan masuk terlebih dahulu untuk melanjutkan pembayaran.</p>
        <Link
          href="/templates"
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-stone-900 text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Link>
      </div>
    );
  }

  const bankDetails: Record<string, { name: string; account: string; holder: string }> = {
    bca: { name: 'BCA', account: '8220 1948 29', holder: 'PT NikahKu Digital' },
    mandiri: { name: 'Bank Mandiri', account: '1370 0192 8374 1', holder: 'PT NikahKu Digital' },
    bri: { name: 'BRI', account: '0331 0100 5678 509', holder: 'PT NikahKu Digital' },
    qris: { name: 'QRIS', account: 'Scan QR Code', holder: 'NikahKu Digital' },
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/templates"
        className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-stone-900 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Kembali ke Katalog
      </Link>

      <h1 className="text-3xl font-serif font-bold text-stone-900 mb-2">
        Checkout Pembayaran
      </h1>
      <p className="text-sm text-stone-600 mb-8">
        Selesaikan pembayaran untuk menggunakan template undangan digital.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Order Summary */}
        <div className="lg:col-span-2 order-2 lg:order-1">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm sticky top-24">
            <h2 className="text-sm font-bold text-stone-900 mb-4">Ringkasan Pesanan</h2>

            <div className="flex gap-3 mb-4">
              <img
                src={template.thumbnail_url}
                alt={template.name}
                className="w-20 h-14 rounded-lg object-cover bg-stone-100"
              />
              <div>
                <p className="text-sm font-semibold text-stone-900">{template.name}</p>
                <p className="text-[11px] text-stone-500 uppercase">
                  {template.theme_config.layout} layout
                </p>
              </div>
            </div>

            <div className="border-t border-stone-100 pt-4 space-y-2 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Template Undangan Digital</span>
                <span className="font-semibold text-stone-800">
                  Rp {template.price.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>RSVP & Ucapan</span>
                <span className="text-emerald-600 font-medium">Termasuk</span>
              </div>
              <div className="flex justify-between">
                <span>Link Personal Tamu</span>
                <span className="text-emerald-600 font-medium">Termasuk</span>
              </div>
              <div className="flex justify-between">
                <span>Galeri Foto</span>
                <span className="text-emerald-600 font-medium">Termasuk</span>
              </div>
            </div>

            <div className="border-t border-stone-200 pt-4 mt-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-stone-900">Total Bayar</span>
                <span className="text-2xl font-serif font-bold text-[#947141]">
                  Rp {template.price.toLocaleString('id-ID')}
                </span>
              </div>
              <p className="text-[10px] text-stone-400 mt-1">
                Pembayaran satu kali, akses selamanya.
              </p>
            </div>
          </div>
        </div>

        {/* Payment Form */}
        <div className="lg:col-span-3 order-1 lg:order-2 space-y-6">
          {/* Payment method selection */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-stone-900 mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#947141]" />
              Pilih Metode Pembayaran
            </h2>

            <div className="grid grid-cols-2 gap-3">
              {(['bca', 'mandiri', 'bri', 'qris'] as const).map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={`p-3 rounded-xl border-2 text-left cursor-pointer transition-all ${
                    paymentMethod === method
                      ? 'border-[#947141] bg-[#947141]/5'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <p className="text-xs font-bold text-stone-900">
                    {bankDetails[method].name}
                  </p>
                  <p className="text-[10px] text-stone-500">Transfer Manual</p>
                </button>
              ))}
            </div>
          </div>

          {/* Bank details */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-stone-900 mb-3">
              Detail Transfer — {bankDetails[paymentMethod].name}
            </h2>
            <div className="bg-stone-50 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">Bank</span>
                <span className="font-semibold text-stone-800">
                  {bankDetails[paymentMethod].name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">No. Rekening</span>
                <span className="font-mono font-semibold text-stone-800">
                  {bankDetails[paymentMethod].account}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Atas Nama</span>
                <span className="font-semibold text-stone-800">
                  {bankDetails[paymentMethod].holder}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Jumlah Transfer</span>
                <span className="font-bold text-[#947141]">
                  Rp {template.price.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
            <p className="text-[10px] text-stone-400 mt-3">
              * Simulasi pembayaran — klik tombol di bawah untuk langsung melanjutkan.
            </p>
          </div>

          {/* Confirm button */}
          <button
            onClick={handlePayment}
            disabled={processing}
            className="w-full py-3.5 px-6 rounded-xl bg-[#947141] hover:bg-[#7D5E34] text-white text-sm font-bold cursor-pointer transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses Pembayaran...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Konfirmasi & Bayar Rp {template.price.toLocaleString('id-ID')}
              </>
            )}
          </button>

          <div className="flex items-start gap-2 text-[10px] text-stone-400">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              Transaksi ini aman dan terenkripsi. Setelah pembayaran dikonfirmasi, Anda akan langsung diarahkan ke editor undangan.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-[#FAF8F5]">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-amber-800 border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          <CheckoutContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

