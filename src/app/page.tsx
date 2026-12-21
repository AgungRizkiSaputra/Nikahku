'use client';

import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'motion/react';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { Template } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Eye,
  Plus,
  Minus,
  MailOpen,
  Music,
  MapPin,
  CheckCircle2,
  Gift,
  Share2,
  Phone,
  Mail,
} from 'lucide-react';
import Link from 'next/link';
import AuthModal from '@/components/auth/AuthModal';

export default function LandingPage() {
  const router = useRouter();
  const { user, role } = useAuth();
  const mainRef = useRef<HTMLElement | null>(null);
  const [featuredTemplates, setFeaturedTemplates] = useState<Template[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // The Live Thing: Interactive stationery customizer
  const [liveGroom, setLiveGroom] = useState('Arya');
  const [liveBride, setLiveBride] = useState('Dinda');
  const [liveGuest, setLiveGuest] = useState('Bpk. Hendrawan & Rekan');
  const [sealOpen, setSealOpen] = useState(false);

  useEffect(() => {
    async function loadFeatured() {
      const all = await storageAdapter.getTemplates(true);
      setFeaturedTemplates(all.slice(0, 4));
    }
    loadFeatured();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !mainRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.hero-stagger', {
          y: 26,
          opacity: 0,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
        });

        gsap.to('.hero-stationery-parallax', {
          y: -24,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });

        gsap.from('.template-card-reveal', {
          y: 32,
          opacity: 0,
          duration: 0.75,
          stagger: 0.12,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#templates-showcase',
            start: 'top 78%',
            once: true,
          },
        });

        gsap.from('.feature-reveal', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#features',
            start: 'top 80%',
            once: true,
          },
        });

        gsap.from('.step-reveal', {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#how-it-works',
            start: 'top 78%',
            once: true,
          },
        });

        const pathEl = document.querySelector('.roadmap-svg-path') as SVGPathElement | null;
        if (pathEl) {
          const totalLen = pathEl.getTotalLength();
          gsap.set(pathEl, { strokeDasharray: totalLen, strokeDashoffset: totalLen });
          gsap.to(pathEl, {
            strokeDashoffset: 0,
            duration: 1.5,
            ease: 'power2.inOut',
            scrollTrigger: {
              trigger: '#how-it-works',
              start: 'top 75%',
              once: true,
            },
          });
        }
      }, mainRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [featuredTemplates.length]);

  const handleCreateCTA = async () => {
    if (role === 'guest') {
      setAuthModalOpen(true);
      return;
    }
    if (role === 'admin') {
      router.push('/admin');
      return;
    }
    if (user) {
      const existing = await storageAdapter.getInvitations(user.id, 'customer');
      if (existing.length > 0) {
        router.push('/dashboard');
        return;
      }
    }
    router.push('/templates');
  };

  const handleSealClick = () => {
    setSealOpen(!sealOpen);
  };

  const faqs = [
    {
      q: 'Apakah undangan dapat dibuka dengan mulus di semua smartphone?',
      a: 'Seluruh template dibangun secara mobile-first dan berjalan responsif di perangkat iOS maupun Android tanpa perlu memasang aplikasi tambahan.',
    },
    {
      q: 'Bagaimana cara membagikan undangan dengan nama tamu yang berbeda?',
      a: 'Pada dashboard pengantin, Anda cukup memasukkan nama tamu pada alat bagikan. Sistem langsung menyusun tautan personal (?to=...) beserta teks salam WhatsApp yang sopan.',
    },
    {
      q: 'Apakah musik latar langsung berputar saat undangan dibuka?',
      a: 'Ketika tamu menekan tombol buka undangan pada amplop sampul, musik latar otomatis diputar secara halus mengikuti standar interaksi browser terkini.',
    },
    {
      q: 'Bisakah saya mengedit informasi setelah undangan diterbitkan?',
      a: 'Tentu. Perubahan jadwal, lokasi, galeri foto, atau nomor rekening dapat disimpan kapan saja melalui editor tanpa merusak tautan yang sudah tersebar.',
    },
  ];

  return (
    <>
      <Navbar />

      <main ref={mainRef} className="flex-1 bg-[#FAF7F2] text-[#181B19] w-full overflow-x-clip">
        {/* HERO SECTION: Luxury Editorial Atelier */}
        <section className="hero-section pt-16 pb-20 md:pt-24 md:pb-28 px-4 sm:px-6 lg:px-8 border-b border-[#E2DDD3]">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
            {/* Left Column: Oversized Editorial Title */}
            <div className="lg:col-span-7 space-y-6">
              <span className="hero-stagger text-[10px] uppercase tracking-[0.35em] text-[#8C6239] font-semibold block">
                MAVENA Digital Wedding Atelier
              </span>
              <h1 className="hero-stagger text-4xl sm:text-5xl lg:text-6xl font-bodoni font-normal text-[#1A1714] leading-[1.06] tracking-tight">
                Undangan Pernikahan Digital dengan Estetika Abadi
              </h1>

              <p className="hero-stagger text-base sm:text-lg text-[#4A4239] max-w-xl leading-relaxed">
                Dirancang berstandar cetak letterpress dengan tipografi klasik, amplop nama tamu personal, musik pengiring, dan sistem RSVP terintegrasi.
              </p>

              <div className="hero-stagger flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <button
                  onClick={handleCreateCTA}
                  className="py-3.5 px-7 bg-[#8C6239] hover:bg-[#724E2C] text-white font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
                >
                  <span>Mulai Buat Undangan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <Link
                  href="/templates"
                  className="py-3.5 px-7 bg-[#FFFFFF] border border-[#DFD5C7] hover:border-[#8C6239] text-[#1A1714] font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors"
                >
                  <Eye className="w-4 h-4 text-[#8C6239]" />
                  <span>Koleksi Edisi</span>
                </Link>
              </div>

              {/* Factual assertions */}
              <div className="pt-8 border-t border-[#E2DDD3] grid grid-cols-3 gap-6 text-xs text-[#6B5F52]">
                <div>
                  <span className="font-bodoni font-bold text-[#1A1714] block text-lg">4 Edisi</span>
                  <span>Karakter desain berbeda</span>
                </div>
                <div>
                  <span className="font-bodoni font-bold text-[#1A1714] block text-lg">Massal</span>
                  <span>Generator nama tamu</span>
                </div>
                <div>
                  <span className="font-bodoni font-bold text-[#1A1714] block text-lg">Real-Time</span>
                  <span>Data RSVP &amp; ucapan</span>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Invitation Stationery Preview */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="hero-stationery-parallax w-full max-w-md bg-[#F2EEE7] p-6 border border-[#DFD5C7]">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#DFD5C7]">
                  <span className="font-bodoni font-bold text-sm text-[#1A1714]">
                    Simulasi Kartu Undangan
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C6239] font-semibold">
                    Pratinjau
                  </span>
                </div>

                {/* Input Controls */}
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#6B5F52] mb-1">Mempelai Pria</label>
                    <input
                      type="text"
                      value={liveGroom}
                      onChange={(e) => setLiveGroom(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#6B5F52] mb-1">Mempelai Wanita</label>
                    <input
                      type="text"
                      value={liveBride}
                      onChange={(e) => setLiveBride(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                </div>

                <div className="mb-5">
                  <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#6B5F52] mb-1">Nama Tamu pada Amplop</label>
                  <input
                    type="text"
                    value={liveGuest}
                    onChange={(e) => setLiveGuest(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                  />
                </div>

                {/* The Physical Stationery Card */}
                <div className="bg-[#FFFFFF] border border-[#DFD5C7] p-7 text-center relative">
                  <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold block mb-1.5">
                    The Wedding of
                  </span>
                  <h2 className="text-3xl font-bodoni font-normal text-[#1A1714] mb-1.5">
                    {liveGroom || 'Pria'} <span className="italic text-[#8C6239]">&amp;</span> {liveBride || 'Wanita'}
                  </h2>
                  <p className="text-xs text-[#6B5F52] mb-5">Minggu, 20 Desember 2026</p>

                  <div className="p-3.5 bg-[#FAF7F2] border border-[#E5DDD0] text-xs mb-5">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B5F52] block mb-0.5">Kepada Yth:</span>
                    <span className="font-bodoni font-bold text-[#1A1714] text-base block">
                      {liveGuest || 'Tamu Terhormat'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleSealClick}
                    className="w-full py-3 px-4 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.2em] font-semibold cursor-pointer transition-colors"
                  >
                    {sealOpen ? 'Amplop Terbuka — Tutup' : 'Buka Segel Amplop'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TEMPLATE SHOWCASE: Physical stationery editions */}
        <section id="templates-showcase" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="max-w-2xl mb-14 space-y-3">
            <span className="text-xs uppercase tracking-[0.25em] text-[#947141] font-semibold block">
              Desain &amp; Karakter
            </span>
            <h2 className="text-3xl sm:text-5xl font-serif font-bold text-[#181B19] leading-tight">
              Empat Edisi Seni Undangan
            </h2>
            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              Masing-masing karya dirancang dengan tipografi orisinil, filosofi tata letak, dan ornamen khas yang tidak akan Anda temukan di platform undangan generik.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="template-card-reveal bg-[#FFFFFF] overflow-hidden border border-[#DFD5C7] flex flex-col justify-between transition-colors hover:border-[#8C6239]"
              >
                <div className="aspect-[16/11] overflow-hidden bg-[#F2EEE7] relative border-b border-[#E5DDD0]">
                  <img
                    src={tpl.thumbnail_url}
                    alt={tpl.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-[#1A1714] text-[#FAF7F2] text-[10px] uppercase tracking-[0.18em] font-semibold px-2.5 py-1">
                    {tpl.theme_config.layout}
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase tracking-[0.12em] text-[#8C6239] font-semibold">
                        {tpl.theme_config.fontHeading}
                      </span>
                      <div className="flex items-center gap-1.5" title="Palet Warna Asli">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block"
                          style={{ backgroundColor: tpl.theme_config.cardBg }}
                          title="Warna Latar"
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block"
                          style={{ backgroundColor: tpl.theme_config.primaryColor }}
                          title="Warna Aksen"
                        />
                      </div>
                    </div>
                    <h3 className="font-bodoni font-bold text-xl text-[#1A1714] mb-1">
                      {tpl.name}
                    </h3>
                    <p className="text-xs font-bold text-[#8C6239] mb-2">
                      Rp {(tpl.price ?? 150000).toLocaleString('id-ID')}
                    </p>
                    <p className="text-xs text-[#6B5F52] line-clamp-3 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E5DDD0] flex items-center justify-between">
                    <Link
                      href={`/invitation/${tpl.slug}`}
                      target="_blank"
                      className="text-xs font-semibold text-[#8C6239] hover:underline flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat Demo</span>
                    </Link>

                    <Link
                      href={`/templates`}
                      className="text-xs font-semibold text-[#1A1714] hover:text-[#8C6239]"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 py-3 px-6 rounded-full bg-[#181B19] hover:bg-stone-800 text-white text-xs font-semibold transition-colors"
            >
              <span>Jelajahi Seluruh Koleksi &amp; Uji Pratinjau Demo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* FEATURES: MAVENΑ Luxury Atelier Capabilities */}
        <section id="features" className="py-24 bg-[#1A1714] text-[#FAF7F2] px-4 sm:px-6 lg:px-8 border-y border-[#2E2924]">
          <div className="max-w-7xl mx-auto space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-10 border-b border-[#2E2924]">
              <div className="lg:col-span-7 space-y-3">
                <span className="text-[10px] uppercase tracking-[0.35em] text-[#C49E65] font-semibold block">
                  Atelier Standards
                </span>
                <h2 className="text-3xl sm:text-5xl font-bodoni font-normal text-[#FAF7F2] leading-tight">
                  Kelengkapan Fitur Undangan
                </h2>
              </div>
              <p className="lg:col-span-5 text-[#B8AFA3] text-xs sm:text-sm leading-relaxed">
                Setiap detail dirancang untuk memudahkan calon pengantin dalam mengelola tamu dan menghadirkan pengalaman membaca yang berkelas bagi seluruh kerabat.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#2E2924] border border-[#2E2924]">
              {[
                {
                  num: '01',
                  icon: <MailOpen className="w-5 h-5 text-[#C49E65]" />,
                  title: 'Amplop Nama Tamu Personal',
                  desc: 'Hasilkan tautan unik untuk setiap kerabat dengan nama tamu tersemat rapi pada sampul undangan, mendukung impor daftar massal.',
                },
                {
                  num: '02',
                  icon: <Music className="w-5 h-5 text-[#C49E65]" />,
                  title: 'Musik Pengiring Otomatis',
                  desc: 'Melodi romantis mengalun halus begitu amplop dibuka, lengkap dengan kendali putar dan jeda yang nyaman di semua perangkat.',
                },
                {
                  num: '03',
                  icon: <MapPin className="w-5 h-5 text-[#C49E65]" />,
                  title: 'Navigasi Lokasi Akurat',
                  desc: 'Arahkan para tamu langsung menuju lokasi akad dan resepsi melalui integrasi Google Maps satu sentuhan.',
                },
                {
                  num: '04',
                  icon: <CheckCircle2 className="w-5 h-5 text-[#C49E65]" />,
                  title: 'Konfirmasi Kehadiran (RSVP)',
                  desc: 'Pantau kepastian jumlah tamu yang hadir secara real-time di dashboard untuk mempermudah persiapan jamuan.',
                },
                {
                  num: '05',
                  icon: <Gift className="w-5 h-5 text-[#C49E65]" />,
                  title: 'Amplop Digital & Rekening Hadiah',
                  desc: 'Sediakan informasi rekening tanda kasih dengan fitur salin nomor rekening satu sentuhan beserta dukungan QRIS.',
                },
                {
                  num: '06',
                  icon: <Share2 className="w-5 h-5 text-[#C49E65]" />,
                  title: 'Generator Pesan WhatsApp',
                  desc: 'Susun kata pengantar resmi maupun santai dengan nama tamu dan tautan undangan terisi otomatis siap kirim.',
                },
              ].map((feat) => (
                <div
                  key={feat.num}
                  className="feature-reveal group bg-[#1A1714] hover:bg-[#221E1A] p-8 sm:p-10 space-y-5 transition-colors duration-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bodoni text-2xl italic text-[#C49E65]">{feat.num}</span>
                    <div className="w-10 h-10 border border-[#2E2924] group-hover:border-[#C49E65]/50 flex items-center justify-center transition-colors">
                      {feat.icon}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <h3 className="font-bodoni font-bold text-xl text-[#FAF7F2] group-hover:text-[#C49E65] transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#9E9488] leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS: Winding Journey Map */}
        <section id="how-it-works" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="max-w-2xl mb-16 space-y-3">
            <span className="text-[10px] uppercase tracking-[0.35em] text-[#8C6239] font-semibold block">
              Peta Perjalanan
            </span>
            <h2 className="text-3xl sm:text-5xl font-bodoni font-normal text-[#1A1714] leading-tight">
              Alur Penerbitan Undangan
            </h2>
            <p className="text-[#4A4239] text-sm sm:text-base leading-relaxed">
              Ikuti alur terstruktur dari pemilihan edisi hingga penyebaran undangan kepada seluruh tamu kehormatan Anda.
            </p>
          </div>

          {/* Desktop Winding S-Curve Map */}
          <div className="hidden lg:block relative py-6">
            {/* Winding SVG Path connecting 4 staggered stations */}
            <svg
              viewBox="0 0 1200 420"
              fill="none"
              className="w-full h-[420px] pointer-events-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Subtle dashed base track */}
              <path
                d="M 150 95 C 330 95, 310 295, 450 295 C 590 295, 610 95, 750 95 C 890 95, 870 295, 1050 295"
                stroke="#DFD5C7"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              {/* Animated bronze solid winding line */}
              <path
                d="M 150 95 C 330 95, 310 295, 450 295 C 590 295, 610 95, 750 95 C 890 95, 870 295, 1050 295"
                stroke="#8C6239"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="roadmap-svg-path"
              />
            </svg>

            <div className="grid grid-cols-4 gap-6 -mt-[420px] relative z-10 min-h-[420px]">
              {[
                {
                  num: '01',
                  tag: 'Koleksi & Checkout',
                  title: 'Pilih Edisi & Transfer SeaBank',
                  desc: 'Pilih salah satu dari 4 desain eksklusif, transfer ke SeaBank 901172632743, lalu unggah bukti transfer.',
                  offset: 'mt-0',
                },
                {
                  num: '02',
                  tag: 'Verifikasi',
                  title: 'Konfirmasi Admin Atelier',
                  desc: 'Tim Admin memverifikasi mutasi masuk dan mengaktifkan akses editor undangan Anda secara otomatis.',
                  offset: 'mt-44',
                },
                {
                  num: '03',
                  tag: 'Personalisasi',
                  title: 'Isi Data & Daftar Tamu',
                  desc: 'Lengkapi profil mempelai, jadwal acara, galeri foto, serta tempel daftar banyak nama tamu sekaligus.',
                  offset: 'mt-0',
                },
                {
                  num: '04',
                  tag: 'Publikasi',
                  title: 'Terbitkan & Sebarkan',
                  desc: 'Publikasikan undangan ke tautan resmi Anda dan kirim undangan personal beserta salam WhatsApp.',
                  offset: 'mt-44',
                },
              ].map((st) => (
                <div key={st.num} className={`step-reveal ${st.offset}`}>
                  <div className="bg-white border border-[#DFD5C7] hover:border-[#8C6239] p-6 shadow-sm transition-colors space-y-3">
                    <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
                      <span className="w-8 h-8 bg-[#8C6239] text-white font-bodoni font-bold text-sm flex items-center justify-center">
                        {st.num}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#8C6239] font-semibold">
                        {st.tag}
                      </span>
                    </div>
                    <h3 className="font-bodoni font-bold text-lg text-[#1A1714] leading-snug">
                      {st.title}
                    </h3>
                    <p className="text-xs text-[#6B5F52] leading-relaxed">{st.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile / Tablet Vertical Connected Route */}
          <div className="lg:hidden relative pl-8 space-y-6 before:content-[''] before:absolute before:left-3 before:top-4 before:bottom-4 before:w-[2px] before:bg-[#DFD5C7]">
            {[
              {
                num: '01',
                tag: 'Koleksi & Checkout',
                title: 'Pilih Edisi & Transfer SeaBank',
                desc: 'Pilih salah satu dari 4 desain eksklusif, transfer ke SeaBank 901172632743, lalu unggah bukti transfer.',
              },
              {
                num: '02',
                tag: 'Verifikasi',
                title: 'Konfirmasi Admin Atelier',
                desc: 'Tim Admin memverifikasi mutasi masuk dan mengaktifkan akses editor undangan Anda secara otomatis.',
              },
              {
                num: '03',
                tag: 'Personalisasi',
                title: 'Isi Data & Daftar Tamu',
                desc: 'Lengkapi profil mempelai, jadwal acara, galeri foto, serta tempel daftar banyak nama tamu sekaligus.',
              },
              {
                num: '04',
                tag: 'Publikasi',
                title: 'Terbitkan & Sebarkan',
                desc: 'Publikasikan undangan ke tautan resmi Anda dan kirim undangan personal beserta salam WhatsApp.',
              },
            ].map((st) => (
              <div key={st.num} className="step-reveal relative bg-white border border-[#DFD5C7] p-6 space-y-2">
                <span className="absolute -left-[29px] top-6 w-6 h-6 bg-[#8C6239] text-white font-bodoni text-xs font-bold flex items-center justify-center">
                  {st.num}
                </span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C6239] font-semibold block">
                  {st.tag}
                </span>
                <h3 className="font-bodoni font-bold text-lg text-[#1A1714]">{st.title}</h3>
                <p className="text-xs text-[#6B5F52] leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ SECTION: 2-Column Editorial Concierge */}
        <section id="faq" className="py-24 px-4 sm:px-6 lg:px-8 border-t border-[#E2DDD3] bg-[#FFFFFF]">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Sticky Concierge Intro */}
            <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
              <span className="text-[10px] uppercase tracking-[0.35em] text-[#8C6239] font-semibold block">
                Concierge &amp; Bantuan
              </span>
              <h2 className="text-3xl sm:text-5xl font-bodoni font-normal text-[#1A1714] leading-tight">
                Pertanyaan yang Kerap Diajukan
              </h2>
              <p className="text-sm text-[#6B5F52] leading-relaxed max-w-md">
                Informasi teknis mengenai alur pembayaran, kustomisasi undangan, serta panduan pengiriman tautan tamu.
              </p>

              <div className="p-6 bg-[#FAF7F2] border border-[#DFD5C7] space-y-3 max-w-sm">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#8C6239] font-bold">
                  Butuh Bantuan Langsung?
                </p>
                <div className="space-y-2 text-xs text-[#4A4239]">
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#8C6239]" />
                    <span>085695869850</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#8C6239]" />
                    <span>concierge@mavena.id</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Right Accordion Items */}
            <div className="lg:col-span-7 divide-y divide-[#DFD5C7] border-y border-[#DFD5C7]">
              {faqs.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div key={index} className="bg-white">
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                      className="w-full py-6 px-2 text-left flex items-start justify-between gap-6 cursor-pointer group"
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-bodoni italic text-lg text-[#8C6239] shrink-0">
                          0{index + 1}
                        </span>
                        <span className="font-bodoni font-bold text-lg text-[#1A1714] group-hover:text-[#8C6239] transition-colors">
                          {faq.q}
                        </span>
                      </div>
                      <span className="w-8 h-8 border border-[#DFD5C7] group-hover:border-[#8C6239] flex items-center justify-center shrink-0 text-[#8C6239] transition-colors mt-0.5">
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="pb-6 pl-10 pr-4 text-sm text-[#4A4239] leading-relaxed">
                            {faq.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* BOTTOM CTA: The Reply Card */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#F2EEE7] text-center">
          <div className="max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#181B19]">
              Wujudkan Undangan Digital Pernikahan Anda
            </h2>
            <p className="text-stone-600 text-sm leading-relaxed">
              Sambut hari bahagia dengan undangan digital yang sopan, fungsional, dan meninggalkan kesan mendalam bagi setiap tamu yang diundang.
            </p>
            <div className="pt-2">
              <button
                onClick={handleCreateCTA}
                className="py-3 px-8 rounded bg-[#181B19] hover:bg-stone-800 text-white font-semibold text-sm cursor-pointer inline-flex items-center gap-2 transition-colors"
              >
                <span>Mulai Buat Undangan Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode="register"
      />

      <Footer />
    </>
  );
}
