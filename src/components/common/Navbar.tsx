'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/lib/auth-context';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { Menu, X, Plus, LogOut, ChevronDown, Shield } from 'lucide-react';
import AuthModal from '../auth/AuthModal';

export default function Navbar() {
  const pathname = usePathname();
  const { user, role, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [hasInvitation, setHasInvitation] = useState(false);

  useEffect(() => {
    async function checkInvitation() {
      if (user && role === 'customer') {
        try {
          const invitations = await storageAdapter.getInvitations(user.id, 'customer');
          setHasInvitation(invitations.length > 0);
        } catch {
          setHasInvitation(false);
        }
      } else {
        setHasInvitation(false);
      }
    }
    checkInvitation();

    const handleInvChange = () => {
      checkInvitation();
    };

    window.addEventListener('invitation-changed', handleInvChange);
    return () => {
      window.removeEventListener('invitation-changed', handleInvChange);
    };
  }, [user, role]);

  const openAuth = (mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E2DDD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Wordmark */}
          <Link href="/" className="flex flex-col">
            <span className="font-bodoni text-2xl sm:text-3xl font-bold tracking-[0.22em] text-[#1A1714] leading-none uppercase">
              MAVENA
            </span>
            <span className="text-[9px] uppercase tracking-[0.3em] text-[#8C6239] mt-1 font-semibold">
              Wedding Atelier
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {[
              { href: '/', label: 'Beranda', match: pathname === '/' },
              { href: '/templates', label: 'Koleksi', match: pathname.startsWith('/templates') },
              { href: '/#features', label: 'Keunggulan', match: false },
              { href: '/#how-it-works', label: 'Alur', match: false },
              { href: '/#faq', label: 'Pertanyaan', match: false },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-2 text-xs uppercase tracking-[0.15em] font-medium transition-colors ${
                  item.match ? 'text-[#8C6239]' : 'text-[#4A4239] hover:text-[#8C6239]'
                }`}
              >
                {item.label}
                {item.match && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#8C6239]"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {role === 'admin' ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1A1714] text-[#FAF7F2] text-[11px] uppercase tracking-[0.15em] font-semibold hover:bg-[#8C6239] transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Admin Panel</span>
                </Link>
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-2 px-3 py-2.5 border border-[#DFD5C7] bg-[#FFFFFF] text-xs font-medium text-[#1A1714] cursor-pointer"
                  >
                    <span>Admin</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6B5F52]" />
                  </button>
                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white shadow-lg border border-[#E2DDD3] py-1.5 z-50">
                      <div className="px-3.5 py-2.5 border-b border-[#E2DDD3]">
                        <p className="text-xs font-semibold text-[#1A1714]">{user?.full_name}</p>
                        <p className="text-[11px] text-[#6B5F52] truncate">{user?.email}</p>
                      </div>
                      <Link
                        href="/admin"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-3.5 py-2 text-xs text-[#4A4239] hover:bg-[#FAF7F2]"
                      >
                        Atelier Control
                      </Link>
                      <button
                        onClick={() => {
                          logout();
                          setProfileDropdownOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : role === 'customer' ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="text-xs uppercase tracking-[0.12em] font-semibold text-[#1A1714] hover:text-[#8C6239] px-3 py-2 transition-colors"
                >
                  Dashboard Saya
                </Link>
                {!hasInvitation && (
                  <Link
                    href="/templates"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.15em] font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat Undangan</span>
                  </Link>
                )}
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-2 px-3.5 py-2.5 border border-[#DFD5C7] bg-[#FFFFFF] text-xs font-medium text-[#1A1714] cursor-pointer"
                  >
                    <span className="truncate max-w-[110px]">{user?.full_name?.split(' ')[0]}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6B5F52]" />
                  </button>
                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white shadow-lg border border-[#E2DDD3] py-1.5 z-50">
                      <div className="px-3.5 py-2.5 border-b border-[#E2DDD3]">
                        <p className="text-xs font-semibold text-[#1A1714] truncate">{user?.full_name}</p>
                        <p className="text-[11px] text-[#6B5F52] truncate">{user?.email}</p>
                      </div>
                      <Link
                        href="/dashboard"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-3.5 py-2 text-xs text-[#4A4239] hover:bg-[#FAF7F2]"
                      >
                        Kelola Undangan
                      </Link>
                      <button
                        onClick={() => {
                          logout();
                          setProfileDropdownOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => openAuth('login')}
                  className="text-xs uppercase tracking-[0.15em] font-semibold text-[#1A1714] hover:text-[#8C6239] px-3 py-2 cursor-pointer transition-colors"
                >
                  Masuk
                </button>
                <button
                  onClick={() => openAuth('register')}
                  className="px-5 py-2.5 bg-[#1A1714] hover:bg-[#8C6239] text-[#FAF7F2] text-[11px] uppercase tracking-[0.15em] font-semibold cursor-pointer transition-colors"
                >
                  Daftar
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#1A1714] hover:bg-[#F2EEE7] cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden bg-[#FAF7F2] border-t border-[#E2DDD3] px-4 pt-3 pb-6 space-y-3"
            >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-xs uppercase tracking-[0.15em] font-medium text-[#1A1714]"
            >
              Beranda
            </Link>
            <Link
              href="/templates"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-xs uppercase tracking-[0.15em] font-medium text-[#1A1714]"
            >
              Koleksi
            </Link>
            <Link
              href="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-xs uppercase tracking-[0.15em] font-medium text-[#1A1714]"
            >
              Keunggulan
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-xs uppercase tracking-[0.15em] font-medium text-[#1A1714]"
            >
              Alur
            </Link>

            <div className="pt-3 border-t border-[#E2DDD3] flex flex-col gap-2">
              {role === 'admin' ? (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 px-4 bg-[#1A1714] text-white text-center text-xs uppercase tracking-[0.15em] font-semibold"
                >
                  Admin Panel
                </Link>
              ) : role === 'customer' ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 px-4 border border-[#DFD5C7] bg-white text-[#1A1714] text-center text-xs font-semibold"
                  >
                    Dashboard Saya
                  </Link>
                  {!hasInvitation && (
                    <Link
                      href="/templates"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 px-4 bg-[#8C6239] text-white text-center text-xs font-semibold"
                    >
                      Buat Undangan Baru
                    </Link>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => openAuth('login')}
                    className="py-2.5 px-4 border border-[#DFD5C7] bg-white text-[#1A1714] text-xs font-semibold cursor-pointer"
                  >
                    Masuk
                  </button>
                  <button
                    onClick={() => openAuth('register')}
                    className="py-2.5 px-4 bg-[#1A1714] text-white text-xs font-semibold cursor-pointer"
                  >
                    Daftar
                  </button>
                </div>
              )}
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode={authModalMode}
      />
    </>
  );
}
