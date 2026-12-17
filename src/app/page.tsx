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
  ChevronDown,
  ChevronUp,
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
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#how-it-works',
            start: 'top 80%',
            once: true,
          },
        });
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
                      Rp {tpl.price.toLocaleString('id-ID')}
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

        {/* FEATURES: Capabilities as an editorial menu */}
        <section id="features" className="py-20 bg-[#181B19] text-[#FAF7F2] px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-white">
                Kelengkapan Fitur Undangan
              </h2>
              <p className="text-stone-400 text-sm">
                Dirancang untuk memudahkan pasangan pengantin dan memberikan kenyamanan membaca bagi para tamu.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  title: 'Nama Tamu Khusus & Amplop Pembuka',
                  desc: 'Hasilkan tautan personal untuk setiap kerabat dengan amplop pembuka bersampul resmi yang dapat dicetak secara massal.',
                },
                {
                  title: 'Musik Latar Romantis',
                  desc: 'Audio romantis mengalun otomatis dengan tombol kendali putar atau jeda yang ramah pengguna.',
                },
                {
                  title: 'Panduan Lokasi Google Maps',
                  desc: 'Arahkan para tamu langsung ke lokasi akad dan resepsi dengan satu sentuhan navigasi akurat.',
                },
                {
                  title: 'Konfirmasi Kehadiran (RSVP)',
                  desc: 'Pantau data kepastian jumlah tamu yang hadir secara langsung guna mempermudah estimasi katering.',
                },
                {
                  title: 'Amplop Digital & Rekening Hadiah',
                  desc: 'Sediakan kemudahan tanda kasih melalui rekening bank dengan fitur salin nomor satu sentuhan serta kode QRIS.',
                },
                {
                  title: 'Generator Teks Pesan WhatsApp',
                  desc: 'Format pesan salam undangan resmi terisi otomatis dengan nama tamu yang dituju siap kirim.',
                },
              ].map((feat, idx) => (
                <div
                  key={idx}
                  className="feature-reveal p-6 rounded-xl bg-stone-900 space-y-2"
                >
                  <h3 className="font-serif font-bold text-base text-white">{feat.title}</h3>
                  <p className="text-xs text-stone-400 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS: Sequential flow without decorative numbers */}
        <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#181B19] mb-3">
              Alur Penerbitan Undangan
            </h2>
            <p className="text-stone-600 text-sm leading-relaxed">
              Dari memilih desain hingga menyebarkan undangan ke seluruh kerabat dalam hitungan menit.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: 'Pilih Template Desain',
                desc: 'Pilih salah satu dari 4 gaya tipografi dan tata letak yang paling mewakili konsep pernikahan Anda.',
              },
              {
                title: 'Lengkapi Data Acara',
                desc: 'Tulis biodata mempelai, jadwal akad dan resepsi, cerita perjalanan cinta, dan rekening tanda kasih.',
              },
              {
                title: 'Periksa di Simulator',
                desc: 'Lihat simulasi langsung di layar ponsel dan simpan draf hingga seluruh detail terisi sempurna.',
              },
              {
                title: 'Publikasi dan Sebarkan',
                desc: 'Terbitkan undangan ke URL unik dan sebar tautan ke keluarga serta sahabat melalui pesan WhatsApp.',
              },
            ].map((st, i) => (
              <div
                key={i}
                className="step-reveal p-6 rounded-xl bg-[#F2EEE7] space-y-2"
              >
                <h3 className="font-serif font-bold text-base text-[#181B19]">{st.title}</h3>
                <p className="text-xs text-stone-600 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ SECTION */}
        <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          <div className="mb-10">
            <h2 className="text-3xl font-serif font-bold text-[#181B19] mb-2">
              Pertanyaan yang Kerap Diajukan
            </h2>
            <p className="text-xs text-stone-600">
              Informasi teknis dan panduan penggunaan platform undangan digital.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="rounded-xl bg-[#F2EEE7] overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full p-4 text-left flex items-center justify-between gap-4 font-serif font-bold text-[#181B19] text-sm cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#947141] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                    )}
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
                        <div className="px-4 pb-4 text-xs text-stone-700 leading-relaxed pt-3 border-t border-[#E2DDD3]">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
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
