'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/lib/auth-context';
import {
  X,
  User,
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
  return (
    <AnimatePresence>
      {isOpen && (
        <AuthModalContent
          key={defaultMode}
          onClose={onClose}
          defaultMode={defaultMode}
          isStandalonePage={false}
        />
      )}
    </AnimatePresence>
  );
}

export function AuthPortalExperience({
  defaultMode = 'login',
  onClose,
  isStandalonePage = false,
}: {
  defaultMode?: 'login' | 'register';
  onClose?: () => void;
  isStandalonePage?: boolean;
}) {
  return (
    <AuthModalContent
      key={defaultMode}
      onClose={onClose || (() => {})}
      defaultMode={defaultMode}
      isStandalonePage={isStandalonePage}
    />
  );
}

function AuthModalContent({
  onClose,
  defaultMode,
  isStandalonePage = false,
}: {
  onClose: () => void;
  defaultMode: 'login' | 'register';
  isStandalonePage?: boolean;
}) {
  const router = useRouter();
  const { loginWithEmail, registerWithEmail } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [lockSeconds, setLockSeconds] = useState(() => {
    const status = checkRateLimit();
    return status.isLocked ? status.remainingSeconds : 0;
  });
  const [attemptsRemaining, setAttemptsRemaining] = useState(() => checkRateLimit().attemptsLeft);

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

  const passwordStrength = validatePassword(password, mode === 'register');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (lockSeconds > 0) {
      setErrorMessage(`Terlalu banyak percobaan gagal. Silakan tunggu ${lockSeconds} detik.`);
      return;
    }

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
        setSuccessMessage('Akun berhasil dibuat. Mengalihkan ke dashboard...');
        setTimeout(() => {
          setLoading(false);
          onClose();
          router.push('/dashboard');
        }, 700);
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
        setSuccessMessage('Login berhasil. Mengalihkan...');
        setTimeout(() => {
          setLoading(false);
          onClose();
          if (result.user?.role === 'admin' || cleanEmail.includes('admin')) {
            router.push('/admin');
          } else {
            router.push('/dashboard');
          }
        }, 550);
      }
    } catch {
      setErrorMessage('Terjadi gangguan saat memproses login. Silakan coba lagi.');
      setLoading(false);
    }
  };

  const cardBody = (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 10 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      data-lenis-prevent
      className="bg-[#FAF7F2] shadow-2xl max-w-4xl w-full overflow-y-auto border border-[#DFD5C7] relative grid grid-cols-1 lg:grid-cols-12 max-h-[90vh]"
    >
      {/* Close Button (Modal only) */}
      {!isStandalonePage && (
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-20 w-9 h-9 bg-white/90 hover:bg-[#1A1714] text-[#1A1714] hover:text-[#FAF7F2] border border-[#DFD5C7] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Tutup modal"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* LEFT COLUMN: Editorial Atelier Visual Showcase */}
      <div className="lg:col-span-5 bg-[#1A1714] text-[#FAF7F2] relative flex flex-col justify-between p-8 sm:p-10 overflow-hidden min-h-[220px]">
        <img
          src="https://images.unsplash.com/photo-1519741497674-611481863552?w=900&auto=format&fit=crop&q=80"
          alt="MAVENA Wedding Atelier"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A1714]/85 via-[#1A1714]/75 to-[#1A1714]/95" />

        <div className="relative z-10">
          <span className="font-bodoni text-3xl font-bold tracking-[0.22em] block leading-tight text-[#FAF7F2] uppercase">
            MAVENA
          </span>
          <span className="text-[9px] uppercase tracking-[0.32em] text-[#C49E65] font-semibold mt-1 block">
            Wedding Atelier Portal
          </span>
        </div>

        <div className="relative z-10 space-y-5 my-6 lg:my-0">
          <blockquote className="font-bodoni italic text-xl sm:text-2xl text-[#FAF7F2] leading-snug">
            &ldquo;Setiap perayaan suci layak diabadikan dalam kurasi tipografi dan komposisi yang abadi.&rdquo;
          </blockquote>
          <div className="h-[1px] w-14 bg-[#C49E65]/60" />
          <p className="text-xs text-[#B8AFA3] leading-relaxed">
            Kelola daftar tamu massal, tautan personal, amplop digital, dan konfirmasi RSVP secara terpusat.
          </p>
        </div>

        <div className="relative z-10 inline-flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 text-[10px] text-[#D8D0C5] self-start">
          <ShieldCheck className="w-3.5 h-3.5 text-[#C49E65] shrink-0" />
          <span>Enkripsi SHA-256 &amp; Proteksi Anti-Brute-Force</span>
        </div>
      </div>

      {/* RIGHT COLUMN: Precision Authentication Form */}
      <div className="lg:col-span-7 p-7 sm:p-10 overflow-y-auto flex flex-col justify-between space-y-6 bg-[#FAF7F2]">
        <div className="space-y-6">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block mb-1">
              Akses Akun
            </span>
            <h2 className="font-bodoni text-2xl sm:text-3xl font-normal text-[#1A1714]">
              {mode === 'login' ? 'Selamat Datang Kembali' : 'Daftarkan Pernikahan Anda'}
            </h2>
          </div>

          {/* Shared Element Tab Switcher */}
          <div className="p-1 bg-[#EFECE6] flex items-center border border-[#E2DDD3] relative">
            {(
              [
                { id: 'login', label: 'Masuk Akun' },
                { id: 'register', label: 'Daftar Baru' },
              ] as const
            ).map((tab) => {
              const isActive = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setErrorMessage('');
                  }}
                  className={`relative flex-1 py-2.5 text-[11px] uppercase tracking-[0.16em] font-bold transition-colors z-10 cursor-pointer ${
                    isActive ? 'text-[#1A1714]' : 'text-[#6B5F52] hover:text-[#1A1714]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-[#FFFFFF] shadow-sm border border-[#E5DDD0] -z-10"
                    />
                  )}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Animated Alerts */}
          <AnimatePresence mode="wait">
            {errorMessage && (
              <motion.div
                key="error-banner"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">Autentikasi Gagal</p>
                  <p className="text-[11px] text-rose-700 mt-0.5 leading-relaxed">{errorMessage}</p>
                </div>
              </motion.div>
            )}

            {successMessage && (
              <motion.div
                key="success-banner"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">{successMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {lockSeconds > 0 && (
            <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-700 shrink-0 animate-pulse" />
              <span>
                Akses dikunci sementara demi keamanan. Tunggu <strong>{lockSeconds} detik</strong>.
              </span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-1.5 overflow-hidden"
                >
                  <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239]">
                    Nama Lengkap Kedua Mempelai *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8C6239] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="Contoh: Arya Pratama & Dinda Kirana"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-white border border-[#DFD5C7] text-xs sm:text-sm text-[#1A1714] placeholder:text-[#9E9488] focus:outline-none focus:border-[#8C6239] transition-colors"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239]">
                Alamat Email *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8C6239] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  maxLength={100}
                  placeholder="pengantin@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white border border-[#DFD5C7] text-xs sm:text-sm text-[#1A1714] placeholder:text-[#9E9488] focus:outline-none focus:border-[#8C6239] transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239]">
                  Kata Sandi *
                </label>
                {mode === 'login' && (
                  <span className="text-[11px] text-[#6B5F52] font-mono">
                    {attemptsRemaining}x percobaan
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C6239] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={64}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 bg-white border border-[#DFD5C7] text-xs sm:text-sm text-[#1A1714] placeholder:text-[#9E9488] focus:outline-none focus:border-[#8C6239] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B5F52] hover:text-[#1A1714] transition cursor-pointer"
                  title={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {mode === 'register' && password.length > 0 && (
                <div className="pt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#6B5F52]">Kekuatan Sandi:</span>
                    <span className="font-bold text-[#1A1714]">{passwordStrength.label}</span>
                  </div>
                  <div className="w-full h-1 bg-[#E5DDD0] overflow-hidden flex gap-1">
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

            <motion.button
              type="submit"
              disabled={loading || lockSeconds > 0}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              className="w-full py-3.5 px-5 bg-[#8C6239] hover:bg-[#724E2C] text-white font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : mode === 'login' ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Masuk ke Akun</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              ) : (
                <>
                  <span>Buat Akun Pengantin</span>
                  <ArrowRight className="w-4 h-4 ml-0.5" />
                </>
              )}
            </motion.button>
          </form>
        </div>
      </div>
    </motion.div>
  );

  if (isStandalonePage) {
    return (
      <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 sm:p-8 bg-[#FAF7F2]">
        {cardBody}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1714]/75 backdrop-blur-md"
    >
      {cardBody}
    </motion.div>
  );
}
