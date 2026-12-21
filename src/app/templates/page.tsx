'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'motion/react';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { Template, TemplateCategory } from '@/types';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { useAuth } from '@/lib/auth-context';
import {
  Search,
  Eye,
  ArrowRight,
  ExternalLink,
  X,
  Smartphone,
  Monitor,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthModal from '@/components/auth/AuthModal';

export const dynamic = 'force-dynamic';

function TemplatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  const { role } = useAuth();
  const pageRef = useRef<HTMLElement | null>(null);

  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Preview modal state
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>('mobile');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [cats, tpls] = await Promise.all([
          storageAdapter.getCategories(),
          storageAdapter.getTemplates(true),
        ]);
        setCategories(cats);
        setTemplates(tpls);
        if (categoryParam) {
          const matchedCat = cats.find(
            (c) => c.id === categoryParam || c.slug === categoryParam
          );
          if (matchedCat) {
            setSelectedCategory(matchedCat.id);
          }
        }
      } catch (err) {
        console.error('Error loading templates:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [categoryParam]);

  useEffect(() => {
    if (typeof window === 'undefined' || !pageRef.current || loading) return;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.tpl-hero-reveal', {
          y: 22,
          opacity: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out',
        });
      }, pageRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [loading]);

  const filteredTemplates = templates.filter((tpl) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      tpl.category_id === selectedCategory ||
      tpl.slug.includes(selectedCategory);
    const matchesSearch =
      tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleUseTemplate = (template: Template) => {
    if (role === 'guest') {
      setAuthModalOpen(true);
      return;
    }
    router.push(`/checkout?templateId=${template.id}`);
  };

  const filterTabs = [
    { id: 'all', label: `Semua Edisi (${templates.length})` },
    ...categories.map((cat) => ({ id: cat.id, label: cat.name })),
  ];

  return (
    <>
      <Navbar />

      <main ref={pageRef} className="flex-1 bg-[#FAF7F2] pb-28 text-[#1A1714] w-full overflow-x-clip">
        {/* Editorial Atelier Masthead */}
        <section className="bg-[#1A1714] text-[#FAF7F2] py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#2E2924]">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-7 space-y-4">
              <span className="tpl-hero-reveal text-[10px] uppercase tracking-[0.35em] text-[#C49E65] font-semibold block">
                MAVENA Curated Editions
              </span>
              <h1 className="tpl-hero-reveal text-4xl sm:text-5xl lg:text-6xl font-bodoni font-normal tracking-tight leading-[1.06]">
                Koleksi Desain Undangan
              </h1>
              <p className="tpl-hero-reveal text-[#B8AFA3] text-sm sm:text-base leading-relaxed max-w-xl">
                Setiap edisi dirancang dengan identitas tipografi, komposisi tata letak, dan palet warna otentik yang terkurasi.
              </p>
            </div>

            {/* Search Input */}
            <div className="lg:col-span-5 tpl-hero-reveal">
              <label className="block text-[10px] uppercase tracking-[0.25em] text-[#9E9488] mb-2">
                Pencarian Edisi
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#9E9488] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama tema atau gaya (Editorial, Botanical, Royal, Celestial)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-[#26211C] border border-[#3B342D] text-[#FAF7F2] placeholder-[#9E9488] text-xs sm:text-sm focus:outline-none focus:border-[#C49E65] transition-colors"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Filter Bar with Shared Element Pill */}
        <section className="sticky top-20 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E2DDD3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 overflow-x-auto">
            <div className="flex items-center gap-1.5">
              {filterTabs.map((tab) => {
                const isActive = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`relative px-4 py-2 text-[11px] uppercase tracking-[0.14em] font-semibold whitespace-nowrap cursor-pointer transition-colors z-10 ${
                      isActive ? 'text-[#FAF7F2]' : 'text-[#4A4239] hover:text-[#1A1714]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="category-filter-pill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 bg-[#1A1714] -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline text-[11px] uppercase tracking-[0.18em] text-[#6B5F52] shrink-0">
              {filteredTemplates.length} Edisi Tersedia
            </span>
          </div>
        </section>

        {/* Templates Museum Gallery Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          {loading ? (
            <div className="py-24 text-center text-[#6B5F52] text-xs uppercase tracking-[0.2em]">
              Memuat koleksi MAVENA...
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="py-20 text-center bg-[#FFFFFF] border border-[#DFD5C7] p-10 max-w-md mx-auto">
              <p className="text-xl font-bodoni font-bold text-[#1A1714] mb-2">
                Edisi Tidak Ditemukan
              </p>
              <p className="text-xs text-[#6B5F52] mb-6 leading-relaxed">
                Sesuaikan kata kunci pencarian atau pilih kategori koleksi lainnya.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 bg-[#1A1714] text-[#FAF7F2] text-[11px] uppercase tracking-[0.16em] font-semibold cursor-pointer"
              >
                Tampilkan Semua Edisi
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 md:grid-cols-2 gap-10"
            >
              <AnimatePresence mode="popLayout">
                {filteredTemplates.map((template, index) => (
                  <motion.article
                    key={template.id}
                    layout
                    layoutId={`tpl-card-${template.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.4, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    className="group bg-[#FFFFFF] border border-[#DFD5C7] hover:border-[#8C6239] transition-colors flex flex-col justify-between overflow-hidden"
                  >
                    {/* Visual Specimen Header */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#F2EEE7] border-b border-[#E5DDD0]">
                      <img
                        src={template.thumbnail_url}
                        alt={template.name}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A1714]/50 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />

                      <div className="absolute top-4 left-4 flex items-center gap-2">
                        <span className="bg-[#1A1714]/90 backdrop-blur-sm text-[#FAF7F2] text-[10px] tracking-[0.22em] uppercase px-3 py-1.5 font-semibold">
                          0{index + 1} — {template.theme_config.layout}
                        </span>
                      </div>

                      {template.is_featured && (
                        <div className="absolute top-4 right-4 bg-[#8C6239] text-white text-[10px] uppercase tracking-[0.18em] font-semibold px-3 py-1.5">
                          Kurasi Utama
                        </div>
                      )}

                      {/* Quick Preview Overlay Button */}
                      <button
                        type="button"
                        onClick={() => setPreviewTemplate(template)}
                        className="absolute bottom-4 right-4 bg-[#FAF7F2]/95 hover:bg-[#1A1714] text-[#1A1714] hover:text-[#FAF7F2] px-4 py-2 text-[10px] uppercase tracking-[0.2em] font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-lg"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau Interaktif</span>
                      </button>
                    </div>

                    {/* Editorial Card Body */}
                    <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
                      <div className="space-y-3">
                        {/* Typography & Accurate Color Swatches */}
                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5DDD0]">
                          <div className="flex items-center gap-3">
                            <span className="font-bodoni text-xl text-[#1A1714] italic">Aa</span>
                            <div>
                              <span className="text-[10px] uppercase tracking-[0.18em] text-[#8C6239] font-semibold block">
                                {template.theme_config.fontHeading}
                              </span>
                              <span className="text-[10px] text-[#6B5F52]">
                                + {template.theme_config.fontBody}
                              </span>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-2 px-2.5 py-1.5 bg-[#FAF7F2] border border-[#E5DDD0]"
                            title="Palet Warna Asli Undangan"
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: template.theme_config.cardBg }}
                              title={`Latar: ${template.theme_config.cardBg}`}
                            />
                            <span
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: template.theme_config.primaryColor }}
                              title={`Aksen: ${template.theme_config.primaryColor}`}
                            />
                            <span className="text-[9px] uppercase tracking-[0.15em] text-[#6B5F52] font-semibold">
                              Palet
                            </span>
                          </div>
                        </div>

                        <div className="flex items-baseline justify-between gap-4 pt-1">
                          <h2 className="text-2xl sm:text-3xl font-bodoni font-normal text-[#1A1714]">
                            {template.name}
                          </h2>
                          <span className="text-sm font-bold text-[#8C6239] whitespace-nowrap">
                            Rp {template.price.toLocaleString('id-ID')}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-[#4A4239] leading-relaxed">
                          {template.description}
                        </p>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-4 border-t border-[#E5DDD0] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => setPreviewTemplate(template)}
                            className="text-xs font-semibold text-[#1A1714] hover:text-[#8C6239] flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Pratinjau</span>
                          </button>
                          <span className="text-[#DFD5C7]">|</span>
                          <Link
                            href={`/invitation/${template.slug}`}
                            target="_blank"
                            className="text-xs font-medium text-[#6B5F52] hover:text-[#8C6239] flex items-center gap-1 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Tab Baru</span>
                          </Link>
                        </div>

                        <motion.button
                          whileHover={{ x: 2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleUseTemplate(template)}
                          className="inline-flex items-center gap-2 py-2.5 px-5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.16em] font-semibold cursor-pointer transition-colors"
                        >
                          <span>Pilih Edisi</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </main>

      {/* Interactive Live Studio Preview Modal with Shared Element Transition */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            data-lenis-prevent
            className="fixed inset-0 z-50 bg-[#1A1714]/92 backdrop-blur-md flex flex-col overflow-hidden"
          >
            {/* Studio Modal Header */}
            <div className="bg-[#1A1714] text-[#FAF7F2] px-6 py-4 border-b border-[#2E2924] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                <div>
                  <span className="font-bodoni font-bold text-lg text-[#FAF7F2] block leading-none">
                    {previewTemplate.name}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#C49E65]">
                    {previewTemplate.theme_config.layout} Edition
                  </span>
                </div>
              </div>

              {/* Viewport Switcher with Shared layoutId Pill */}
              <div className="hidden sm:flex items-center bg-[#26211C] border border-[#3B342D] p-1 relative">
                {(
                  [
                    { id: 'mobile', label: 'Mobile', icon: <Smartphone className="w-3.5 h-3.5" /> },
                    { id: 'desktop', label: 'Desktop', icon: <Monitor className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((vp) => {
                  const isActive = previewViewport === vp.id;
                  return (
                    <button
                      key={vp.id}
                      onClick={() => setPreviewViewport(vp.id)}
                      className={`relative px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] flex items-center gap-1.5 cursor-pointer transition-colors z-10 ${
                        isActive ? 'text-[#1A1714] font-bold' : 'text-[#9E9488] hover:text-[#FAF7F2]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="preview-viewport-pill"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          className="absolute inset-0 bg-[#C49E65] -z-10"
                        />
                      )}
                      {vp.icon}
                      <span>{vp.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Modal Actions */}
              <div className="flex items-center gap-3">
                <Link
                  href={`/invitation/${previewTemplate.slug}`}
                  target="_blank"
                  className="hidden sm:inline-flex items-center gap-1.5 py-2 px-3.5 border border-[#3B342D] bg-[#26211C] hover:border-[#C49E65] text-[#FAF7F2] text-[11px] uppercase tracking-[0.12em] font-medium transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Tab Baru</span>
                </Link>

                <button
                  onClick={() => {
                    const tpl = previewTemplate;
                    setPreviewTemplate(null);
                    handleUseTemplate(tpl);
                  }}
                  className="py-2 px-5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.16em] font-bold cursor-pointer transition-colors"
                >
                  Pilih Edisi Ini
                </button>

                <button
                  onClick={() => setPreviewTemplate(null)}
                  className="p-2 text-[#9E9488] hover:text-white cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Preview Body */}
            <div className="flex-1 overflow-hidden flex items-center justify-center p-3 sm:p-8">
              <motion.div
                layout
                layoutId={`tpl-card-${previewTemplate.id}`}
                transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                className={`h-full overflow-hidden bg-white shadow-2xl border border-[#3B342D] ${
                  previewViewport === 'mobile'
                    ? 'w-[390px] max-h-[844px]'
                    : 'w-full max-w-6xl'
                }`}
              >
                <iframe
                  src={`/invitation/${previewTemplate.slug}`}
                  title={`Pratinjau ${previewTemplate.name}`}
                  className="w-full h-full border-none"
                />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode="register"
      />

      <Footer />
    </>
  );
}

export default function TemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs text-[#6B5F52]">
          Memuat koleksi MAVENA...
        </div>
      }
    >
      <TemplatesContent />
    </Suspense>
  );
}
