'use client';

import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/lib/auth-context';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { signGuestLink } from '@/lib/guest-link';
import { Invitation, Template, Guest, Payment } from '@/types';
import {
  PlusCircle,
  Eye,
  Edit3,
  Share2,
  Trash2,
  Users,
  MessageSquareHeart,
  Copy,
  Check,
  Send,
  Lock,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  UserPlus,
  ListPlus,
  FileSpreadsheet,
  Download,
  Search,
  CheckCheck,
  LayoutDashboard,
  LogOut,
  Home,
  Menu,
  X,
  Calendar,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type CustomerTab = 'overview' | 'guests' | 'rsvp' | 'wishes';

export default function CustomerDashboardPage() {
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const mainRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<CustomerTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [userPayments, setUserPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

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

  // Filters
  const [guestSearchQuery, setGuestSearchQuery] = useState('');
  const [guestCategoryFilter, setGuestCategoryFilter] = useState('all');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'attending' | 'not_attending' | 'uncertain'>('all');
  const [wishSearch, setWishSearch] = useState('');

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const [allInvs, tplData, allPayments] = await Promise.all([
          storageAdapter.getInvitations(undefined, 'admin'),
          storageAdapter.getTemplates(true),
          storageAdapter.getPayments(),
        ]);

        const userInvs = allInvs.filter((inv) => inv.user_id === user.id);
        let myPayments = allPayments.filter((p) => p.user_id === user.id);

        // Auto-sync any pending Midtrans gateway payment directly with Midtrans Status API
        const pendingMidtrans = myPayments.filter(
          (p) => p.status === 'pending' && p.provider === 'midtrans' && p.gateway_order_id
        );
        if (pendingMidtrans.length > 0) {
          const synced = await Promise.all(
            pendingMidtrans.map(async (p) => {
              try {
                const res = await fetch(
                  `/api/payment/midtrans/status?orderId=${encodeURIComponent(p.gateway_order_id || '')}`
                );
                const json = (await res.json()) as { status?: 'pending' | 'settled' | 'cancelled' };
                if (json.status && json.status !== 'pending') {
                  const updated = await storageAdapter.updatePayment(p.id, { status: json.status });
                  return updated || { ...p, status: json.status };
                }
              } catch {
                // ignore network error
              }
              return p;
            })
          );
          myPayments = myPayments.map((p) => synced.find((s) => s.id === p.id) || p);
        }

        setInvitations(userInvs);
        setTemplates(tplData);
        setUserPayments(myPayments);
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

  useEffect(() => {
    if (typeof window === 'undefined' || !mainRef.current || loading) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.cust-kpi-reveal', {
          y: 16,
          opacity: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power2.out',
        });
      }, mainRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [loading, activeTab]);

  const toggleStatus = async (inv: Invitation) => {
    if (!inv.paid && inv.status === 'draft') {
      alert(
        'Pembayaran Anda masih menunggu verifikasi Admin (SeaBank 901172632743). Undangan dapat diterbitkan setelah Admin mengonfirmasi lunas.'
      );
      return;
    }
    const newStatus = inv.status === 'published' ? 'draft' : 'published';
    const updated = await storageAdapter.updateInvitation(inv.id, { status: newStatus });
    if (updated) {
      setInvitations(invitations.map((i) => (i.id === inv.id ? updated : i)));
    }
  };

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mavena.id';

  const generatePersonalUrl = (rawName: string) => {
    if (!activeInvitation) return '';
    const trimmed = rawName.trim();
    if (!trimmed) {
      return `${baseUrl}/invitation/${activeInvitation.slug}`;
    }
    const matchedGuest = (activeInvitation.guests || []).find(
      (g) => g.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    const guestKey = matchedGuest?.unique_token || matchedGuest?.id;
    if (guestKey) {
      return `${baseUrl}/invitation/${activeInvitation.slug}?k=${encodeURIComponent(guestKey)}`;
    }
    const sig = signGuestLink(activeInvitation.slug, trimmed);
    return `${baseUrl}/invitation/${activeInvitation.slug}?to=${encodeURIComponent(
      trimmed
    )}&sig=${sig}`;
  };

  const generateWhatsAppMessage = (rawName: string) => {
    if (!activeInvitation) return '';
    const groom = activeInvitation.content?.groom_nickname || 'Mempelai Pria';
    const bride = activeInvitation.content?.bride_nickname || 'Mempelai Wanita';
    const link = generatePersonalUrl(rawName);
    const targetName = rawName.trim() || 'Bapak/Ibu/Saudara/i';

    if (waGreetingStyle === 'casual') {
      return `Halo ${targetName},\n\nKabar bahagia untuk kita semua. Kami mengundang Anda untuk hadir dan berbagi kebahagiaan di hari pernikahan kami:\n\n*The Wedding of ${groom} & ${bride}*\n\nBuka undangan personal melalui tautan berikut:\n${link}\n\nKehadiran dan doa restu Anda sangat berarti bagi kami.\n\nSalam hangat,\n${groom} & ${bride}`;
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

  const parseBulkNames = (raw: string): string[] => {
    if (!raw.trim()) return [];
    return raw
      .split(/[\n,]+/)
      .map((item) => item.replace(/^[\s\d\-.*•)]+\.?\s*/, '').trim())
      .filter((name) => name.length > 0 && !/^[-_=+*#]+$/.test(name))
      .filter((name, idx, self) => self.indexOf(name) === idx);
  };

  const detectedBulkNames = parseBulkNames(bulkGuestText);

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
        setBulkSuccessMsg(`Berhasil menambahkan ${added.length} nama tamu ke buku tamu.`);
        setBulkGuestText('');
        setTimeout(() => setBulkSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Failed to save bulk guests:', err);
    } finally {
      setSavingBulk(false);
    }
  };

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

  const handleExportTxt = () => {
    if (!activeInvitation) return;
    const guests = activeInvitation.guests || [];
    if (guests.length === 0) return;

    const groom = activeInvitation.content?.groom_nickname || 'Mempelai Pria';
    const bride = activeInvitation.content?.bride_nickname || 'Mempelai Wanita';
    const lines = [
      `DAFTAR TAUTAN UNDANGAN PERNIKAHAN — MAVENΑ`,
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

  // Role Gate
  if (role === 'guest') {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#FFFFFF] p-10 border border-[#DFD5C7] shadow-xl text-center space-y-5">
          <div className="w-14 h-14 bg-[#FAF7F2] border border-[#DFD5C7] flex items-center justify-center text-[#8C6239] mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#8C6239] font-semibold block mb-1">
              MAVENA Couple Portal
            </span>
            <h2 className="text-2xl font-bodoni font-bold text-[#1A1714]">
              Akses Khusus Calon Pengantin
            </h2>
          </div>
          <p className="text-xs text-[#6B5F52] leading-relaxed">
            Anda saat ini mengakses sebagai <strong>Guest</strong>. Silakan masuk sebagai Customer untuk mengelola undangan pernikahan Anda.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/login"
              className="w-full py-3 px-4 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.18em] font-semibold transition-colors"
            >
              Masuk ke Akun
            </Link>
            <Link
              href="/templates"
              className="w-full py-3 px-4 border border-[#DFD5C7] text-[#1A1714] text-[11px] uppercase tracking-[0.18em] font-semibold hover:border-[#8C6239] transition-colors"
            >
              Lihat Koleksi Template
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalRsvps = activeInvitation?.rsvps?.length || 0;
  const attendingRsvps = activeInvitation?.rsvps?.filter((r) => r.attendance === 'attending').length || 0;
  const totalGuestsSaved = activeInvitation?.guests?.length || 0;
  const totalWishes = activeInvitation?.wishes?.length || 0;

  const sidebarItems: { id: CustomerTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'guests', label: 'Tamu & Tautan', icon: <Share2 className="w-4 h-4" />, badge: totalGuestsSaved },
    { id: 'rsvp', label: 'Konfirmasi RSVP', icon: <CheckCircle2 className="w-4 h-4" />, badge: totalRsvps },
    { id: 'wishes', label: 'Buku Doa', icon: <MessageSquareHeart className="w-4 h-4" />, badge: totalWishes },
  ];

  const coupleTitle = activeInvitation
    ? `${activeInvitation.content?.groom_nickname || 'Mempelai Pria'} & ${
        activeInvitation.content?.bride_nickname || 'Mempelai Wanita'
      }`
    : user?.full_name || 'Calon Pengantin';

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-7 border-b border-[#2E2924]">
        <Link href="/" className="block">
          <span className="font-bodoni text-2xl font-bold tracking-[0.22em] text-[#FAF7F2] block leading-none uppercase">
            MAVENA
          </span>
          <span className="text-[9px] uppercase tracking-[0.3em] text-[#C49E65] mt-1.5 block font-semibold">
            Couple Atelier
          </span>
        </Link>
      </div>

      <nav data-lenis-prevent className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
        {sidebarItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileSidebarOpen(false);
              }}
              className={`relative w-full flex items-center justify-between px-4 py-3 text-xs font-medium transition-colors cursor-pointer z-10 ${
                isActive ? 'text-[#1A1714] font-semibold' : 'text-[#B8AFA3] hover:text-[#FAF7F2]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="customer-sidebar-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 bg-[#FAF7F2] -z-10"
                />
              )}
              <span className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 ${
                    isActive ? 'bg-[#1A1714] text-[#FAF7F2]' : 'bg-[#26211C] text-[#9E9488]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {activeInvitation && (
          <div className="pt-6 mt-6 border-t border-[#2E2924] space-y-1">
            <span className="px-4 text-[9px] uppercase tracking-[0.25em] text-[#7D756B] block mb-2">
              Akses Cepat
            </span>
            <Link
              href={`/dashboard/invitations/${activeInvitation.id}/edit`}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-[#D8D0C5] hover:text-[#C49E65] transition-colors"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Data Acara</span>
            </Link>
            <Link
              href={`/invitation/${activeInvitation.slug}`}
              target="_blank"
              className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-[#D8D0C5] hover:text-[#C49E65] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Buka Undangan</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="px-4 py-5 border-t border-[#2E2924] space-y-2.5">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 bg-[#8C6239] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {user?.full_name?.charAt(0) || 'M'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#FAF7F2] truncate">{user?.full_name}</p>
            <p className="text-[10px] text-[#9E9488] truncate">{user?.email}</p>
          </div>
        </div>
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#B8AFA3] hover:text-[#FAF7F2] transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Halaman Utama</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            router.push('/');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-rose-400 hover:text-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#1A1714] w-full overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-68 bg-[#1A1714] text-[#FAF7F2] flex-col shrink-0 sticky top-0 h-screen border-r border-[#2E2924]">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-[#1A1714]/75 backdrop-blur-sm flex"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              data-lenis-prevent
              className="w-72 bg-[#1A1714] text-[#FAF7F2] h-full relative overflow-y-auto"
            >
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="absolute top-5 right-4 p-2 text-[#B8AFA3] hover:text-white cursor-pointer"
                aria-label="Tutup Menu"
              >
                <X className="w-5 h-5" />
              </button>
              {sidebarContent}
            </motion.aside>
            <div className="flex-1" onClick={() => setMobileSidebarOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <main ref={mainRef} className="flex-1 min-w-0 flex flex-col">
        {/* Top Atelier Header */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E2DDD3] px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 border border-[#DFD5C7] bg-white text-[#1A1714] cursor-pointer"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold block">
                Dashboard Pengantin
              </span>
              <h1 className="text-lg sm:text-2xl font-bodoni font-normal text-[#1A1714] truncate">
                {coupleTitle}
              </h1>
            </div>
          </div>

          {activeInvitation && (
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/invitation/${activeInvitation.slug}`}
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#DFD5C7] bg-white hover:border-[#8C6239] text-[#1A1714] text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-[#8C6239]" />
                <span>Pratinjau</span>
              </Link>
              <Link
                href={`/dashboard/invitations/${activeInvitation.id}/edit`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Acara</span>
              </Link>
            </div>
          )}
        </header>

        <div className="p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-8 flex-1">
          {loading ? (
            <div className="py-24 text-center text-xs uppercase tracking-[0.2em] text-[#6B5F52]">
              <div className="w-8 h-8 border-2 border-[#8C6239] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Memuat data pernikahan Anda...
            </div>
          ) : !activeInvitation ? (
            (() => {
              const settledPayment = userPayments.find((p) => p.status === 'settled');
              const pendingPayment = userPayments.find((p) => p.status === 'pending');
              const cancelledPayment = userPayments.find((p) => p.status === 'cancelled');

              if (settledPayment) {
                const purchasedTpl = templates.find((t) => t.id === settledPayment.template_id);
                return (
                  <div className="bg-[#FFFFFF] border border-[#DFD5C7] p-10 sm:p-12 text-center max-w-xl mx-auto space-y-5 my-12">
                    <div className="w-12 h-12 mx-auto bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.3em] text-emerald-700 font-bold block">
                      Pembayaran Terverifikasi (Lunas)
                    </span>
                    <h2 className="text-3xl font-bodoni font-normal text-[#1A1714]">
                      Siap Membuat Undangan Anda
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6B5F52] leading-relaxed">
                      Pembayaran untuk edisi <strong>{purchasedTpl?.name || 'Undangan Pilihan'}</strong> telah dikonfirmasi oleh Admin. Klik tombol di bawah untuk mulai mengisi data pernikahan Anda.
                    </p>
                    <Link
                      href={`/dashboard/invitations/create?templateId=${settledPayment.template_id || ''}&paymentId=${settledPayment.id}`}
                      className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Buat Undangan Sekarang</span>
                    </Link>
                  </div>
                );
              }

              if (pendingPayment) {
                const pendingTpl = templates.find((t) => t.id === pendingPayment.template_id);
                const isMidtrans = pendingPayment.provider === 'midtrans';
                return (
                  <div className="bg-[#FFFFFF] border border-[#DFD5C7] p-10 sm:p-12 text-center max-w-xl mx-auto space-y-5 my-12">
                    <div className="w-12 h-12 mx-auto bg-amber-50 border border-amber-200 flex items-center justify-center text-[#8C6239]">
                      <Clock className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-bold block">
                      {isMidtrans ? 'Menunggu Pembayaran Midtrans' : 'Menunggu Konfirmasi Admin'}
                    </span>
                    <h2 className="text-3xl font-bodoni font-normal text-[#1A1714]">
                      {isMidtrans
                        ? 'Selesaikan Pembayaran Otomatis'
                        : 'Bukti Transfer Sedang Diverifikasi'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6B5F52] leading-relaxed">
                      {isMidtrans ? (
                        <>
                          Transaksi <strong>{pendingTpl?.name || 'Undangan Pilihan'}</strong> (Rp{' '}
                          {pendingPayment.amount.toLocaleString('id-ID')}) menunggu penyelesaian Virtual Account / QRIS di Midtrans. Begitu terbayar, pembuatan undangan terbuka <strong>otomatis tanpa menunggu Admin</strong>.
                        </>
                      ) : (
                        <>
                          Terima kasih telah mengirimkan bukti transfer SeaBank untuk edisi{' '}
                          <strong>{pendingTpl?.name || 'Undangan Pilihan'}</strong> (Rp{' '}
                          {pendingPayment.amount.toLocaleString('id-ID')}). Pembuatan undangan akan terbuka otomatis begitu Admin mengonfirmasi pembayaran Anda.
                        </>
                      )}
                    </p>
                    <div className="p-4 bg-[#FAF7F2] border border-[#E5DDD0] text-xs text-left space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#6B5F52]">ID Transaksi</span>
                        <span className="font-mono font-semibold text-[#1A1714]">
                          {pendingPayment.gateway_order_id || pendingPayment.id}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B5F52]">Metode</span>
                        <span className="font-semibold text-[#1A1714] uppercase">
                          {isMidtrans ? 'Midtrans (VA / QRIS)' : pendingPayment.sender_name || 'SeaBank'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B5F52]">Status</span>
                        <span className="uppercase font-bold text-[#8C6239]">
                          {isMidtrans ? 'Menunggu Pembayaran' : 'Pending Verifikasi'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (isMidtrans && pendingPayment.gateway_order_id) {
                          const res = await fetch(
                            `/api/payment/midtrans/status?orderId=${encodeURIComponent(
                              pendingPayment.gateway_order_id
                            )}`
                          );
                          const json = (await res.json()) as {
                            status?: 'pending' | 'settled' | 'cancelled';
                          };
                          if (json.status && json.status !== 'pending') {
                            const updated = await storageAdapter.updatePayment(pendingPayment.id, {
                              status: json.status,
                            });
                            setUserPayments((prev) =>
                              prev.map((p) =>
                                p.id === pendingPayment.id
                                  ? updated || { ...p, status: json.status! }
                                  : p
                              )
                            );
                            return;
                          }
                        }
                        window.location.reload();
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 border border-[#DFD5C7] bg-[#FAF7F2] hover:border-[#8C6239] text-[#1A1714] text-xs uppercase tracking-[0.16em] font-semibold cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isMidtrans ? 'Cek Status Pembayaran Otomatis' : 'Cek Status Verifikasi'}</span>
                    </button>
                  </div>
                );
              }

              if (cancelledPayment) {
                return (
                  <div className="bg-[#FFFFFF] border border-[#DFD5C7] p-10 sm:p-12 text-center max-w-xl mx-auto space-y-5 my-12">
                    <div className="w-12 h-12 mx-auto bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.3em] text-rose-700 font-bold block">
                      Pembayaran Dibatalkan
                    </span>
                    <h2 className="text-3xl font-bodoni font-normal text-[#1A1714]">
                      Verifikasi Pembayaran Ditolak
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6B5F52] leading-relaxed">
                      Pembayaran sebelumnya ditolak atau dibatalkan oleh Admin. Silakan pilih template kembali dan unggah bukti transfer SeaBank yang valid.
                    </p>
                    <Link
                      href="/templates"
                      className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Pilih Template &amp; Checkout Ulang</span>
                    </Link>
                  </div>
                );
              }

              return (
                <div className="bg-[#FFFFFF] border border-[#DFD5C7] p-12 text-center max-w-xl mx-auto space-y-5 my-12">
                  <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block">
                    Mulai Perjalanan
                  </span>
                  <h2 className="text-3xl font-bodoni font-normal text-[#1A1714]">
                    Buat Undangan Pernikahan Anda
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B5F52] leading-relaxed">
                    Anda belum memiliki undangan pernikahan aktif. Pilih salah satu edisi kurasi kami dan selesaikan pembayaran untuk memulai.
                  </p>
                  <Link
                    href="/templates"
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Pilih Template &amp; Mulai</span>
                  </Link>
                </div>
              );
            })()
          ) : (
            <AnimatePresence mode="wait">
              {/* TAB: OVERVIEW */}
              {activeTab === 'overview' && (
                <motion.div
                  key="tab-overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-8"
                >
                  {/* KPI Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="cust-kpi-reveal bg-[#FFFFFF] border border-[#DFD5C7] p-5 space-y-1">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B5F52] block">
                        Total Kunjungan
                      </span>
                      <p className="text-3xl font-bodoni text-[#1A1714]">
                        {activeInvitation.views_count || 0}
                      </p>
                    </div>
                    <div className="cust-kpi-reveal bg-[#FFFFFF] border border-[#DFD5C7] p-5 space-y-1">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B5F52] block">
                        Tamu Terdaftar
                      </span>
                      <p className="text-3xl font-bodoni text-[#8C6239]">{totalGuestsSaved}</p>
                    </div>
                    <div className="cust-kpi-reveal bg-[#FFFFFF] border border-[#DFD5C7] p-5 space-y-1">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B5F52] block">
                        RSVP Hadir
                      </span>
                      <p className="text-3xl font-bodoni text-emerald-700">{attendingRsvps}</p>
                    </div>
                    <div className="cust-kpi-reveal bg-[#FFFFFF] border border-[#DFD5C7] p-5 space-y-1">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B5F52] block">
                        Ucapan &amp; Doa
                      </span>
                      <p className="text-3xl font-bodoni text-[#1A1714]">{totalWishes}</p>
                    </div>
                  </div>

                  {/* Primary Invitation Card */}
                  <div className="bg-[#1A1714] text-[#FAF7F2] border border-[#2E2924] p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-bold border ${
                            activeInvitation.status === 'published'
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                          }`}
                        >
                          {activeInvitation.status === 'published' ? 'Terbit (Live)' : 'Draf'}
                        </span>
                        <span className="px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold bg-white/5 border border-white/10 text-[#C49E65]">
                          Edisi: {activeInvitation.template?.name || 'Lumière Editorial'}
                        </span>
                        <span
                          className={`px-3 py-1 text-[10px] uppercase tracking-[0.2em] font-semibold border ${
                            activeInvitation.paid
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                          }`}
                        >
                          {activeInvitation.paid ? 'Lunas' : 'Menunggu Verifikasi Pembayaran'}
                        </span>
                      </div>

                      <div>
                        <h2 className="text-3xl sm:text-4xl font-bodoni font-normal text-[#FAF7F2]">
                          {activeInvitation.title}
                        </h2>
                        <p className="text-xs text-[#B8AFA3] mt-2 flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#C49E65]" />
                          <span>
                            {activeInvitation.event_date
                              ? new Date(activeInvitation.event_date).toLocaleDateString('id-ID', {
                                  weekday: 'long',
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })
                              : 'Tanggal belum diatur'}
                          </span>
                        </p>
                      </div>

                      <div className="p-3.5 bg-[#26211C] border border-[#3B342D] flex items-center justify-between gap-3">
                        <span className="text-xs font-mono text-[#D8D0C5] truncate">
                          {baseUrl}/invitation/{activeInvitation.slug}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyLink('')}
                          className="shrink-0 px-3 py-1.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[10px] uppercase tracking-[0.15em] font-semibold cursor-pointer transition-colors"
                        >
                          {copiedLink ? 'Tersalin' : 'Salin URL'}
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(activeInvitation)}
                        className="w-full py-3.5 px-5 bg-[#FAF7F2] hover:bg-[#EAE4DA] text-[#1A1714] text-[11px] uppercase tracking-[0.18em] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          {activeInvitation.status === 'published'
                            ? 'Alihkan ke Draf'
                            : 'Terbitkan Undangan Sekarang'}
                        </span>
                      </button>

                      <Link
                        href={`/dashboard/invitations/${activeInvitation.id}/edit`}
                        className="w-full py-3.5 px-5 bg-transparent border border-[#C49E65]/50 hover:border-[#C49E65] text-[#C49E65] text-[11px] uppercase tracking-[0.18em] font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Data Acara</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setActiveTab('guests')}
                        className="w-full py-3.5 px-5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.18em] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Kelola &amp; Sebar Daftar Tamu</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: GUESTS & LINK GENERATOR */}
              {activeTab === 'guests' && (
                <motion.div
                  key="tab-guests"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-8"
                >
                  <div className="bg-[#FFFFFF] border border-[#DFD5C7] p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.28em] text-[#8C6239] font-semibold block mb-1">
                          Generator Tautan Personal
                        </span>
                        <h2 className="text-2xl font-bodoni text-[#1A1714]">
                          Kirim Undangan dengan Nama Tamu
                        </h2>
                      </div>

                      {/* Shared Element Mode Switcher */}
                      <div className="p-1 bg-[#EFECE6] border border-[#E2DDD3] flex items-center relative self-start sm:self-center">
                        {(
                          [
                            { id: 'bulk', label: 'Banyak Nama', icon: <ListPlus className="w-3.5 h-3.5" /> },
                            { id: 'single', label: 'Satu Nama', icon: <UserPlus className="w-3.5 h-3.5" /> },
                          ] as const
                        ).map((modeTab) => {
                          const isActive = guestInputMode === modeTab.id;
                          return (
                            <button
                              key={modeTab.id}
                              type="button"
                              onClick={() => setGuestInputMode(modeTab.id)}
                              className={`relative px-4 py-2 text-[11px] uppercase tracking-[0.12em] font-bold flex items-center gap-1.5 cursor-pointer z-10 transition-colors ${
                                isActive ? 'text-white' : 'text-[#4A4239] hover:text-[#1A1714]'
                              }`}
                            >
                              {isActive && (
                                <motion.span
                                  layoutId="guest-mode-pill"
                                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                                  className="absolute inset-0 bg-[#8C6239] -z-10"
                                />
                              )}
                              {modeTab.icon}
                              <span>{modeTab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <AnimatePresence>
                      {bulkSuccessMsg && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{bulkSuccessMsg}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {guestInputMode === 'bulk' ? (
                      <div className="bg-[#FAF7F2] border border-[#E5DDD0] p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5DDD0]">
                          <div>
                            <h3 className="text-sm font-bold text-[#1A1714] flex items-center gap-2">
                              <FileSpreadsheet className="w-4 h-4 text-[#8C6239]" />
                              <span>Tempel Daftar Nama Sekaligus</span>
                            </h3>
                            <p className="text-[11px] text-[#6B5F52] mt-0.5">
                              Pisahkan setiap nama dengan baris baru atau koma. Nomor urut otomatis dibersihkan.
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-[#8C6239] bg-white border border-[#DFD5C7] px-3 py-1 self-start">
                            {detectedBulkNames.length} Nama Terdeteksi
                          </span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                          <div className="lg:col-span-8 space-y-3">
                            <textarea
                              rows={6}
                              placeholder={`Contoh:\nBpk. Hendrawan & Istri\nKeluarga dr. Farah Maharani\nSahabat Dimas Wicaksono`}
                              value={bulkGuestText}
                              onChange={(e) => setBulkGuestText(e.target.value)}
                              className="w-full p-4 border border-[#DFD5C7] bg-white text-xs sm:text-sm font-mono text-[#1A1714] placeholder:text-[#9E9488] focus:outline-none focus:border-[#8C6239]"
                            />

                            {detectedBulkNames.length > 0 && (
                              <div className="p-3.5 bg-white border border-[#E5DDD0] space-y-2">
                                <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-[#6B5F52]">
                                  Pratinjau Terbaca:
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {detectedBulkNames.slice(0, 8).map((name, idx) => (
                                    <span
                                      key={idx}
                                      className="px-2.5 py-1 bg-[#FAF7F2] border border-[#E5DDD0] text-[#1A1714] text-[11px] font-medium"
                                    >
                                      {name}
                                    </span>
                                  ))}
                                  {detectedBulkNames.length > 8 && (
                                    <span className="px-2.5 py-1 bg-[#EFECE6] text-[#6B5F52] text-[11px] font-medium">
                                      +{detectedBulkNames.length - 8} lainnya
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="lg:col-span-4 flex flex-col justify-between space-y-4">
                            <div className="space-y-3">
                              <div>
                                <label className="block text-[10px] uppercase tracking-[0.15em] font-semibold text-[#4A4239] mb-1.5">
                                  Kategori Tamu
                                </label>
                                <select
                                  value={bulkCategory}
                                  onChange={(e) => setBulkCategory(e.target.value)}
                                  className="w-full px-3 py-2.5 border border-[#DFD5C7] bg-white text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                                >
                                  <option value="Keluarga & Sahabat">Keluarga &amp; Sahabat</option>
                                  <option value="Teman Kerja / Rekan">Teman Kerja / Rekan</option>
                                  <option value="Tamu Kehormatan (VIP)">Tamu Kehormatan (VIP)</option>
                                  <option value="Tetangga / Kerabat">Tetangga / Kerabat</option>
                                </select>
                              </div>

                              <div className="p-3.5 bg-white border border-[#E5DDD0] text-[11px] text-[#6B5F52] space-y-1">
                                <p className="font-semibold text-[#1A1714]">Catatan Praktis</p>
                                <p>Salin langsung kolom nama dari file Excel atau Google Spreadsheet lalu tempel di sini.</p>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={savingBulk || detectedBulkNames.length === 0}
                              onClick={handleSaveBulkGuests}
                              className="w-full py-3.5 px-4 bg-[#8C6239] hover:bg-[#724E2C] disabled:opacity-50 text-white text-xs uppercase tracking-[0.14em] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                            >
                              <ListPlus className="w-4 h-4" />
                              <span>
                                {savingBulk
                                  ? 'Menyimpan...'
                                  : `Simpan ${detectedBulkNames.length || 0} Tamu`}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-7 space-y-5">
                          <div>
                            <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                              Nama Tamu yang Diundang *
                            </label>
                            <input
                              type="text"
                              placeholder="Contoh: Bpk. Hendrawan & Istri"
                              value={guestNameInput}
                              onChange={(e) => setGuestNameInput(e.target.value)}
                              className="w-full px-4 py-3 border border-[#DFD5C7] bg-white text-sm text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                                Kategori Tamu
                              </label>
                              <select
                                value={guestCategory}
                                onChange={(e) => setGuestCategory(e.target.value)}
                                className="w-full px-3.5 py-2.5 border border-[#DFD5C7] text-xs text-[#1A1714] bg-white focus:outline-none"
                              >
                                <option value="Keluarga & Sahabat">Keluarga &amp; Sahabat</option>
                                <option value="Teman Kerja / Rekan">Teman Kerja / Rekan</option>
                                <option value="Tamu Kehormatan (VIP)">Tamu Kehormatan (VIP)</option>
                                <option value="Tetangga / Kerabat">Tetangga / Kerabat</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                                Gaya Salam WhatsApp
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setWaGreetingStyle('formal')}
                                  className={`py-2 px-3 text-xs font-semibold border transition cursor-pointer ${
                                    waGreetingStyle === 'formal'
                                      ? 'bg-[#8C6239] text-white border-[#8C6239]'
                                      : 'bg-[#FAF7F2] text-[#4A4239] border-[#DFD5C7]'
                                  }`}
                                >
                                  Resmi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setWaGreetingStyle('casual')}
                                  className={`py-2 px-3 text-xs font-semibold border transition cursor-pointer ${
                                    waGreetingStyle === 'casual'
                                      ? 'bg-[#8C6239] text-white border-[#8C6239]'
                                      : 'bg-[#FAF7F2] text-[#4A4239] border-[#DFD5C7]'
                                  }`}
                                >
                                  Santai
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="p-4 bg-[#FAF7F2] border border-[#E5DDD0] space-y-2">
                            <span className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#6B5F52] block">
                              Tautan Personal:
                            </span>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                readOnly
                                value={generatePersonalUrl(guestNameInput)}
                                className="w-full px-3 py-2 bg-white border border-[#DFD5C7] text-xs font-mono text-[#1A1714] select-all"
                              />
                              <button
                                type="button"
                                onClick={() => handleCopyLink(guestNameInput)}
                                className="shrink-0 px-3.5 py-2 bg-[#1A1714] hover:bg-[#8C6239] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                              >
                                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedLink ? 'Tersalin' : 'Salin'}</span>
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => handleOpenWhatsApp(guestNameInput)}
                              className="flex-1 py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              <Send className="w-4 h-4" />
                              <span>Kirim WhatsApp</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyWa(guestNameInput)}
                              className="py-3 px-4 border border-[#DFD5C7] bg-[#FAF7F2] hover:bg-[#EFECE6] text-[#1A1714] text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              {copiedWa ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedWa ? 'Teks Tersalin' : 'Salin Pesan'}</span>
                            </button>

                            {guestNameInput.trim() && (
                              <button
                                type="button"
                                disabled={savingGuest}
                                onClick={handleSaveGuest}
                                className="py-3 px-4 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                              >
                                <UserPlus className="w-4 h-4" />
                                <span>{savingGuest ? 'Menyimpan...' : 'Simpan Tamu'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="lg:col-span-5 bg-[#FAF7F2] p-6 border border-[#E5DDD0] text-center space-y-4">
                          <span className="text-[10px] uppercase tracking-[0.22em] text-[#8C6239] font-semibold block pb-2 border-b border-[#E5DDD0]">
                            Simulasi Amplop Tamu
                          </span>
                          <div className="bg-white border border-[#DFD5C7] p-6 space-y-4 text-center">
                            <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold block">
                              The Wedding of
                            </span>
                            <h3 className="text-2xl font-bodoni text-[#1A1714]">
                              {activeInvitation.content?.groom_nickname || 'Arya'} &amp;{' '}
                              {activeInvitation.content?.bride_nickname || 'Dinda'}
                            </h3>
                            <div className="p-3 bg-[#FAF7F2] border border-[#E5DDD0]">
                              <p className="text-[10px] text-[#6B5F52] mb-0.5">Kepada Yth:</p>
                              <p className="text-sm font-bodoni font-bold text-[#1A1714]">
                                {guestNameInput.trim() || 'Nama Tamu'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SAVED GUESTS LIST */}
                    <div className="pt-6 border-t border-[#E5DDD0] space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <h3 className="font-bodoni font-bold text-lg text-[#1A1714] flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#8C6239]" />
                          <span>Buku Tamu Tersimpan ({totalGuestsSaved})</span>
                        </h3>

                        {totalGuestsSaved > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={handleCopyAllLinks}
                              className="px-3.5 py-2 border border-[#DFD5C7] bg-[#FAF7F2] hover:border-[#8C6239] text-[#1A1714] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            >
                              {copiedAllLinks ? <CheckCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedAllLinks ? 'Semua Link Tersalin' : 'Salin Semua Link'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={handleExportTxt}
                              className="px-3.5 py-2 bg-[#1A1714] hover:bg-[#8C6239] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Unduh TXT</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {totalGuestsSaved > 0 && (
                        <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#FAF7F2] p-3 border border-[#E5DDD0]">
                          <div className="relative flex-1 w-full">
                            <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              placeholder="Cari nama tamu..."
                              value={guestSearchQuery}
                              onChange={(e) => setGuestSearchQuery(e.target.value)}
                              className="w-full pl-9 pr-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                            />
                          </div>
                          <select
                            value={guestCategoryFilter}
                            onChange={(e) => setGuestCategoryFilter(e.target.value)}
                            className="w-full sm:w-auto px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none"
                          >
                            <option value="all">Semua Kategori</option>
                            <option value="Keluarga & Sahabat">Keluarga &amp; Sahabat</option>
                            <option value="Teman Kerja / Rekan">Teman Kerja / Rekan</option>
                            <option value="Tamu Kehormatan (VIP)">Tamu Kehormatan (VIP)</option>
                            <option value="Tetangga / Kerabat">Tetangga / Kerabat</option>
                          </select>
                        </div>
                      )}

                      {totalGuestsSaved === 0 ? (
                        <div className="p-8 bg-[#FAF7F2] border border-dashed border-[#DFD5C7] text-center text-xs text-[#6B5F52]">
                          Belum ada tamu tersimpan. Gunakan mode <strong>Banyak Nama</strong> di atas untuk menambahkan daftar tamu.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-[#E5DDD0]">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[#6B5F52] uppercase tracking-[0.12em] text-[10px]">
                              <tr>
                                <th className="p-3.5">No</th>
                                <th className="p-3.5">Nama Tamu</th>
                                <th className="p-3.5">Kategori</th>
                                <th className="p-3.5">Tautan</th>
                                <th className="p-3.5 text-right">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5DDD0] bg-white">
                              {(activeInvitation.guests || [])
                                .filter((g) => {
                                  const matchesSearch = g.name.toLowerCase().includes(guestSearchQuery.toLowerCase());
                                  const matchesCat = guestCategoryFilter === 'all' || g.category === guestCategoryFilter;
                                  return matchesSearch && matchesCat;
                                })
                                .map((guest: Guest, index: number) => (
                                  <tr key={guest.id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                                    <td className="p-3.5 text-[#9E9488] font-mono w-10">{index + 1}</td>
                                    <td className="p-3.5 font-semibold text-[#1A1714]">{guest.name}</td>
                                    <td className="p-3.5">
                                      <span className="px-2 py-0.5 bg-[#FAF7F2] border border-[#E5DDD0] text-[#8C6239] text-[10px] font-medium">
                                        {guest.category}
                                      </span>
                                    </td>
                                    <td className="p-3.5 font-mono text-[11px] text-[#6B5F52] max-w-xs truncate">
                                      {generatePersonalUrl(guest.name)}
                                    </td>
                                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenWhatsApp(guest.name)}
                                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Send className="w-3 h-3" />
                                        <span>WhatsApp</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyLink(guest.name)}
                                        className="px-2.5 py-1 border border-[#DFD5C7] bg-[#FAF7F2] hover:border-[#8C6239] text-[#1A1714] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Copy className="w-3 h-3" />
                                        <span>Salin</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteGuest(guest.id)}
                                        className="p-1.5 text-[#9E9488] hover:text-rose-600 cursor-pointer"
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
                </motion.div>
              )}

              {/* TAB: RSVP */}
              {activeTab === 'rsvp' && (
                <motion.div
                  key="tab-rsvp"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="bg-[#FFFFFF] border border-[#DFD5C7] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.28em] text-[#8C6239] font-semibold block mb-1">
                        Kehadiran Tamu
                      </span>
                      <h2 className="text-2xl font-bodoni text-[#1A1714]">
                        Konfirmasi Hadir (RSVP)
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'Semua' },
                          { id: 'attending', label: 'Hadir' },
                          { id: 'not_attending', label: 'Tidak Hadir' },
                          { id: 'uncertain', label: 'Ragu' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setRsvpFilter(f.id)}
                          className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold border cursor-pointer transition-colors ${
                            rsvpFilter === f.id
                              ? 'bg-[#1A1714] text-[#FAF7F2] border-[#1A1714]'
                              : 'bg-[#FAF7F2] text-[#4A4239] border-[#DFD5C7]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {totalRsvps === 0 ? (
                    <p className="text-xs text-[#6B5F52] py-12 text-center">
                      Belum ada tamu yang mengirimkan konfirmasi kehadiran.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
                      {(activeInvitation.rsvps || [])
                        .filter((r) => rsvpFilter === 'all' || r.attendance === rsvpFilter)
                        .map((rsvp) => (
                          <div
                            key={rsvp.id}
                            className="p-4 bg-white flex items-center justify-between gap-4 text-xs"
                          >
                            <div>
                              <p className="font-bold text-[#1A1714] text-sm">{rsvp.guest_name}</p>
                              <p className="text-[11px] text-[#6B5F52] mt-0.5">
                                {rsvp.guest_count} Orang {rsvp.notes ? `• ${rsvp.notes}` : ''}
                              </p>
                            </div>
                            <span
                              className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-bold ${
                                rsvp.attendance === 'attending'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : rsvp.attendance === 'not_attending'
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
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
                </motion.div>
              )}

              {/* TAB: WISHES */}
              {activeTab === 'wishes' && (
                <motion.div
                  key="tab-wishes"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="bg-[#FFFFFF] border border-[#DFD5C7] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.28em] text-[#8C6239] font-semibold block mb-1">
                        Pesan &amp; Harapan
                      </span>
                      <h2 className="text-2xl font-bodoni text-[#1A1714]">
                        Buku Doa &amp; Ucapan ({totalWishes})
                      </h2>
                    </div>

                    {totalWishes > 0 && (
                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Cari ucapan atau pengirim..."
                          value={wishSearch}
                          onChange={(e) => setWishSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 border border-[#DFD5C7] bg-[#FAF7F2] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                        />
                      </div>
                    )}
                  </div>

                  {totalWishes === 0 ? (
                    <p className="text-xs text-[#6B5F52] py-12 text-center">
                      Belum ada doa atau ucapan masuk dari para tamu.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(activeInvitation.wishes || [])
                        .filter(
                          (w) =>
                            w.sender_name.toLowerCase().includes(wishSearch.toLowerCase()) ||
                            w.message.toLowerCase().includes(wishSearch.toLowerCase())
                        )
                        .map((wsh) => (
                          <div key={wsh.id} className="p-5 bg-[#FAF7F2] border border-[#E5DDD0] space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bodoni font-bold text-base text-[#1A1714]">
                                {wsh.sender_name}
                              </span>
                              <span className="text-[10px] uppercase tracking-[0.14em] text-[#8C6239] font-semibold">
                                {wsh.relationship}
                              </span>
                            </div>
                            <p className="text-xs text-[#4A4239] italic font-serif leading-relaxed">
                              &ldquo;{wsh.message}&rdquo;
                            </p>
                          </div>
                        ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </main>
    </div>
  );
}
