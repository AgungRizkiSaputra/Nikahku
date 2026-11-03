'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { useAuth } from '@/lib/auth-context';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { Invitation, Template, Guest } from '@/types';
import {
  PlusCircle,
  Eye,
  Edit3,
  Share2,
  Trash2,
  Calendar,
  Users,
  MessageSquareHeart,
  Copy,
  Check,
  Send,
  Lock,
  Sparkles,
  ExternalLink,
  Heart,
  Palette,
  CheckCircle2,
  RefreshCw,
  UserPlus,
  ListPlus,
  FileSpreadsheet,
  Download,
  Search,
  CheckCheck,
} from 'lucide-react';
import Link from 'next/link';

export default function CustomerDashboardPage() {
  const { user, role } = useAuth();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  // Active invitation for couple
  const activeInvitation = invitations[0] || null;

  // Guest link generator states
  const [guestInputMode, setGuestInputMode] = useState<'single' | 'bulk'>('bulk');
  const [guestNameInput, setGuestNameInput] = useState('');
  const [guestCategory, setGuestCategory] = useState('Keluarga & Sahabat');
  const [waGreetingStyle, setWaGreetingStyle] = useState<'formal' | 'casual'>('formal');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [savingGuest, setSavingGuest] = useState(false);

  // Bulk guest states
  const [bulkGuestText, setBulkGuestText] = useState('');
  const [bulkCategory, setBulkCategory] = useState('Keluarga & Sahabat');
  const [savingBulk, setSavingBulk] = useState(false);
  const [bulkSuccessMsg, setBulkSuccessMsg] = useState('');
  const [copiedAllLinks, setCopiedAllLinks] = useState(false);

  // Guest list table filter states
  const [guestSearchQuery, setGuestSearchQuery] = useState('');
  const [guestCategoryFilter, setGuestCategoryFilter] = useState('all');

  // Quick template change modal
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [switchingTemplate, setSwitchingTemplate] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const [allInvs, tplData] = await Promise.all([
          storageAdapter.getInvitations(undefined, 'admin'),
          storageAdapter.getTemplates(true),
        ]);

        let userInvs = allInvs.filter((inv) => inv.user_id === user.id);
        if (userInvs.length === 0 && user.role === 'customer') {
          if (user.id === 'usr-customer-1') {
            userInvs = allInvs.filter((inv) => inv.user_id === 'usr-customer-1' || inv.id === 'inv-1');
          }
        }

        setInvitations(userInvs);
        setTemplates(tplData);
      } catch (err) {
        console.error('Error fetching customer data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    const handleInvChange = () => {
      loadData();
    };

    window.addEventListener('invitation-changed', handleInvChange);
    return () => {
      window.removeEventListener('invitation-changed', handleInvChange);
    };
  }, [user, role]);

  const toggleStatus = async (inv: Invitation) => {
    const newStatus = inv.status === 'published' ? 'draft' : 'published';
    const updated = await storageAdapter.updateInvitation(inv.id, { status: newStatus });
    if (updated) {
      setInvitations(invitations.map((i) => (i.id === inv.id ? updated : i)));
    }
  };

  const handleSwitchTemplate = async (templateId: string) => {
    if (!activeInvitation) return;
    setSwitchingTemplate(true);
    const updated = await storageAdapter.updateInvitation(activeInvitation.id, {
      template_id: templateId,
    });
    if (updated) {
      setInvitations(invitations.map((i) => (i.id === activeInvitation.id ? updated : i)));
      setShowTemplateModal(false);
    }
    setSwitchingTemplate(false);
  };

  // Base URL calculation
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://nikahku.id';

  // Helper for generating custom guest link
  const generatePersonalUrl = (rawName: string) => {
    if (!activeInvitation) return '';
    const trimmed = rawName.trim();
    if (!trimmed) {
      return `${baseUrl}/invitation/${activeInvitation.slug}`;
    }
    return `${baseUrl}/invitation/${activeInvitation.slug}?to=${encodeURIComponent(trimmed)}`;
  };

  // Helper for WhatsApp invitation text
  const generateWhatsAppMessage = (rawName: string) => {
    if (!activeInvitation) return '';
    const groom = activeInvitation.content?.groom_nickname || 'Mempelai Pria';
    const bride = activeInvitation.content?.bride_nickname || 'Mempelai Wanita';
    const link = generatePersonalUrl(rawName);
    const targetName = rawName.trim() || 'Bapak/Ibu/Saudara/i';

    if (waGreetingStyle === 'casual') {
      return `Halo ${targetName} ✨\n\nKabar bahagia untuk kita semua! Kami mengundangmu untuk hadir dan berbagi keceriaan di hari pernikahan kami:\n\n*The Wedding of ${groom} & ${bride}*\n\nBuka undangan personalmu melalui link berikut:\n${link}\n\nKehadiran dan doa restumu sangat berarti bagi kami. Sampai jumpa di hari bahagia kami!\n\nSalam hangat,\n${groom} & ${bride}`;
    }

    return `Kepada Yth.\n${targetName},\n\n_Assalamu’alaikum Warahmatullahi Wabarakatuh_ / Salam Sejahtera,\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri momen istimewa pernikahan kami:\n\n*The Wedding of ${groom} & ${bride}*\n\nBerikut tautan undangan digital resmi untuk informasi lengkap rangkaian acara & konfirmasi kehadiran:\n${link}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nTerima kasih atas perhatian dan doa baiknya.\n\nHormat kami yang berbahagia,\n*${groom} & ${bride}*`;
  };

  const handleCopyLink = (name: string) => {
    navigator.clipboard.writeText(generatePersonalUrl(name));
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyWa = (name: string) => {
    navigator.clipboard.writeText(generateWhatsAppMessage(name));
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2000);
  };

  const handleOpenWhatsApp = (name: string) => {
    const text = generateWhatsAppMessage(name);
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Add guest to saved guest list
  const handleSaveGuest = async () => {
    if (!activeInvitation || !guestNameInput.trim()) return;
    setSavingGuest(true);
    try {
      const newGuest = await storageAdapter.addGuest({
        invitation_id: activeInvitation.id,
        name: guestNameInput.trim(),
        category: guestCategory,
        attendance_status: 'uncertain',
      });
      if (newGuest) {
        const updatedList = [newGuest, ...(activeInvitation.guests || [])];
        const updatedInv = { ...activeInvitation, guests: updatedList };
        setInvitations(invitations.map((i) => (i.id === activeInvitation.id ? updatedInv : i)));
        setGuestNameInput('');
      }
    } catch (err) {
      console.error('Failed to save guest:', err);
    } finally {
      setSavingGuest(false);
    }
  };

  // Helper to parse bulk guest names from multiline/comma-separated text
  const parseBulkNames = (raw: string): string[] => {
    if (!raw.trim()) return [];
    return raw
      .split(/[\n,]+/)
      .map((item) => item.replace(/^[\s\d\-.*•)]+\.?\s*/, '').trim())
      .filter((name) => name.length > 0 && !/^[-_=+*#]+$/.test(name))
      .filter((name, idx, self) => self.indexOf(name) === idx);
  };

  const detectedBulkNames = parseBulkNames(bulkGuestText);

  // Save bulk guests to invitation
  const handleSaveBulkGuests = async () => {
    if (!activeInvitation || detectedBulkNames.length === 0) return;
    setSavingBulk(true);
    setBulkSuccessMsg('');
    try {
      const payload = detectedBulkNames.map((name) => ({
        name,
        category: bulkCategory,
      }));
      const added = await storageAdapter.addGuestsBulk(activeInvitation.id, payload);
      if (added.length > 0) {
        const updatedList = [...added, ...(activeInvitation.guests || [])];
        const updatedInv = { ...activeInvitation, guests: updatedList };
        setInvitations(invitations.map((i) => (i.id === activeInvitation.id ? updatedInv : i)));
        setBulkSuccessMsg(`Berhasil menambahkan ${added.length} nama tamu ke daftar!`);
        setBulkGuestText('');
        setTimeout(() => setBulkSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Failed to save bulk guests:', err);
    } finally {
      setSavingBulk(false);
    }
  };

  // Copy all guest links in bulk format
  const handleCopyAllLinks = () => {
    if (!activeInvitation) return;
    const guests = activeInvitation.guests || [];
    if (guests.length === 0) return;

    const formatted = guests
      .map((g) => `${g.name} (${g.category})\n${generatePersonalUrl(g.name)}`)
      .join('\n\n');

    navigator.clipboard.writeText(formatted);
    setCopiedAllLinks(true);
    setTimeout(() => setCopiedAllLinks(false), 2500);
  };

  // Export guests as .txt file
  const handleExportTxt = () => {
    if (!activeInvitation) return;
    const guests = activeInvitation.guests || [];
    if (guests.length === 0) return;

    const groom = activeInvitation.content?.groom_nickname || 'Mempelai Pria';
    const bride = activeInvitation.content?.bride_nickname || 'Mempelai Wanita';
    const lines = [
      `DAFTAR TAUTAN UNDANGAN PERNIKAHAN`,
      `The Wedding of ${groom} & ${bride}`,
      `Total Tamu: ${guests.length}`,
      `Tanggal Unduh: ${new Date().toLocaleDateString('id-ID')}`,
      `==================================================\n`,
      ...guests.map((g, i) => `${i + 1}. ${g.name} [${g.category}]\n   Link: ${generatePersonalUrl(g.name)}\n`),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Daftar_Tamu_${groom}_${bride}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!activeInvitation) return;
    await storageAdapter.deleteGuest(activeInvitation.id, guestId);
    const updatedList = (activeInvitation.guests || []).filter((g) => g.id !== guestId);
    const updatedInv = { ...activeInvitation, guests: updatedList };
    setInvitations(invitations.map((i) => (i.id === activeInvitation.id ? updatedInv : i)));
  };

  // Role Gate: Guest warning
  if (role === 'guest') {
    return (
      <>
        <Navbar />
        <main className="flex-1 bg-[#FAF8F5] py-20 px-4">
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-stone-200 shadow-xl text-center">
            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 mx-auto mb-4">
              <Lock className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-stone-900 mb-2">
              Akses Khusus Calon Pengantin
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed mb-6">
              Anda saat ini sedang mengakses sebagai <strong>Guest (Pengunjung)</strong>. Silakan masuk sebagai Customer untuk mengelola undangan pernikahan Anda.
            </p>
            <Link
              href="/templates"
              className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-amber-800 text-white text-xs font-semibold hover:bg-amber-900 transition"
            >
              Lihat Katalog Template
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Summary counts
  const totalRsvps = activeInvitation?.rsvps?.length || 0;
  const attendingRsvps = activeInvitation?.rsvps?.filter((r) => r.attendance === 'attending').length || 0;
  const totalGuestsSaved = activeInvitation?.guests?.length || 0;
  const totalWishes = activeInvitation?.wishes?.length || 0;

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAF8F5] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header Banner */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200/60 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Pusat Kendali Pengantin (Customer)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
                Pernikahan {activeInvitation?.content?.groom_nickname || user?.full_name?.split('&')[0] || 'Mempelai Pria'} &amp;{' '}
                {activeInvitation?.content?.bride_nickname || user?.full_name?.split('&')[1] || 'Mempelai Wanita'}
              </h1>
              <p className="text-xs text-stone-600 max-w-2xl leading-relaxed">
                Akun ini bertindak sebagai <strong>Calon Pengantin</strong> untuk mengatur seluruh informasi hari bahagia, membagikan tautan beramplop nama tamu, serta memantau konfirmasi kehadiran.
              </p>
            </div>

            {activeInvitation && (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/invitation/${activeInvitation.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition shadow-sm"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Buka Undangan</span>
                  <ExternalLink className="w-3 h-3 text-stone-400" />
                </Link>
                <Link
                  href={`/dashboard/invitations/${activeInvitation.id}/edit`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold transition shadow-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Data Acara</span>
                </Link>
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs text-stone-500">
              <div className="w-8 h-8 border-2 border-amber-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Memuat data pernikahan Anda...
            </div>
          ) : !activeInvitation ? (
            /* Empty State: No invitation yet */
            <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center max-w-xl mx-auto shadow-sm">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-800 flex items-center justify-center mx-auto mb-4 border border-amber-200">
                <Heart className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-serif font-bold text-stone-900 mb-2">
                Mulai Buat Undangan Pernikahan Anda
              </h2>
              <p className="text-xs text-stone-600 mb-6 leading-relaxed">
                Anda belum memiliki undangan pernikahan aktif. Pilih salah satu template orisinil kami untuk mulai melengkapi data kedua mempelai dan rangkaian acara.
              </p>
              <Link
                href="/dashboard/invitations/create"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold transition shadow-md"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Pilih Template &amp; Buat Undangan</span>
              </Link>
            </div>
          ) : (
            /* Active Wedding Invitation Management */
            <div className="space-y-8">
              {/* PRIMARY WEDDING CARD */}
              <div className="bg-gradient-to-br from-stone-900 via-stone-850 to-stone-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Left: Wedding Detail */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          activeInvitation.status === 'published'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            activeInvitation.status === 'published' ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                        {activeInvitation.status === 'published' ? 'Status: Publikasi (Aktif)' : 'Status: Draf (Belum Terbit)'}
                      </span>

                      <button
                        onClick={() => toggleStatus(activeInvitation)}
                        className="text-xs text-stone-400 hover:text-white underline ml-1 cursor-pointer"
                      >
                        {activeInvitation.status === 'published' ? 'Ubah ke Draf' : 'Terbitkan Sekarang'}
                      </button>
                    </div>

                    <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight">
                      {activeInvitation.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-stone-300 font-serif">
                      {activeInvitation.event_date && (
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-amber-400" />
                          <span>
                            {new Date(activeInvitation.event_date).toLocaleDateString('id-ID', {
                              weekday: 'long',
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </span>
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <Eye className="w-4 h-4 text-amber-400" />
                        <span>{activeInvitation.views_count || 0} Total Kunjungan</span>
                      </span>
                    </div>

                    {/* Template Pill */}
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 text-stone-200 text-xs border border-white/10">
                        <Palette className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          Desain Aktif:{' '}
                          <strong className="text-white">
                            {activeInvitation.template?.name || 'Lumière Editorial'}
                          </strong>
                        </span>
                      </div>

                      <button
                        onClick={() => setShowTemplateModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold border border-amber-500/30 transition cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Ganti Tema Template</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Quick Stats & Public Link Box */}
                  <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
                    <span className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold block">
                      Tautan Resmi Undangan
                    </span>
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-black/40 border border-white/10 text-xs font-mono text-stone-200">
                      <span className="truncate">/invitation/{activeInvitation.slug}</span>
                      <button
                        onClick={() => handleCopyLink('')}
                        className="text-amber-400 hover:text-amber-300 shrink-0 font-sans font-semibold flex items-center gap-1"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                      <div className="p-2.5 rounded-xl bg-white/5">
                        <span className="text-lg font-bold text-emerald-400 block">{attendingRsvps}</span>
                        <span className="text-[10px] text-stone-400">RSVP Hadir</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/5">
                        <span className="text-lg font-bold text-amber-400 block">{totalGuestsSaved}</span>
                        <span className="text-[10px] text-stone-400">Tamu Terdaftar</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/5">
                        <span className="text-lg font-bold text-sky-400 block">{totalWishes}</span>
                        <span className="text-[10px] text-stone-400">Ucapan Doa</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FITUR UTAMA: GENERATOR LINK TAMU & WHATSAPP */}
              <div id="generator-tamu" className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="border-b border-stone-100 pb-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-2">
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Generator Link Tamu Personal</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                        Kirim Undangan dengan Nama Tamu pada Amplop
                      </h2>
                      <p className="text-xs text-stone-600 mt-1 max-w-3xl leading-relaxed">
                        Setiap tamu akan menerima link unik dengan nama mereka yang otomatis tertera rapi di amplop sampul pembuka. Anda dapat memasukkan nama satu per satu atau <strong>menempelkan daftar banyak nama sekaligus</strong> dari Excel/WhatsApp.
                      </p>
                    </div>

                    {/* Mode Toggle Switcher */}
                    <div className="flex items-center p-1 bg-stone-100 rounded-2xl shrink-0 self-start sm:self-center border border-stone-200">
                      <button
                        type="button"
                        onClick={() => setGuestInputMode('bulk')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          guestInputMode === 'bulk'
                            ? 'bg-amber-800 text-white shadow-sm'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <ListPlus className="w-3.5 h-3.5" />
                        <span>Banyak Nama (Batch List)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuestInputMode('single')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          guestInputMode === 'single'
                            ? 'bg-amber-800 text-white shadow-sm'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Satu Nama (Satuan)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {bulkSuccessMsg && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{bulkSuccessMsg}</span>
                  </div>
                )}

                {/* MODE 1: BULK INPUT LIST */}
                {guestInputMode === 'bulk' ? (
                  <div className="bg-amber-50/40 rounded-2xl border border-amber-200/70 p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                          <FileSpreadsheet className="w-4 h-4 text-amber-800" />
                          <span>Input Banyak Nama Tamu Sekaligus</span>
                        </h3>
                        <p className="text-[11px] text-stone-600 mt-0.5">
                          Tempel daftar nama tamu di bawah. Setiap baris baru atau tanda koma akan otomatis diproses menjadi 1 tamu.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-full">
                          {detectedBulkNames.length} Nama Terdeteksi
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-8 space-y-3">
                        <textarea
                          rows={6}
                          placeholder={`Tempel daftar nama tamu di sini, contoh:\nBpk. Hendrawan & Istri\nKeluarga dr. Farah Maharani\nSahabat Dimas Wicaksono\nNatasha & Pasangan`}
                          value={bulkGuestText}
                          onChange={(e) => setBulkGuestText(e.target.value)}
                          className="w-full p-4 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm font-mono text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-800/40 focus:border-amber-800"
                        />

                        {detectedBulkNames.length > 0 && (
                          <div className="p-3 bg-white rounded-xl border border-amber-200/80 space-y-1.5">
                            <p className="text-[11px] font-bold text-stone-700 uppercase tracking-wide">
                              Pratinjau Nama yang Terbaca:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {detectedBulkNames.slice(0, 8).map((name, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-medium"
                                >
                                  {name}
                                </span>
                              ))}
                              {detectedBulkNames.length > 8 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-stone-200 text-stone-700 text-[11px] font-medium">
                                  +{detectedBulkNames.length - 8} nama lainnya...
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-800 mb-1">
                              Terapkan Kategori untuk Semua:
                            </label>
                            <select
                              value={bulkCategory}
                              onChange={(e) => setBulkCategory(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs text-stone-800 focus:outline-none"
                            >
                              <option value="Keluarga & Sahabat">Keluarga &amp; Sahabat</option>
                              <option value="Teman Kerja / Rekan">Teman Kerja / Rekan</option>
                              <option value="Tamu Kehormatan (VIP)">Tamu Kehormatan (VIP)</option>
                              <option value="Tetangga / Kerabat">Tetangga / Kerabat</option>
                            </select>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-stone-200 text-[11px] text-stone-600 space-y-1">
                            <p className="font-semibold text-stone-800">💡 Tips Praktis:</p>
                            <p>Bisa copy langsung kolom nama dari file Excel atau Google Spreadsheet lalu tempel di sini.</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={savingBulk || detectedBulkNames.length === 0}
                          onClick={handleSaveBulkGuests}
                          className="w-full py-3.5 px-4 rounded-xl bg-amber-800 hover:bg-amber-900 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
                        >
                          <ListPlus className="w-4 h-4" />
                          <span>
                            {savingBulk
                              ? 'Menyimpan Semua Tamu...'
                              : `Generate & Simpan ${detectedBulkNames.length || 0} Tamu Sekaligus`}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* MODE 2: SINGLE GUEST INPUT */
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Form: Input Nama & Mode Pesan */}
                    <div className="lg:col-span-7 space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1.5">
                          Nama Tamu yang Diundang *
                        </label>
                        <input
                          type="text"
                          placeholder="Contoh: Bpk. Hendrawan &amp; Istri, atau Sahabat Dimas Pratama"
                          value={guestNameInput}
                          onChange={(e) => setGuestNameInput(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-800/30"
                        />
                        <p className="text-[11px] text-stone-500 mt-1">
                          Nama ini akan tersemat ke tautan <code className="text-amber-900 font-semibold">?to=...</code> dan tercetak di kartu amplop.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                            Kategori Tamu
                          </label>
                          <select
                            value={guestCategory}
                            onChange={(e) => setGuestCategory(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-800 bg-white focus:outline-none"
                          >
                            <option value="Keluarga & Sahabat">Keluarga &amp; Sahabat</option>
                            <option value="Teman Kerja / Rekan">Teman Kerja / Rekan</option>
                            <option value="Tamu Kehormatan (VIP)">Tamu Kehormatan (VIP)</option>
                            <option value="Tetangga / Kerabat">Tetangga / Kerabat</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                            Gaya Salam WhatsApp
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setWaGreetingStyle('formal')}
                              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                waGreetingStyle === 'formal'
                                  ? 'bg-amber-800 text-white border-amber-800'
                                  : 'bg-stone-50 text-stone-700 border-stone-300'
                              }`}
                            >
                              Resmi / Sopan
                            </button>
                            <button
                              type="button"
                              onClick={() => setWaGreetingStyle('casual')}
                              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                waGreetingStyle === 'casual'
                                  ? 'bg-amber-800 text-white border-amber-800'
                                  : 'bg-stone-50 text-stone-700 border-stone-300'
                              }`}
                            >
                              Santai / Teman
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Link Output Box */}
                      <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                        <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider block">
                          Tautan Personal yang Dihasilkan:
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            value={generatePersonalUrl(guestNameInput)}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-stone-200 text-xs font-mono text-stone-900 select-all"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopyLink(guestNameInput)}
                            className="shrink-0 px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                          >
                            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedLink ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Action Buttons: WhatsApp & Save */}
                      <div className="flex flex-col sm:flex-row gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsApp(guestNameInput)}
                          className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-md shadow-emerald-700/10 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>Kirim Langsung via WhatsApp</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyWa(guestNameInput)}
                          className="py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          {copiedWa ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedWa ? 'Teks WhatsApp Tersalin' : 'Salin Teks Pesan'}</span>
                        </button>

                        {guestNameInput.trim() && (
                          <button
                            type="button"
                            disabled={savingGuest}
                            onClick={handleSaveGuest}
                            className="py-3 px-4 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <UserPlus className="w-4 h-4" />
                            <span>{savingGuest ? 'Menyimpan...' : 'Simpan ke Buku Tamu'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Right: Live Interactive Envelope Preview */}
                    <div className="lg:col-span-5 bg-stone-100/70 p-6 rounded-2xl border border-stone-200 text-center space-y-4">
                      <div className="flex items-center justify-between text-xs text-stone-500 pb-2 border-b border-stone-200">
                        <span className="font-semibold uppercase tracking-wider text-[10px]">
                          Simulasi Tampilan Amplop Tamu
                        </span>
                        <span className="text-[10px] text-amber-800 font-bold">Real-Time</span>
                      </div>

                      <div className="bg-[#FAF7F2] border border-[#E8E2D7] p-6 rounded-xl shadow-sm space-y-4 text-center max-w-sm mx-auto">
                        <span className="text-[10px] uppercase tracking-[0.25em] text-amber-800 font-semibold block">
                          The Wedding of
                        </span>
                        <h3 className="text-2xl font-serif font-bold text-stone-900">
                          {activeInvitation.content?.groom_nickname || 'Arya'} &amp;{' '}
                          {activeInvitation.content?.bride_nickname || 'Dinda'}
                        </h3>

                        <div className="my-3 p-3 rounded-lg bg-stone-100 border border-stone-200/60">
                          <p className="text-[10px] text-stone-500 mb-0.5">Kepada Yth. Bapak/Ibu/Saudara/i:</p>
                          <p className="text-sm font-serif font-bold text-stone-900">
                            {guestNameInput.trim() || 'Nama Tamu Akan Muncul di Sini'}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 text-white text-[11px] font-semibold">
                          <Heart className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span>Buka Undangan</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-stone-500 italic">
                        Saat tautan dibuka oleh tamu, animasi amplop resmi akan terbuka secara otomatis dengan nama yang tertera.
                      </p>
                    </div>
                  </div>
                )}

                {/* SAVED GUESTS LIST TABLE */}
                <div className="pt-6 border-t border-stone-100 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
                        <Users className="w-4 h-4 text-amber-800" />
                        <span>Daftar Tamu yang Disimpan ({totalGuestsSaved})</span>
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Tersimpan aman di akun Anda untuk memudahkan pengiriman tautan personal.
                      </p>
                    </div>

                    {totalGuestsSaved > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyAllLinks}
                          className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                          title="Salin seluruh daftar nama beserta link undangan personal"
                        >
                          {copiedAllLinks ? <CheckCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedAllLinks ? 'Semua Link Tersalin!' : 'Salin Semua Link'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleExportTxt}
                          className="px-3 py-1.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                          title="Unduh daftar nama dan link ke file teks (.txt)"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh TXT</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {totalGuestsSaved > 0 && (
                    <div className="flex flex-col sm:flex-row items-center gap-3 bg-stone-50 p-2.5 rounded-2xl border border-stone-200/70">
                      <div className="relative flex-1 w-full">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Cari nama tamu yang telah disimpan..."
                          value={guestSearchQuery}
                          onChange={(e) => setGuestSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-800"
                        />
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                        <select
                          value={guestCategoryFilter}
                          onChange={(e) => setGuestCategoryFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-700 focus:outline-none"
                        >
                          <option value="all">Semua Kategori</option>
                          <option value="Keluarga & Sahabat">Keluarga &amp; Sahabat</option>
                          <option value="Teman Kerja / Rekan">Teman Kerja / Rekan</option>
                          <option value="Tamu Kehormatan (VIP)">Tamu Kehormatan (VIP)</option>
                          <option value="Tetangga / Kerabat">Tetangga / Kerabat</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {totalGuestsSaved === 0 ? (
                    <div className="p-8 rounded-2xl bg-stone-50 border border-dashed border-stone-300 text-center text-xs text-stone-500 space-y-1">
                      <p className="font-semibold text-stone-700">Belum ada tamu yang disimpan</p>
                      <p>Gunakan tab <strong>Banyak Nama (Batch List)</strong> di atas untuk menempelkan daftar tamu Anda sekaligus.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border border-stone-200 rounded-xl overflow-hidden">
                        <thead className="bg-stone-100 text-stone-700 font-bold uppercase tracking-wider text-[10px]">
                          <tr>
                            <th className="p-3">No</th>
                            <th className="p-3">Nama Tamu</th>
                            <th className="p-3">Kategori</th>
                            <th className="p-3">Tautan Personal</th>
                            <th className="p-3 text-right">Aksi Cepat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-200 bg-white">
                          {(activeInvitation.guests || [])
                            .filter((g) => {
                              const matchesSearch = g.name.toLowerCase().includes(guestSearchQuery.toLowerCase());
                              const matchesCat = guestCategoryFilter === 'all' || g.category === guestCategoryFilter;
                              return matchesSearch && matchesCat;
                            })
                            .map((guest: Guest, index: number) => (
                              <tr key={guest.id} className="hover:bg-stone-50/70 transition">
                                <td className="p-3 text-stone-400 font-mono text-[11px] w-12">{index + 1}</td>
                                <td className="p-3 font-semibold text-stone-900">{guest.name}</td>
                                <td className="p-3">
                                  <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-medium">
                                    {guest.category}
                                  </span>
                                </td>
                                <td className="p-3 font-mono text-[11px] text-stone-500 max-w-xs truncate">
                                  {generatePersonalUrl(guest.name)}
                                </td>
                                <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenWhatsApp(guest.name)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition shadow-sm"
                                    title="Kirim Pesan WhatsApp"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>WhatsApp</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyLink(guest.name)}
                                    className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                                    title="Salin Link Personal Tamu"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>Salin</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGuest(guest.id)}
                                    className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                    title="Hapus Tamu"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* RSVP & WISHES RECAP */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* RSVP Card */}
                <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <h3 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Konfirmasi Hadir (RSVP)</span>
                    </h3>
                    <span className="text-xs font-semibold text-stone-500">{totalRsvps} Respon Masuk</span>
                  </div>

                  {totalRsvps === 0 ? (
                    <p className="text-xs text-stone-500 py-6 text-center">
                      Belum ada tamu yang mengirimkan konfirmasi kehadiran. Tautan RSVP tersedia di bagian bawah undangan tamu.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {activeInvitation.rsvps?.map((rsvp) => (
                        <div
                          key={rsvp.id}
                          className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/70 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-stone-900">{rsvp.guest_name}</p>
                            <p className="text-[11px] text-stone-500">
                              {rsvp.guest_count} Orang {rsvp.notes ? `• ${rsvp.notes}` : ''}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                              rsvp.attendance === 'attending'
                                ? 'bg-emerald-100 text-emerald-800'
                                : rsvp.attendance === 'not_attending'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {rsvp.attendance === 'attending'
                              ? 'Hadir'
                              : rsvp.attendance === 'not_attending'
                              ? 'Tidak Hadir'
                              : 'Ragu-ragu'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Wishes Wall Card */}
                <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <h3 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                      <MessageSquareHeart className="w-5 h-5 text-amber-700" />
                      <span>Buku Doa &amp; Ucapan ({totalWishes})</span>
                    </h3>
                  </div>

                  {totalWishes === 0 ? (
                    <p className="text-xs text-stone-500 py-6 text-center">
                      Belum ada doa atau ucapan masuk dari para tamu.
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {activeInvitation.wishes?.map((wsh) => (
                        <div key={wsh.id} className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/70 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-stone-900">{wsh.sender_name}</span>
                            <span className="text-[10px] text-amber-800 font-semibold">{wsh.relationship}</span>
                          </div>
                          <p className="text-xs text-stone-600 italic font-serif leading-relaxed">
                            &ldquo;{wsh.message}&rdquo;
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* QUICK TEMPLATE SWITCHER MODAL */}
      {showTemplateModal && activeInvitation && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-amber-800" />
                <h3 className="font-serif font-bold text-xl text-stone-900">
                  Ganti Desain Template Undangan
                </h3>
              </div>
              <button
                onClick={() => setShowTemplateModal(false)}
                className="text-stone-400 hover:text-stone-700 text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Seluruh data pernikahan, nama mempelai, jadwal acara, dan ucapan tamu akan tetap tersimpan aman. Hanya gaya visual, ornamen, dan tipografi yang berganti sesuai template yang dipilih.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => handleSwitchTemplate(tpl.id)}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between space-y-3 ${
                    activeInvitation.template_id === tpl.id
                      ? 'border-amber-800 bg-amber-50/50'
                      : 'border-stone-200 hover:border-stone-400 bg-stone-50/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        {tpl.theme_config.layout.toUpperCase()} STYLE
                      </span>
                      {activeInvitation.template_id === tpl.id && (
                        <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Aktif
                        </span>
                      )}
                    </div>
                    <h4 className="font-serif font-bold text-base text-stone-900">{tpl.name}</h4>
                    <p className="text-xs text-stone-500 line-clamp-2">{tpl.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={switchingTemplate || activeInvitation.template_id === tpl.id}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeInvitation.template_id === tpl.id
                        ? 'bg-amber-800 text-white opacity-90'
                        : 'bg-stone-900 hover:bg-stone-800 text-white'
                    }`}
                  >
                    {activeInvitation.template_id === tpl.id ? 'Template Sedang Aktif' : 'Terapkan Desain Ini'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
