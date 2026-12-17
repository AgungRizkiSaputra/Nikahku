'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { useAuth } from '@/lib/auth-context';
import { Template } from '@/types';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { ShieldCheck, CreditCard, ArrowLeft, CheckCircle, Loader2, Copy, Check, Upload, X } from 'lucide-react';
import Link from 'next/link';
import { sanitizeInput } from '@/lib/auth-security';

export const dynamic = 'force-dynamic';

const SEABANK_ACCOUNT = '901172632743';
const SEABANK_HOLDER = 'MAVENA Digital Atelier';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, role } = useAuth();

  const templateId = searchParams?.get('templateId') || '';
  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    setErrorMsg('');
    setProofFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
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

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template || !user) return;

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

    try {
      await storageAdapter.createPayment({
        invitation_id: '',
        user_id: user.id,
        template_id: template.id,
        amount: template.price,
        currency: 'IDR',
        provider: 'manual',
        status: 'pending',
        sender_name: cleanSender,
        proof_url: proofUrl,
      });

      await storageAdapter.addSecurityLog({
        event: 'PAYMENT_SUBMITTED',
        actor_email: user.email,
        severity: 'info',
        details: `Customer mengirim bukti transfer SeaBank (${SEABANK_ACCOUNT}) atas nama "${cleanSender}" sejumlah Rp ${template.price.toLocaleString('id-ID')}.`,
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
            </div>

            <div className="border-t border-[#E5DDD0] pt-4">
              <div className="flex justify-between items-center">
                <span className="text-xs uppercase tracking-[0.14em] font-bold text-[#1A1714]">
                  Total Transfer
                </span>
                <span className="text-2xl font-bodoni font-bold text-[#8C6239]">
                  Rp {template.price.toLocaleString('id-ID')}
                </span>
              </div>
              <p className="text-[10px] text-[#6B5F52] mt-1">
                Sekali bayar. Template terkunci permanen untuk undangan ini.
              </p>
            </div>
          </div>
        </div>

        {/* SeaBank Transfer Instructions & Confirmation */}
        <form onSubmit={handlePayment} className="lg:col-span-3 order-1 lg:order-2 space-y-6">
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
                <span className="text-[#6B5F52]">Nominal Transfer</span>
                <span className="font-bold text-[#8C6239] text-base">
                  Rp {template.price.toLocaleString('id-ID')}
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
                Setelah bukti transfer dikirim, transaksi berstatus <strong>Menunggu Verifikasi Admin</strong>. Begitu Admin mengonfirmasi dana masuk ke SeaBank <strong>{SEABANK_ACCOUNT}</strong>, Anda dapat langsung membuat undangan di Dashboard.
              </span>
            </div>
          </div>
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
