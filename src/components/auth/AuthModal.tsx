'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  X,
  Sparkles,
  Shield,
  User,
  Heart,
  ArrowRight,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { UserRole } from '@/types';
import {
  sanitizeInput,
  validateEmail,
  validatePassword,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
} from '@/lib/auth-security';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
}

export default function AuthModal({ isOpen, onClose, defaultMode = 'login' }: AuthModalProps) {
  const router = useRouter();
  const { loginAs, loginWithEmail, registerWithEmail } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Anti-Brute-Force Rate Limiting State
  const [lockSeconds, setLockSeconds] = useState(0);
  const [attemptsRemaining, setAttemptsRemaining] = useState(5);

  // Quick Demo drawer toggle
  const [showDemoDrawer, setShowDemoDrawer] = useState(false);

  // Sync mode with prop
  useEffect(() => {
    setMode(defaultMode);
    setErrorMessage('');
    setSuccessMessage('');
  }, [defaultMode, isOpen]);

  // Rate limit check on modal open
  useEffect(() => {
    if (isOpen) {
      const status = checkRateLimit();
      if (status.isLocked) {
        setLockSeconds(status.remainingSeconds);
      }
      setAttemptsRemaining(status.attemptsLeft);
    }
  }, [isOpen]);

  // Countdown timer for rate limit lock
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          resetRateLimit();
          setAttemptsRemaining(5);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  if (!isOpen) return null;

  // Real-time password strength validation
  const passwordStrength = validatePassword(password, mode === 'register');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    // Check rate limit
    if (lockSeconds > 0) {
      setErrorMessage(`Terlalu banyak percobaan gagal. Silakan tunggu ${lockSeconds} detik.`);
      return;
    }

    // 1. Sanitize & validate inputs
    const cleanEmail = sanitizeInput(email, 100).toLowerCase().trim();
    const emailValidation = validateEmail(cleanEmail);
    if (!emailValidation.isValid) {
      setErrorMessage(emailValidation.error || 'Format email tidak valid.');
      return;
    }

    if (!password) {
      setErrorMessage('Kata sandi wajib diisi.');
      return;
    }

    if (mode === 'register') {
      const cleanName = sanitizeInput(fullName, 80);
      if (!cleanName || cleanName.length < 2) {
        setErrorMessage('Nama lengkap pasangan minimal 2 karakter.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Kata sandi untuk pendaftaran minimal 6 karakter.');
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        const cleanName = sanitizeInput(fullName, 80);
        const result = await registerWithEmail(cleanName, cleanEmail, password);

        if (!result.success) {
          setErrorMessage(result.error || 'Pendaftaran gagal.');
          setLoading(false);
          return;
        }

        resetRateLimit();
        setSuccessMessage('Akun berhasil dibuat! Mengalihkan ke dashboard...');
        setTimeout(() => {
          setLoading(false);
          onClose();
          router.push('/dashboard');
        }, 800);
      } else {
        const result = await loginWithEmail(cleanEmail, password);

        if (!result.success) {
          const rateStatus = recordFailedAttempt();
          if (rateStatus.isLocked) {
            setLockSeconds(rateStatus.remainingSeconds);
            setErrorMessage(`Percobaan gagal 5x. Akses dikunci selama ${rateStatus.remainingSeconds} detik.`);
          } else {
            setAttemptsRemaining(rateStatus.attemptsLeft);
            setErrorMessage(
              `${result.error || 'Email atau kata sandi salah.'} (${rateStatus.attemptsLeft} percobaan tersisa)`
            );
          }
          setLoading(false);
          return;
        }

        resetRateLimit();
        setSuccessMessage('Login berhasil! Mengalihkan...');
        setTimeout(() => {
          setLoading(false);
          onClose();
          if (result.user?.role === 'admin' || cleanEmail.includes('admin')) {
            router.push('/admin');
          } else {
            router.push('/dashboard');
          }
        }, 600);
      }
    } catch {
      setErrorMessage('Terjadi gangguan saat memproses login. Silakan coba lagi.');
      setLoading(false);
    }
  };

  const handleQuickRole = async (targetRole: UserRole) => {
    setLoading(true);
    setErrorMessage('');
    await loginAs(targetRole);
    setLoading(false);
    onClose();
    if (targetRole === 'admin') {
      router.push('/admin');
    } else if (targetRole === 'customer') {
      router.push('/dashboard');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-md animate-fadeIn">
      {/* Modal Dialog */}
      <div className="bg-[#FAF8F5] rounded-[28px] shadow-2xl max-w-[440px] w-full overflow-hidden border border-[#E8E2D7] relative flex flex-col max-h-[92vh]">
        
        {/* Luxury Obsidian Gold Header */}
        <div className="bg-gradient-to-br from-[#181B19] via-[#212421] to-[#141614] text-white p-7 relative shrink-0 border-b border-[#313630]">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Monogram Crest & Brand */}
          <div className="flex items-center gap-3.5 mb-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#C49E65] to-[#8C6D3B] p-[1.5px] shadow-lg shadow-[#8C6D3B]/20">
              <div className="w-full h-full bg-[#181B19] rounded-[14px] flex items-center justify-center">
                <Heart className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
              </div>
            </div>
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight block leading-tight text-[#FAF7F2]">
                NikahKu Digital
              </span>
              <span className="text-[10px] uppercase font-mono tracking-[0.2em] text-[#C49E65]">
                Luxury Wedding Portal
              </span>
            </div>
          </div>

          <p className="text-xs text-stone-300 leading-relaxed font-sans max-w-sm mt-1">
            {mode === 'login'
              ? 'Akses akun Anda untuk mengelola tamu, amplop digital, dan pantau RSVP.'
              : 'Daftarkan pernikahan sakral Anda dengan estetika undangan digital berkelas.'}
          </p>

          {/* Security Assurance Badge */}
          <div className="inline-flex items-center gap-1.5 mt-3 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] text-stone-300">
            <ShieldCheck className="w-3 h-3 text-[#D4AF37]" />
            <span>Enkripsi Aman SHA-256 &amp; Proteksi Anti-Injeksi</span>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Aesthetic Segmented Tab Switcher */}
          <div className="p-1 bg-[#EFECE6] rounded-2xl flex items-center border border-[#E2DDD3]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#181B19] shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#181B19] shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Daftar Pengantin Baru
            </button>
          </div>

          {/* Error Alert Box */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">Terjadi Kesalahan</p>
                <p className="text-[11px] text-rose-700 mt-0.5 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Success Alert Box */}
          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {/* Rate Limit Lock Alert */}
          {lockSeconds > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-700 shrink-0 animate-pulse" />
              <span>
                Akses formulir dikunci sementara demi keamanan. Tunggu <strong>{lockSeconds} detik</strong>.
              </span>
            </div>
          )}

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-800">
                  Nama Lengkap Kedua Mempelai *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Contoh: Arya Pratama & Dinda Kirana"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#D8D2C5] text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#947141]/30 focus:border-[#947141] transition-all"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-800">
                Alamat Email Resmi *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  maxLength={100}
                  placeholder="pengantin@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#D8D2C5] text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#947141]/30 focus:border-[#947141] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-stone-800">
                  Kata Sandi *
                </label>
                {mode === 'login' && (
                  <span className="text-[11px] text-stone-500 font-mono">
                    Tersisa {attemptsRemaining}x coba
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={64}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-white border border-[#D8D2C5] text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#947141]/30 focus:border-[#947141] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition cursor-pointer"
                  title={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength meter during register */}
              {mode === 'register' && password.length > 0 && (
                <div className="pt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-stone-500">Kekuatan Sandi:</span>
                    <span className="font-bold text-stone-700">{passwordStrength.label}</span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden flex gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-full flex-1 transition-all duration-300 ${
                          passwordStrength.score >= step ? passwordStrength.color : 'bg-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || lockSeconds > 0}
              className="w-full py-3 px-4 rounded-xl bg-[#947141] hover:bg-[#7D5E34] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-[#947141]/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Memverifikasi Keamanan...</span>
                </>
              ) : mode === 'login' ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Masuk Aman ke Akun</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  <span>Buat Akun Calon Pengantin</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Login Collapsible Section */}
          <div className="pt-2 border-t border-[#E8E2D7]">
            <button
              type="button"
              onClick={() => setShowDemoDrawer(!showDemoDrawer)}
              className="w-full text-center text-[11px] text-[#947141] font-semibold hover:underline flex items-center justify-center gap-1 cursor-pointer py-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C49E65]" />
              <span>{showDemoDrawer ? 'Tutup Akses Cepat Demo' : 'Akses Cepat Pengujian (1-Click Demo)'}</span>
            </button>

            {showDemoDrawer && (
              <div className="mt-2.5 p-3.5 rounded-2xl bg-[#F4F0E8] border border-[#E2DDD3] space-y-2.5 animate-fadeIn">
                <p className="text-[11px] text-stone-600 text-center">
                  Pilih peran langsung untuk mencoba sistem tanpa perlu mengetik manual:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickRole('customer')}
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-white border border-amber-200 hover:border-amber-400 hover:shadow-sm text-stone-800 text-xs font-semibold transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-700 mb-1" />
                    <span>Customer</span>
                    <span className="text-[9px] text-stone-400 font-normal">Pengantin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickRole('admin')}
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-white border border-purple-200 hover:border-purple-400 hover:shadow-sm text-stone-800 text-xs font-semibold transition cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-purple-700 mb-1" />
                    <span>Admin</span>
                    <span className="text-[9px] text-stone-400 font-normal">Super Panel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickRole('guest')}
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-white border border-stone-200 hover:border-stone-400 hover:shadow-sm text-stone-800 text-xs font-semibold transition cursor-pointer"
                  >
                    <User className="w-4 h-4 text-stone-600 mb-1" />
                    <span>Guest</span>
                    <span className="text-[9px] text-stone-400 font-normal">Tamu Umum</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
