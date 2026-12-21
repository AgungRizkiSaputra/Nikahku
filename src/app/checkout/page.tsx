'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { useAuth } from '@/lib/auth-context';
import { Template } from '@/types';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { ShieldCheck, CreditCard, ArrowLeft, CheckCircle, Loader2, Copy, Check, Upload, X, QrCode, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { sanitizeInput } from '@/lib/auth-security';

export const dynamic = 'force-dynamic';

const SEABANK_ACCOUNT = '901172632743';
const SEABANK_HOLDER = 'MAVENA Digital Atelier';

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

async function computeFileSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadMidtransSnapScript(isProduction: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.snap) return resolve(true);
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '';
    if (!clientKey) return resolve(false);

    const existing = document.getElementById('midtrans-snap-script');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.snap)));
      return;
    }

    const script = document.createElement('script');
    script.id = 'midtrans-snap-script';
    script.src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, role } = useAuth();

  const templateId = searchParams?.get('templateId') || '';
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'midtrans' | 'seabank'>(
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ? 'midtrans' : 'seabank'
  );
  const [uniqueCode] = useState<number>(() => Math.floor(101 + Math.random() * 898));
  const [senderName, setSenderName] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofHash, setProofHash] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [gatewayNotice, setGatewayNotice] = useState('');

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

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(SEABANK_ACCOUNT);
    setCopiedAcc(true);
    setTimeout(() => setCopiedAcc(false), 2000);
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg('Format bukti transfer harus berupa gambar JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran file bukti transfer maksimal 5MB.');
      return;
    }

    // OWASP A04: Compute SHA-256 hash & block duplicate proof reuse
    const fileHash = await computeFileSha256(file);
    const existingPayments = await storageAdapter.getPayments();
    const duplicate = existingPayments.find((p) => p.proof_hash && p.proof_hash === fileHash);
    if (duplicate) {
      setErrorMsg(
        'Gambar bukti transfer ini sudah pernah digunakan pada transaksi lain. Mohon unggah bukti transfer terbaru.'
      );
      return;
    }

    setErrorMsg('');
    setProofHash(fileHash);
    setProofFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (img.width < 120 || img.height < 120) {
          setErrorMsg('Resolusi gambar terlalu kecil. Unggah tangkapan layar bukti transfer yang jelas.');
          setProofUrl('');
          setProofHash('');
          setProofFileName('');
          return;
        }
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setProofUrl(canvas.toDataURL('image/jpeg', 0.78));
        } else {
          setProofUrl(String(reader.result || ''));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const notifyAdminTelegram = async (payload: {
    paymentId: string;
    senderName: string;
    amount: number;
    provider: string;
    status: string;
    proofUrl?: string;
  }) => {
    try {
      await fetch('/api/notify/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          userEmail: user?.email,
          templateName: template?.name,
        }),
      });
    } catch {
      // Non-blocking notification
    }
  };

  const handleMidtransCheckout = async () => {
    if (!template || !user) return;
    setErrorMsg('');
    setGatewayNotice('');
    setProcessing(true);

    try {
      const orderId = `MVN-${Date.now()}`;
      const res = await fetch('/api/payment/midtrans/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          amount: template.price,
          customerName: user.full_name || user.email,
          customerEmail: user.email,
          templateName: template.name,
        }),
      });
      const data = (await res.json()) as {
        configured?: boolean;
        token?: string;
        redirect_url?: string;
        isProduction?: boolean;
        message?: string;
        error?: string;
      };

      if (!data.configured) {
        setGatewayNotice(
          'Midtrans Sandbox belum diaktifkan di .env.local (MIDTRANS_SERVER_KEY). Silakan isi kunci Sandbox gratis dari dashboard.midtrans.com atau gunakan metode Transfer SeaBank.'
        );
        setProcessing(false);
        return;
      }

      if (data.error || !data.token) {
        setErrorMsg(data.error || 'Gagal memulai pembayaran Midtrans.');
        setProcessing(false);
        return;
      }

      const snapLoaded = await loadMidtransSnapScript(Boolean(data.isProduction));
      if (snapLoaded && window.snap) {
        let finalized = false;
        let pollTimer: ReturnType<typeof setInterval> | null = null;

        const stopPolling = () => {
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
        };

        const finalizeSettledOrder = async () => {
          if (finalized) return;
          finalized = true;
          stopPolling();

          const created = await storageAdapter.createPayment({
            invitation_id: '',
            user_id: user.id,
            template_id: template.id,
            amount: template.price,
            currency: 'IDR',
            provider: 'midtrans',
            status: 'settled',
            sender_name: user.full_name || user.email,
            gateway_order_id: orderId,
          });
          await storageAdapter.addSecurityLog({
            event: 'PAYMENT_SETTLED_GATEWAY',
            actor_email: user.email,
            severity: 'info',
            details: `Pembayaran otomatis Midtrans (${orderId}) untuk ${template.name} berhasil diverifikasi.`,
          });
          await notifyAdminTelegram({
            paymentId: created.id,
            senderName: user.full_name || user.email,
            amount: template.price,
            provider: 'midtrans',
            status: 'settled',
          });
          router.push('/dashboard');
        };

        // Auto-poll Midtrans status every 3s while VA/QRIS popup is open so user doesn't get stuck on Check status
        pollTimer = setInterval(async () => {
          if (finalized) return;
          try {
            const statusRes = await fetch(
              `/api/payment/midtrans/status?orderId=${encodeURIComponent(orderId)}`
            );
            const statusJson = (await statusRes.json()) as { status?: string };
            if (statusJson.status === 'settled') {
              await finalizeSettledOrder();
            } else if (statusJson.status === 'cancelled') {
              stopPolling();
            }
          } catch {
            // ignore transient poll error
          }
        }, 3000);

        window.snap.pay(data.token, {
          onSuccess: async () => {
            await finalizeSettledOrder();
          },
          onPending: async () => {
            if (finalized) return;
            stopPolling();
            await storageAdapter.createPayment({
              invitation_id: '',
              user_id: user.id,
              template_id: template.id,
              amount: template.price,
              currency: 'IDR',
              provider: 'midtrans',
              status: 'pending',
              sender_name: user.full_name || user.email,
              gateway_order_id: orderId,
            });
            // Do NOT send Telegram "MENUNGGU KONFIRMASI" for Midtrans; Telegram notifies once settled
            router.push('/dashboard');
          },
          onError: () => {
            stopPolling();
            setErrorMsg('Pembayaran Midtrans gagal diproses. Silakan coba lagi.');
            setProcessing(false);
          },
          onClose: () => {
            stopPolling();
            setProcessing(false);
          },
        });
      } else if (data.redirect_url) {
        window.location.href = data.redirect_url;
      } else {
        setErrorMsg('Snap Midtrans tidak dapat dimuat. Pastikan NEXT_PUBLIC_MIDTRANS_CLIENT_KEY sudah diisi.');
        setProcessing(false);
      }
    } catch (err) {
      console.error('Midtrans checkout error:', err);
      setErrorMsg('Terjadi kesalahan saat menghubungi Midtrans.');
      setProcessing(false);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template || !user) return;

    if (paymentMethod === 'midtrans') {
      await handleMidtransCheckout();
      return;
    }

    const cleanSender = sanitizeInput(senderName, 80);
    if (!cleanSender) {
      setErrorMsg('Mohon masukkan nama pemilik rekening pengirim untuk verifikasi mutasi.');
      return;
    }
    if (!proofUrl) {
      setErrorMsg('Mohon unggah foto atau tangkapan layar bukti transfer terlebih dahulu.');
      return;
    }

    setErrorMsg('');
    setProcessing(true);

    const totalTransfer = template.price + uniqueCode;

    try {
      const created = await storageAdapter.createPayment({
        invitation_id: '',
        user_id: user.id,
        template_id: template.id,
        amount: totalTransfer,
        unique_code: uniqueCode,
        currency: 'IDR',
        provider: 'manual',
        status: 'pending',
        sender_name: cleanSender,
        proof_url: proofUrl,
        proof_hash: proofHash,
      });

      await storageAdapter.addSecurityLog({
        event: 'PAYMENT_SUBMITTED',
        actor_email: user.email,
        severity: 'info',
        details: `Customer mengirim bukti transfer SeaBank (${SEABANK_ACCOUNT}) atas nama "${cleanSender}" sejumlah Rp ${totalTransfer.toLocaleString('id-ID')}.`,
      });

      await notifyAdminTelegram({
        paymentId: created.id,
        senderName: cleanSender,
        amount: totalTransfer,
        provider: 'manual (SeaBank)',
        status: 'pending',
        proofUrl,
      });

      router.push('/dashboard');
    } catch (err) {
      console.error('Payment error:', err);
      setErrorMsg('Gagal mencatat konfirmasi pembayaran. Silakan coba lagi.');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#8C6239] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-[#6B5F52] text-sm">Template tidak ditemukan.</p>
        <Link
          href="/templates"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A1714] text-[#FAF7F2] text-xs uppercase tracking-[0.14em] font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Koleksi
        </Link>
      </div>
    );
  }

  if (!user || role === 'guest') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-[#6B5F52] text-sm">
          Silakan masuk terlebih dahulu untuk melanjutkan pembayaran.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8C6239] text-white text-xs uppercase tracking-[0.14em] font-semibold"
        >
          Masuk ke Akun
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/templates"
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#6B5F52] hover:text-[#1A1714] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Kembali ke Koleksi
      </Link>

      <div className="mb-8">
        <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block mb-1">
          MAVENA Checkout
        </span>
        <h1 className="text-3xl sm:text-4xl font-bodoni font-normal text-[#1A1714]">
          Pembayaran &amp; Aktivasi Edisi
        </h1>
        <p className="text-xs sm:text-sm text-[#6B5F52] mt-1">
          Template yang Anda pilih akan dikunci khusus untuk undangan Anda setelah proses checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Order Summary */}
        <div className="lg:col-span-2 order-2 lg:order-1">
          <div className="bg-white border border-[#DFD5C7] p-6 sticky top-24 space-y-5">
            <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-[#1A1714] pb-3 border-b border-[#E5DDD0]">
              Ringkasan Pesanan
            </h2>

            <div className="flex gap-3.5">
              <img
                src={template.thumbnail_url}
                alt={template.name}
                className="w-20 h-14 object-cover bg-[#F2EEE7] border border-[#E5DDD0]"
              />
              <div>
                <p className="text-base font-bodoni font-bold text-[#1A1714]">{template.name}</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#8C6239] font-semibold">
                  {template.theme_config.layout} Edition
                </p>
              </div>
            </div>

            <div className="border-t border-[#E5DDD0] pt-4 space-y-2.5 text-xs text-[#4A4239]">
              <div className="flex justify-between">
                <span>Edisi Undangan Digital</span>
                <span className="font-semibold text-[#1A1714]">
                  Rp {template.price.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Generator Tamu Massal &amp; RSVP</span>
                <span className="text-emerald-700 font-medium">Termasuk</span>
              </div>
              <div className="flex justify-between">
                <span>Buku Doa &amp; Amplop Digital</span>
                <span className="text-emerald-700 font-medium">Termasuk</span>
              </div>
              {paymentMethod === 'seabank' && (
                <div className="flex justify-between">
                  <span>Kode Unik Verifikasi Mutasi</span>
                  <span className="font-mono font-semibold text-[#8C6239]">+ Rp {uniqueCode}</span>
                </div>
              )}
            </div>

            <div className="border-t border-[#E5DDD0] pt-4">
              <div className="flex justify-between items-center">
                <span className="text-xs uppercase tracking-[0.14em] font-bold text-[#1A1714]">
                  Total Transfer
                </span>
                <span className="text-2xl font-bodoni font-bold text-[#8C6239]">
                  Rp {(paymentMethod === 'seabank' ? template.price + uniqueCode : template.price).toLocaleString('id-ID')}
                </span>
              </div>
              <p className="text-[10px] text-[#6B5F52] mt-1">
                Sekali bayar. Template terkunci permanen untuk undangan ini.
              </p>
            </div>
          </div>
        </div>

        {/* Payment Method Tabs & Instructions */}
        <form onSubmit={handlePayment} className="lg:col-span-3 order-1 lg:order-2 space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod('midtrans');
                setErrorMsg('');
                setGatewayNotice('');
              }}
              className={`p-4 border text-left transition-colors cursor-pointer ${
                paymentMethod === 'midtrans'
                  ? 'bg-[#1A1714] text-[#FAF7F2] border-[#1A1714]'
                  : 'bg-white text-[#1A1714] border-[#DFD5C7] hover:border-[#8C6239]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em]">
                <QrCode className="w-4 h-4 text-[#C49E65]" />
                <span>QRIS / VA Otomatis</span>
              </div>
              <p className={`text-[11px] mt-1 ${paymentMethod === 'midtrans' ? 'text-[#B8AFA3]' : 'text-[#6B5F52]'}`}>
                Instan via Midtrans, tanpa unggah bukti TF
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod('seabank');
                setErrorMsg('');
                setGatewayNotice('');
              }}
              className={`p-4 border text-left transition-colors cursor-pointer ${
                paymentMethod === 'seabank'
                  ? 'bg-[#1A1714] text-[#FAF7F2] border-[#1A1714]'
                  : 'bg-white text-[#1A1714] border-[#DFD5C7] hover:border-[#8C6239]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em]">
                <CreditCard className="w-4 h-4 text-[#C49E65]" />
                <span>Transfer SeaBank</span>
              </div>
              <p className={`text-[11px] mt-1 ${paymentMethod === 'seabank' ? 'text-[#B8AFA3]' : 'text-[#6B5F52]'}`}>
                Kode unik + bukti TF (Verifikasi Admin)
              </p>
            </button>
          </div>

          {paymentMethod === 'midtrans' ? (
            <div className="bg-white border border-[#DFD5C7] p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#E5DDD0]">
                <h2 className="text-sm font-bold text-[#1A1714] flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#8C6239]" />
                  <span>Pembayaran Otomatis — Midtrans (QRIS &amp; Virtual Account)</span>
                </h2>
                <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-[10px] uppercase tracking-[0.14em] font-bold text-emerald-800">
                  Otomatis Lunas
                </span>
              </div>

              <div className="bg-[#FAF7F2] border border-[#E5DDD0] p-5 space-y-2.5 text-xs text-[#4A4239]">
                <p className="font-semibold text-[#1A1714]">Keunggulan Pembayaran Otomatis:</p>
                <ul className="space-y-1.5 list-disc list-inside">
                  <li>Mendukung QRIS (GoPay, OVO, DANA, ShopeePay, Mobile Banking) &amp; Virtual Account Bank.</li>
                  <li>Tidak perlu mengunggah bukti transfer atau menunggu konfirmasi manual.</li>
                  <li>Begitu pembayaran berhasil, undangan langsung aktif dan notifikasi otomatis terkirim ke Telegram Admin.</li>
                </ul>
              </div>

              {gatewayNotice && (
                <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>{gatewayNotice}</span>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={processing}
                className="w-full py-4 px-6 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs uppercase tracking-[0.18em] font-bold cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Membuka Gerbang Pembayaran...</span>
                  </>
                ) : (
                  <>
                    <QrCode className="w-4 h-4" />
                    <span>Bayar Instan Rp {template.price.toLocaleString('id-ID')}</span>
                  </>
                )}
              </button>
            </div>
          ) : (
          <div className="bg-white border border-[#DFD5C7] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5DDD0]">
              <h2 className="text-sm font-bold text-[#1A1714] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#8C6239]" />
                <span>Transfer Bank Resmi — SeaBank</span>
              </h2>
              <span className="px-2.5 py-1 bg-[#FAF7F2] border border-[#E5DDD0] text-[10px] uppercase tracking-[0.14em] font-bold text-[#8C6239]">
                Verifikasi Admin
              </span>
            </div>

            <div className="bg-[#FAF7F2] border border-[#E5DDD0] p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#6B5F52]">Bank Tujuan</span>
                <span className="font-bold text-[#1A1714] text-sm">SeaBank Indonesia</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#6B5F52]">No. Rekening</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#1A1714] text-base tracking-wider">
                    {SEABANK_ACCOUNT}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="px-2.5 py-1 bg-[#1A1714] hover:bg-[#8C6239] text-white text-[10px] uppercase tracking-[0.12em] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedAcc ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedAcc ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#6B5F52]">Atas Nama</span>
                <span className="font-semibold text-[#1A1714]">{SEABANK_HOLDER}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#E5DDD0]">
                <span className="text-[#6B5F52]">Nominal Transfer (termasuk kode unik +{uniqueCode})</span>
                <span className="font-bold text-[#8C6239] text-base">
                  Rp {(template.price + uniqueCode).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                Nama Pemilik Rekening Pengirim *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Arya Pratama (untuk pencocokan mutasi SeaBank)"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-[#DFD5C7] text-xs sm:text-sm text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                Unggah Bukti Transfer (JPG / PNG / WEBP) *
              </label>

              {!proofUrl ? (
                <label className="flex flex-col items-center justify-center p-6 border border-dashed border-[#DFD5C7] bg-[#FAF7F2] hover:border-[#8C6239] transition-colors cursor-pointer text-center space-y-2">
                  <Upload className="w-5 h-5 text-[#8C6239]" />
                  <div>
                    <span className="text-xs font-semibold text-[#1A1714] block">
                      Klik untuk memilih foto struk / screenshot transfer
                    </span>
                    <span className="text-[11px] text-[#6B5F52]">Maksimal 5MB</span>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProofUpload}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="p-3 bg-[#FAF7F2] border border-[#DFD5C7] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1A1714] truncate">{proofFileName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setProofUrl('');
                        setProofHash('');
                        setProofFileName('');
                      }}
                      className="inline-flex items-center gap-1 text-rose-700 hover:underline text-[11px] font-semibold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Ganti Foto
                    </button>
                  </div>
                  <div className="max-h-64 overflow-hidden bg-white border border-[#E5DDD0] flex justify-center">
                    <img src={proofUrl} alt="Bukti Transfer" className="max-h-64 object-contain" />
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full py-4 px-6 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs uppercase tracking-[0.18em] font-bold cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mencatat Konfirmasi...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Saya Sudah Transfer &amp; Kirim Bukti</span>
                </>
              )}
            </button>

            <div className="flex items-start gap-2.5 text-[11px] text-[#6B5F52] pt-1">
              <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                Setelah bukti transfer dikirim, transaksi berstatus <strong>Menunggu Verifikasi Admin</strong> dan notifikasi langsung dikirim ke Telegram Admin. Begitu Admin mengonfirmasi dana masuk ke SeaBank <strong>{SEABANK_ACCOUNT}</strong>, Anda dapat langsung membuat undangan di Dashboard.
              </span>
            </div>
          </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-[#FAF7F2]">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-[#8C6239] border-t-transparent rounded-full animate-spin" />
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
