'use client';

import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/lib/auth-context';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import { AdminWavyChart } from '@/components/admin/AdminWavyChart';
import {
  Template,
  TemplateCategory,
  UserProfile,
  Invitation,
  Payment,
  PlatformStats,
  SecurityLog,
  UserRole,
} from '@/types';
import {
  Shield,
  LayoutGrid,
  Users,
  FileText,
  Settings,
  Plus,
  Eye,
  Trash2,
  CheckCircle,
  XCircle,
  Star,
  Lock,
  TrendingUp,
  MessageSquareHeart,
  CreditCard,
  DollarSign,
  LogOut,
  Home,
  ShieldAlert,
  Search,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  Bell,
  BellRing,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

function playAdminAlertChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.36);
    });
  } catch {
    // Ignore autoplay audio restrictions
  }
}

export const dynamic = 'force-dynamic';

type AdminTab = 'stats' | 'templates' | 'users' | 'invitations' | 'payments' | 'security' | 'settings';

const ITEMS_PER_PAGE = 8;

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, role, isLoading: authLoading, logout } = useAuth();
  const mainRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('stats');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [invitationsList, setInvitationsList] = useState<Invitation[]>([]);
  const [paymentsList, setPaymentsList] = useState<Payment[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Search, filter & pagination states
  const [tplSearch, setTplSearch] = useState('');
  const [tplFilter, setTplFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [invSearch, setInvSearch] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [invPage, setInvPage] = useState(1);

  const [paySearch, setPaySearch] = useState('');
  const [payStatusFilter, setPayStatusFilter] = useState<'all' | 'settled' | 'pending' | 'cancelled'>('all');
  const [payPage, setPayPage] = useState(1);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [userPage, setUserPage] = useState(1);

  const [secSearch, setSecSearch] = useState('');
  const [secSeverityFilter, setSecSeverityFilter] = useState<'all' | 'info' | 'warning' | 'critical'>('all');
  const [selectedPaymentProof, setSelectedPaymentProof] = useState<Payment | null>(null);

  // New Template Modal state
  const [newTemplateModal, setNewTemplateModal] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplSlug, setTplSlug] = useState('');
  const [tplPrice, setTplPrice] = useState('150000');
  const [tplDesc, setTplDesc] = useState('');
  const [tplThumb, setTplThumb] = useState(
    'https://images.unsplash.com/photo-1519741497674-611481863552?w=800'
  );
  const [tplLayout, setTplLayout] = useState<'editorial' | 'botanical' | 'royal' | 'celestial'>('editorial');
  const [tplCategory, setTplCategory] = useState('');

  // Platform settings state
  const [siteName, setSiteName] = useState('MAVENA Digital Atelier');
  const [supportEmail, setSupportEmail] = useState('concierge@mavena.id');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [paymentRetentionDays, setPaymentRetentionDays] = useState<0 | 7 | 30 | 90>(0);
  const [purgeNotice, setPurgeNotice] = useState<string | null>(null);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [livePaymentAlert, setLivePaymentAlert] = useState<Payment | null>(null);
  const [browserNotifEnabled, setBrowserNotifEnabled] = useState(false);
  const knownPaymentIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    async function loadAdminData() {
      try {
        const [statsData, tpls, cats, users, invs, pays, savedSettings, secLogs] = await Promise.all([
          storageAdapter.getPlatformStats(),
          storageAdapter.getTemplates(false),
          storageAdapter.getCategories(),
          storageAdapter.getUsers(),
          storageAdapter.getInvitations(undefined, 'admin'),
          storageAdapter.getPayments(),
          storageAdapter.getSettings(),
          storageAdapter.getSecurityLogs(),
        ]);

        const retention = savedSettings.paymentRetentionDays ?? 0;
        let finalPayments = pays;
        let finalStats = statsData;
        let finalLogs = secLogs;

        if (retention > 0) {
          const purgeResult = await storageAdapter.purgeExpiredPayments(retention);
          if (purgeResult.removedCount > 0) {
            finalPayments = purgeResult.remaining;
            finalStats = await storageAdapter.getPlatformStats();
            const purgeLog = await storageAdapter.addSecurityLog({
              event: 'PAYMENTS_AUTO_PURGED',
              actor_email: 'system',
              severity: 'info',
              details: `${purgeResult.removedCount} transaksi pembayaran lebih lama dari ${retention} hari dihapus otomatis.`,
            });
            finalLogs = [purgeLog, ...secLogs];
            setPurgeNotice(
              `${purgeResult.removedCount} riwayat pembayaran (> ${retention} hari) telah dihapus otomatis.`
            );
          }
        }

        setStats(finalStats);
        setTemplates(tpls);
        setCategories(cats);
        setUsersList(users);
        setInvitationsList(invs);
        setPaymentsList(finalPayments);
        knownPaymentIdsRef.current = new Set(finalPayments.map((p) => p.id));
        if (typeof window !== 'undefined' && 'Notification' in window) {
          setBrowserNotifEnabled(Notification.permission === 'granted');
        }
        setSecurityLogs(finalLogs);
        setSiteName(savedSettings.siteName);
        setSupportEmail(savedSettings.supportEmail);
        setMaintenanceMode(savedSettings.maintenanceMode);
        setPaymentRetentionDays(retention);
        if (cats.length > 0) setTplCategory(cats[0].id);
      } catch (err) {
        console.error('Error loading admin data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAdminData();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !mainRef.current || loading) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.admin-kpi-reveal', {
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

  // Poll new incoming payments every 15s for real-time sound & browser push notification
  useEffect(() => {
    if (role !== 'admin' || loading) return;

    const interval = setInterval(async () => {
      try {
        const latest = await storageAdapter.getPayments();
        const prevIds = knownPaymentIdsRef.current;
        if (!prevIds) {
          knownPaymentIdsRef.current = new Set(latest.map((p) => p.id));
          return;
        }
        const newlyArrived = latest.filter((p) => !prevIds.has(p.id));
        if (newlyArrived.length > 0) {
          newlyArrived.forEach((p) => prevIds.add(p.id));
          setPaymentsList(latest);
          const refreshedStats = await storageAdapter.getPlatformStats();
          setStats(refreshedStats);

          const newest = newlyArrived[0];
          setLivePaymentAlert(newest);
          playAdminAlertChime();

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification('MAVENA — Transaksi Baru Masuk!', {
              body: `${newest.sender_name || newest.user_id} • Rp ${newest.amount.toLocaleString('id-ID')} (${newest.status})`,
            });
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [role, loading]);

  const handleEnableBrowserNotif = async () => {
    playAdminAlertChime();
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      setBrowserNotifEnabled(true);
      new Notification('MAVENA — Notifikasi Admin Aktif', {
        body: 'Anda akan langsung mendengar bunyi & notifikasi saat ada transaksi baru.',
      });
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserNotifEnabled(perm === 'granted');
    if (perm === 'granted') {
      new Notification('MAVENA — Notifikasi Admin Aktif', {
        body: 'Anda akan langsung mendengar bunyi & notifikasi saat ada transaksi baru.',
      });
    }
  };

  const handleToggleTemplateActive = async (tpl: Template) => {
    const updated = await storageAdapter.updateTemplate(tpl.id, {
      is_active: !tpl.is_active,
    });
    if (updated) {
      setTemplates(templates.map((t) => (t.id === tpl.id ? updated : t)));
    }
  };

  const handleToggleTemplateFeatured = async (tpl: Template) => {
    const updated = await storageAdapter.updateTemplate(tpl.id, {
      is_featured: !tpl.is_featured,
    });
    if (updated) {
      setTemplates(templates.map((t) => (t.id === tpl.id ? updated : t)));
    }
  };

  const handleDeleteTemplate = async (id: string, name: string) => {
    if (confirm(`Hapus template "${name}"?`)) {
      await storageAdapter.deleteTemplate(id);
      setTemplates(templates.filter((t) => t.id !== id));
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName || !tplSlug) return;

    const parsedPrice = Math.max(0, Number(tplPrice) || 150000);
    const newTpl = await storageAdapter.createTemplate({
      name: tplName,
      slug: tplSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      category_id: tplCategory || undefined,
      description: tplDesc,
      thumbnail_url: tplThumb,
      price: parsedPrice,
      theme_config: {
        layout: tplLayout,
        fontHeading:
          tplLayout === 'royal'
            ? 'Cinzel'
            : tplLayout === 'botanical'
              ? 'Cormorant Garamond'
              : 'Bodoni Moda',
        fontBody: 'Plus Jakarta Sans',
        primaryColor:
          tplLayout === 'royal'
            ? '#D4AF37'
            : tplLayout === 'botanical'
              ? '#3D5A45'
              : tplLayout === 'celestial'
                ? '#E6C687'
                : '#8C6239',
        accentColor:
          tplLayout === 'royal'
            ? '#140E0A'
            : tplLayout === 'botanical'
              ? '#EAEFE9'
              : tplLayout === 'celestial'
                ? '#090E1A'
                : '#FAF7F2',
        cardBg:
          tplLayout === 'royal'
            ? '#1F1610'
            : tplLayout === 'botanical'
              ? '#F7F5F0'
              : tplLayout === 'celestial'
                ? '#111A2E'
                : '#FFFFFF',
        textColor:
          tplLayout === 'royal'
            ? '#F5EDE1'
            : tplLayout === 'botanical'
              ? '#1D2B20'
              : tplLayout === 'celestial'
                ? '#F8FAFC'
                : '#1A1714',
      },
      is_active: true,
      is_featured: false,
    });

    setTemplates([newTpl, ...templates]);
    setNewTemplateModal(false);
    setTplName('');
    setTplSlug('');
    setTplPrice('150000');
    setTplDesc('');
  };

  const handleToggleInvitationStatus = async (inv: Invitation) => {
    const nextStatus = inv.status === 'published' ? 'draft' : 'published';
    const updated = await storageAdapter.updateInvitation(inv.id, { status: nextStatus });
    if (updated) {
      setInvitationsList(invitationsList.map((i) => (i.id === inv.id ? updated : i)));
      const newStats = await storageAdapter.getPlatformStats();
      setStats(newStats);
    }
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    if (userId === user?.id && newRole !== 'admin') {
      alert('Anda tidak dapat menurunkan role akun admin yang sedang digunakan.');
      return;
    }
    const updated = await storageAdapter.updateUserRole(userId, newRole);
    if (updated) {
      setUsersList(usersList.map((u) => (u.id === userId ? updated : u)));
      const log = await storageAdapter.addSecurityLog({
        event: 'ROLE_CHANGED',
        actor_email: user?.email || 'admin',
        severity: 'warning',
        details: `Role pengguna ${updated.email} diubah menjadi ${newRole}`,
      });
      setSecurityLogs((prev) => [log, ...prev]);
    }
  };

  const handleDeleteUser = async (userId: string, fullName: string) => {
    if (userId === user?.id) {
      alert('Anda tidak dapat menghapus akun admin yang sedang aktif digunakan.');
      return;
    }
    if (confirm(`Hapus pengguna "${fullName}"? Tindakan ini tidak dapat dibatalkan.`)) {
      const target = usersList.find((u) => u.id === userId);
      try {
        const success = await storageAdapter.deleteUser(userId);
        if (success) {
          setUsersList(usersList.filter((u) => u.id !== userId));
          const [newStats, log] = await Promise.all([
            storageAdapter.getPlatformStats(),
            storageAdapter.addSecurityLog({
              event: 'USER_DELETED',
              actor_email: user?.email || 'admin',
              severity: 'warning',
              details: `Akun pengguna ${target?.email || userId} telah dihapus`,
            }),
          ]);
          setStats(newStats);
          setSecurityLogs((prev) => [log, ...prev]);
        } else {
          alert('Gagal menghapus akun pengguna dari database.');
        }
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Gagal menghapus akun pengguna dari database.');
      }
    }
  };

  const handleUpdatePaymentStatus = async (paymentId: string, status: Payment['status']) => {
    const updated = await storageAdapter.updatePayment(paymentId, { status });
    if (updated) {
      setPaymentsList(paymentsList.map((p) => (p.id === paymentId ? updated : p)));
      const [newStats, newInvs, log] = await Promise.all([
        storageAdapter.getPlatformStats(),
        storageAdapter.getInvitations(undefined, 'admin'),
        storageAdapter.addSecurityLog({
          event: 'PAYMENT_STATUS_UPDATED',
          actor_email: user?.email || 'admin',
          severity: 'info',
          details: `Status pembayaran ${paymentId} diubah menjadi ${status}`,
        }),
      ]);
      setStats(newStats);
      setInvitationsList(newInvs);
      setSecurityLogs((prev) => [log, ...prev]);
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!confirm(`Hapus riwayat pembayaran "${paymentId}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    const success = await storageAdapter.deletePayment(paymentId);
    if (success) {
      setPaymentsList((prev) => prev.filter((p) => p.id !== paymentId));
      const [newStats, log] = await Promise.all([
        storageAdapter.getPlatformStats(),
        storageAdapter.addSecurityLog({
          event: 'PAYMENT_DELETED',
          actor_email: user?.email || 'admin',
          severity: 'warning',
          details: `Riwayat pembayaran ${paymentId} dihapus oleh admin`,
        }),
      ]);
      setStats(newStats);
      setSecurityLogs((prev) => [log, ...prev]);
    }
  };

  const handleDeleteAllPayments = async () => {
    if (paymentsList.length === 0) return;
    if (
      !confirm(
        `Hapus SEMUA (${paymentsList.length}) riwayat pembayaran secara permanen? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }
    const count = paymentsList.length;
    const success = await storageAdapter.deleteAllPayments();
    if (success) {
      setPaymentsList([]);
      setPayPage(1);
      const [newStats, log] = await Promise.all([
        storageAdapter.getPlatformStats(),
        storageAdapter.addSecurityLog({
          event: 'PAYMENTS_CLEARED_ALL',
          actor_email: user?.email || 'admin',
          severity: 'warning',
          details: `Seluruh (${count}) riwayat pembayaran dihapus sekaligus oleh admin`,
        }),
      ]);
      setStats(newStats);
      setSecurityLogs((prev) => [log, ...prev]);
      setPurgeNotice(`Seluruh (${count}) riwayat pembayaran berhasil dihapus.`);
    }
  };

  const handleRetentionChange = async (days: 0 | 7 | 30 | 90) => {
    setPaymentRetentionDays(days);
    await storageAdapter.saveSettings({
      siteName,
      supportEmail,
      maintenanceMode,
      paymentRetentionDays: days,
    });
    if (days > 0) {
      const { removedCount, remaining } = await storageAdapter.purgeExpiredPayments(days);
      setPaymentsList(remaining);
      const newStats = await storageAdapter.getPlatformStats();
      setStats(newStats);
      setPurgeNotice(
        removedCount > 0
          ? `Aturan aktif (${days} hari). ${removedCount} transaksi lama langsung dibersihkan.`
          : `Auto-hapus aktif: transaksi lebih lama dari ${days} hari akan dihapus otomatis.`
      );
    } else {
      setPurgeNotice('Auto-hapus pembayaran dinonaktifkan.');
    }
  };

  const handleRunManualPurge = async () => {
    if (paymentRetentionDays <= 0) return;
    const { removedCount, remaining } = await storageAdapter.purgeExpiredPayments(paymentRetentionDays);
    setPaymentsList(remaining);
    const newStats = await storageAdapter.getPlatformStats();
    setStats(newStats);
    setPurgeNotice(
      removedCount > 0
        ? `${removedCount} transaksi (> ${paymentRetentionDays} hari) berhasil dihapus.`
        : `Tidak ada transaksi yang lebih lama dari ${paymentRetentionDays} hari.`
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await storageAdapter.saveSettings({
      siteName,
      supportEmail,
      maintenanceMode,
      paymentRetentionDays,
    });
    const log = await storageAdapter.addSecurityLog({
      event: 'SETTINGS_UPDATED',
      actor_email: user?.email || 'admin',
      severity: maintenanceMode ? 'warning' : 'info',
      details: `Pengaturan platform disimpan (maintenanceMode=${maintenanceMode})`,
    });
    setSecurityLogs((prev) => [log, ...prev]);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  };

  // Filtered datasets
  const filteredTemplates = templates.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(tplSearch.toLowerCase()) ||
      t.slug.toLowerCase().includes(tplSearch.toLowerCase());
    const matchesFilter =
      tplFilter === 'all' || (tplFilter === 'active' ? t.is_active : !t.is_active);
    return matchesSearch && matchesFilter;
  });

  const filteredInvitations = invitationsList.filter((inv) => {
    const matchesSearch =
      inv.title.toLowerCase().includes(invSearch.toLowerCase()) ||
      inv.slug.toLowerCase().includes(invSearch.toLowerCase()) ||
      inv.user_id.toLowerCase().includes(invSearch.toLowerCase());
    const matchesStatus = invStatusFilter === 'all' || inv.status === invStatusFilter;
    return matchesSearch && matchesStatus;
  });
  const totalInvPages = Math.max(1, Math.ceil(filteredInvitations.length / ITEMS_PER_PAGE));
  const pagedInvitations = filteredInvitations.slice(
    (invPage - 1) * ITEMS_PER_PAGE,
    invPage * ITEMS_PER_PAGE
  );

  const filteredPayments = paymentsList.filter((pay) => {
    const matchesSearch =
      pay.id.toLowerCase().includes(paySearch.toLowerCase()) ||
      pay.user_id.toLowerCase().includes(paySearch.toLowerCase());
    const matchesStatus = payStatusFilter === 'all' || pay.status === payStatusFilter;
    return matchesSearch && matchesStatus;
  });
  const totalPayPages = Math.max(1, Math.ceil(filteredPayments.length / ITEMS_PER_PAGE));
  const pagedPayments = filteredPayments.slice(
    (payPage - 1) * ITEMS_PER_PAGE,
    payPage * ITEMS_PER_PAGE
  );

  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });
  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const pagedUsers = filteredUsers.slice(
    (userPage - 1) * ITEMS_PER_PAGE,
    userPage * ITEMS_PER_PAGE
  );

  const filteredSecurityLogs = securityLogs.filter((l) => {
    const matchesSearch =
      l.event.toLowerCase().includes(secSearch.toLowerCase()) ||
      l.actor_email.toLowerCase().includes(secSearch.toLowerCase()) ||
      l.details.toLowerCase().includes(secSearch.toLowerCase());
    const matchesSev = secSeverityFilter === 'all' || l.severity === secSeverityFilter;
    return matchesSearch && matchesSev;
  });

  // Role Gate
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-xs text-[#6B5F52]">
          <div className="w-5 h-5 border-2 border-[#8C6239] border-t-transparent rounded-full animate-spin" />
          <span>Memverifikasi sesi Admin...</span>
        </div>
      </div>
    );
  }

  if (role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#FFFFFF] p-10 border border-[#DFD5C7] shadow-xl text-center space-y-5">
          <div className="w-14 h-14 bg-[#1A1714] flex items-center justify-center text-[#C49E65] mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#8C6239] font-semibold block mb-1">
              MAVENA Atelier Control
            </span>
            <h2 className="text-2xl font-bodoni font-bold text-[#1A1714]">Akses Ditolak</h2>
          </div>
          <p className="text-xs text-[#6B5F52] leading-relaxed">
            Halaman ini hanya dapat diakses oleh akun dengan hak akses <strong>Admin</strong>.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href="/login"
              className="w-full py-3 px-4 bg-[#1A1714] hover:bg-[#8C6239] text-[#FAF7F2] text-[11px] uppercase tracking-[0.18em] font-semibold transition-colors"
            >
              Masuk Akun Admin
            </Link>
            <Link
              href="/"
              className="w-full py-3 px-4 border border-[#DFD5C7] text-[#1A1714] text-[11px] uppercase tracking-[0.18em] font-semibold hover:border-[#8C6239] transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'stats', label: 'Dashboard', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'templates', label: 'Katalog Template', icon: <LayoutGrid className="w-4 h-4" />, badge: templates.length },
    { id: 'invitations', label: 'Semua Undangan', icon: <FileText className="w-4 h-4" />, badge: invitationsList.length },
    { id: 'payments', label: 'Pembayaran', icon: <CreditCard className="w-4 h-4" />, badge: paymentsList.length },
    { id: 'users', label: 'Pengguna & Role', icon: <Users className="w-4 h-4" />, badge: usersList.length },
    { id: 'security', label: 'Audit Keamanan', icon: <ShieldAlert className="w-4 h-4" />, badge: securityLogs.length },
    { id: 'settings', label: 'Pengaturan', icon: <Settings className="w-4 h-4" /> },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-6 py-7 border-b border-[#2E2924]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#8C6239] flex items-center justify-center text-white shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bodoni text-xl font-bold tracking-[0.2em] text-[#FAF7F2] leading-none uppercase">
              MAVENA
            </p>
            <p className="text-[9px] uppercase tracking-[0.26em] text-[#C49E65] mt-1 font-semibold">
              Atelier Control
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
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
                  layoutId="admin-sidebar-pill"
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
      </nav>

      <div className="px-4 py-5 border-t border-[#2E2924] space-y-2.5">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 bg-[#8C6239] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {user?.full_name?.charAt(0) || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#FAF7F2] truncate">{user?.full_name || 'Admin'}</p>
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
          <span>Keluar Akun Admin</span>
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

      {/* MAIN WORKSPACE */}
      <main ref={mainRef} className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E2DDD3] px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 border border-[#DFD5C7] bg-white text-[#1A1714] cursor-pointer"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold block">
                Atelier Administration
              </span>
              <h1 className="text-lg sm:text-2xl font-bodoni font-normal text-[#1A1714]">
                {sidebarItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleEnableBrowserNotif}
              title="Aktifkan & tes notifikasi suara + browser"
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 border text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer ${
                browserNotifEnabled
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-[#DFD5C7] text-[#1A1714] hover:border-[#8C6239]'
              }`}
            >
              {browserNotifEnabled ? (
                <BellRing className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Bell className="w-3.5 h-3.5 text-[#8C6239]" />
              )}
              <span className="hidden md:inline">
                {browserNotifEnabled ? 'Notif Aktif' : 'Aktifkan Notif'}
              </span>
            </button>

            <button
              onClick={() => setNewTemplateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tambah Template</span>
            </button>
          </div>
        </header>

        <div className="p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-8 flex-1">
          {livePaymentAlert && (
            <div className="p-4 bg-[#1A1714] text-[#FAF7F2] border border-[#C49E65] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-3 text-xs">
                <BellRing className="w-5 h-5 text-[#C49E65] shrink-0" />
                <div>
                  <span className="font-bold uppercase tracking-[0.14em] text-[#C49E65] block text-[10px]">
                    Transaksi Baru Masuk
                  </span>
                  <span>
                    {livePaymentAlert.sender_name || livePaymentAlert.user_id} •{' '}
                    <strong>Rp {livePaymentAlert.amount.toLocaleString('id-ID')}</strong> ({livePaymentAlert.provider.toUpperCase()})
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('payments');
                    setLivePaymentAlert(null);
                  }}
                  className="px-3 py-1.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[10px] uppercase tracking-[0.14em] font-semibold cursor-pointer"
                >
                  Lihat Pembayaran
                </button>
                <button
                  type="button"
                  onClick={() => setLivePaymentAlert(null)}
                  className="p-1.5 text-[#B8AFA3] hover:text-white cursor-pointer"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {loading && (
            <div className="p-4 bg-white border border-[#DFD5C7] text-xs text-[#6B5F52] flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-[#8C6239] border-t-transparent rounded-full animate-spin" />
              <span>Memuat data panel admin...</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* TAB: STATS / DASHBOARD */}
            {activeTab === 'stats' && (
              <motion.div
                key="admin-stats"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="admin-kpi-reveal p-6 bg-white border border-[#DFD5C7] space-y-1">
                    <span className="text-[10px] font-semibold text-[#6B5F52] uppercase tracking-[0.2em] block">
                      Total Pengguna
                    </span>
                    <p className="text-3xl font-bodoni text-[#1A1714]">{stats?.totalUsers || 0}</p>
                  </div>
                  <div className="admin-kpi-reveal p-6 bg-white border border-[#DFD5C7] space-y-1">
                    <span className="text-[10px] font-semibold text-[#6B5F52] uppercase tracking-[0.2em] block">
                      Total Undangan
                    </span>
                    <p className="text-3xl font-bodoni text-[#8C6239]">{stats?.totalInvitations || 0}</p>
                  </div>
                  <div className="admin-kpi-reveal p-6 bg-white border border-[#DFD5C7] space-y-1">
                    <span className="text-[10px] font-semibold text-[#6B5F52] uppercase tracking-[0.2em] block">
                      Pembayaran Masuk
                    </span>
                    <p className="text-3xl font-bodoni text-emerald-700">{stats?.totalPayments || 0}</p>
                  </div>
                  <div className="admin-kpi-reveal p-6 bg-[#1A1714] text-[#FAF7F2] border border-[#2E2924] space-y-1">
                    <span className="text-[10px] font-semibold text-[#C49E65] uppercase tracking-[0.2em] block">
                      Total Pendapatan
                    </span>
                    <p className="text-2xl sm:text-3xl font-bodoni text-[#FAF7F2]">
                      Rp {(stats?.totalRevenue || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                {/* Wavy Spline Chart */}
                <AdminWavyChart payments={paymentsList} invitations={invitationsList} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 bg-white border border-[#DFD5C7] space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
                      <h3 className="text-base font-bodoni font-bold text-[#1A1714]">
                        Edisi Template Tersedia
                      </h3>
                      <button
                        onClick={() => setActiveTab('templates')}
                        className="text-[10px] uppercase tracking-[0.16em] text-[#8C6239] font-semibold hover:underline cursor-pointer"
                      >
                        Kelola
                      </button>
                    </div>
                    <div className="divide-y divide-[#E5DDD0]">
                      {templates.slice(0, 4).map((t) => (
                        <div key={t.id} className="py-3 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3">
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: t.theme_config.primaryColor }}
                            />
                            <span className="font-semibold text-[#1A1714]">{t.name}</span>
                          </div>
                          <span className="text-[#8C6239] font-mono text-[11px] font-semibold">
                            Rp {t.price.toLocaleString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 bg-white border border-[#DFD5C7] space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
                      <h3 className="text-base font-bodoni font-bold text-[#1A1714] flex items-center gap-2">
                        <MessageSquareHeart className="w-4 h-4 text-[#8C6239]" />
                        <span>Ringkasan Aktivitas Platform</span>
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="p-4 bg-[#FAF7F2] border border-[#E5DDD0]">
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#6B5F52] block">
                          RSVP Masuk
                        </span>
                        <p className="text-2xl font-bodoni text-[#1A1714] mt-1">{stats?.totalRsvps || 0}</p>
                      </div>
                      <div className="p-4 bg-[#FAF7F2] border border-[#E5DDD0]">
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#6B5F52] block">
                          Ucapan Doa
                        </span>
                        <p className="text-2xl font-bodoni text-[#1A1714] mt-1">{stats?.totalWishes || 0}</p>
                      </div>
                      <div className="p-4 bg-[#FAF7F2] border border-[#E5DDD0]">
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#6B5F52] block">
                          Total Views
                        </span>
                        <p className="text-2xl font-bodoni text-[#1A1714] mt-1">{stats?.totalViews || 0}</p>
                      </div>
                      <div className="p-4 bg-[#FAF7F2] border border-[#E5DDD0]">
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#6B5F52] block">
                          Published
                        </span>
                        <p className="text-2xl font-bodoni text-emerald-700 mt-1">{stats?.totalPublished || 0}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB: TEMPLATES */}
            {activeTab === 'templates' && (
              <motion.div
                key="admin-templates"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="bg-white p-6 sm:p-8 border border-[#DFD5C7] space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
                  <div>
                    <h2 className="text-xl font-bodoni font-bold text-[#1A1714]">
                      Manajemen Katalog Template
                    </h2>
                    <p className="text-xs text-[#6B5F52] mt-0.5">
                      {categories.length} kategori tersedia. Kelola status aktif, unggulan, dan harga edisi.
                    </p>
                  </div>
                  <button
                    onClick={() => setNewTemplateModal(true)}
                    className="px-4 py-2.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.14em] font-semibold flex items-center gap-1.5 transition cursor-pointer self-start"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Template</span>
                  </button>
                </div>

                {/* Search & Filter */}
                <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#FAF7F2] p-3 border border-[#E5DDD0]">
                  <div className="relative flex-1 w-full">
                    <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari nama atau slug template..."
                      value={tplSearch}
                      onChange={(e) => setTplSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <select
                    value={tplFilter}
                    onChange={(e) => setTplFilter(e.target.value as 'all' | 'active' | 'inactive')}
                    className="w-full sm:w-auto px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none"
                  >
                    <option value="all">Semua Status</option>
                    <option value="active">Aktif</option>
                    <option value="inactive">Nonaktif</option>
                  </select>
                </div>

                <div className="overflow-x-auto border border-[#E5DDD0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[#6B5F52] uppercase tracking-[0.12em] text-[10px]">
                      <tr>
                        <th className="py-3.5 px-4">Template</th>
                        <th className="py-3.5 px-4">Harga</th>
                        <th className="py-3.5 px-4">Layout</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Unggulan</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DDD0] bg-white">
                      {filteredTemplates.map((tpl) => (
                        <tr key={tpl.id} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-3.5 px-4 flex items-center gap-3">
                            <img
                              src={tpl.thumbnail_url}
                              alt={tpl.name}
                              className="w-11 h-11 object-cover bg-[#F2EEE7] border border-[#E5DDD0]"
                            />
                            <div>
                              <span className="font-bold text-[#1A1714] block">{tpl.name}</span>
                              <span className="text-[11px] text-[#6B5F52] font-mono">
                                {tpl.slug}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#8C6239] font-semibold">
                            Rp {tpl.price.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 uppercase text-[11px] font-mono text-[#4A4239]">
                            {tpl.theme_config.layout}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => handleToggleTemplateActive(tpl)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer border ${
                                tpl.is_active
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-[#FAF7F2] border-[#DFD5C7] text-[#6B5F52]'
                              }`}
                            >
                              {tpl.is_active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                              <span>{tpl.is_active ? 'Aktif' : 'Nonaktif'}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => handleToggleTemplateFeatured(tpl)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer border ${
                                tpl.is_featured
                                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                                  : 'bg-[#FAF7F2] border-[#DFD5C7] text-[#9E9488]'
                              }`}
                            >
                              <Star className={`w-3 h-3 ${tpl.is_featured ? 'fill-current' : ''}`} />
                              <span>{tpl.is_featured ? 'Unggulan' : 'Standar'}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                            <Link
                              href={`/invitation/${tpl.slug}`}
                              target="_blank"
                              className="text-[#4A4239] hover:text-[#8C6239] p-1 inline-block"
                              title="Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => handleDeleteTemplate(tpl.id, tpl.name)}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {/* TAB: INVITATIONS */}
            {activeTab === 'invitations' && (
              <motion.div
                key="admin-invitations"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="bg-white p-6 sm:p-8 border border-[#DFD5C7] space-y-6"
              >
                <div className="pb-5 border-b border-[#E5DDD0]">
                  <h2 className="text-xl font-bodoni font-bold text-[#1A1714]">
                    Seluruh Undangan Pengguna
                  </h2>
                  <p className="text-xs text-[#6B5F52] mt-0.5">
                    Monitoring konten, status publikasi, dan status pembayaran undangan.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#FAF7F2] p-3 border border-[#E5DDD0]">
                  <div className="relative flex-1 w-full">
                    <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari judul, slug, atau user ID..."
                      value={invSearch}
                      onChange={(e) => {
                        setInvSearch(e.target.value);
                        setInvPage(1);
                      }}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <select
                    value={invStatusFilter}
                    onChange={(e) => {
                      setInvStatusFilter(e.target.value as 'all' | 'published' | 'draft');
                      setInvPage(1);
                    }}
                    className="w-full sm:w-auto px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none"
                  >
                    <option value="all">Semua Status</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                <div className="overflow-x-auto border border-[#E5DDD0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[#6B5F52] uppercase tracking-[0.12em] text-[10px]">
                      <tr>
                        <th className="py-3.5 px-4">Undangan</th>
                        <th className="py-3.5 px-4">Pemilik</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Bayar</th>
                        <th className="py-3.5 px-4">Views</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DDD0] bg-white">
                      {pagedInvitations.map((inv) => (
                        <tr key={inv.id} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-[#1A1714] block">{inv.title}</span>
                            <span className="text-[11px] text-[#6B5F52] font-mono">
                              /invitation/{inv.slug}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#6B5F52] font-mono text-[11px]">{inv.user_id}</td>
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => handleToggleInvitationStatus(inv)}
                              className={`px-2.5 py-1 text-[10px] font-bold uppercase border cursor-pointer ${
                                inv.status === 'published'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                              }`}
                            >
                              {inv.status}
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 text-[10px] font-bold uppercase border ${
                                inv.paid
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-[#FAF7F2] border-[#DFD5C7] text-[#6B5F52]'
                              }`}
                            >
                              {inv.paid ? 'Lunas' : 'Belum'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#1A1714] font-medium">{inv.views_count || 0}</td>
                          <td className="py-3.5 px-4 text-right">
                            <Link
                              href={`/invitation/${inv.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-[#8C6239] hover:underline font-semibold"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Buka</span>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between text-xs text-[#6B5F52]">
                  <span>
                    Halaman {invPage} dari {totalInvPages} ({filteredInvitations.length} undangan)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={invPage <= 1}
                      onClick={() => setInvPage((p) => p - 1)}
                      className="p-2 border border-[#DFD5C7] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={invPage >= totalInvPages}
                      onClick={() => setInvPage((p) => p + 1)}
                      className="p-2 border border-[#DFD5C7] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB: PAYMENTS */}
            {activeTab === 'payments' && (
              <motion.div
                key="admin-payments"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="bg-white p-6 sm:p-8 border border-[#DFD5C7] space-y-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
                  <div>
                    <h2 className="text-xl font-bodoni font-bold text-[#1A1714] flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-[#8C6239]" />
                      <span>Daftar Pembayaran</span>
                    </h2>
                    <p className="text-xs text-[#6B5F52] mt-0.5">
                      Semua transaksi pembayaran dari customer, verifikasi bukti transfer, dan pembersihan riwayat.
                    </p>
                  </div>

                  {/* Auto-Delete Retention Control */}
                  <div className="flex flex-wrap items-center gap-2 bg-[#FAF7F2] p-2.5 border border-[#E5DDD0]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4A4239] px-1">
                      <Clock className="w-3.5 h-3.5 text-[#8C6239]" />
                      <span>Auto-Hapus:</span>
                    </div>
                    <select
                      value={paymentRetentionDays}
                      onChange={(e) =>
                        handleRetentionChange(Number(e.target.value) as 0 | 7 | 30 | 90)
                      }
                      aria-label="Jadwal Auto-Hapus Pembayaran"
                      className="px-2.5 py-1.5 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    >
                      <option value={0}>Nonaktif</option>
                      <option value={7}>7 Hari (1 Minggu)</option>
                      <option value={30}>30 Hari (1 Bulan)</option>
                      <option value={90}>90 Hari (3 Bulan)</option>
                    </select>
                    {paymentRetentionDays > 0 && (
                      <button
                        type="button"
                        onClick={handleRunManualPurge}
                        className="px-3 py-1.5 bg-[#1A1714] hover:bg-[#3A322B] text-[#FAF7F2] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                      >
                        Bersihkan Sekarang
                      </button>
                    )}
                    {paymentsList.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeleteAllPayments}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus Semua</span>
                      </button>
                    )}
                  </div>
                </div>

                {purgeNotice && (
                  <div className="p-3 bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                    <span>{purgeNotice}</span>
                    <button
                      type="button"
                      onClick={() => setPurgeNotice(null)}
                      className="text-[10px] uppercase tracking-[0.14em] font-semibold hover:underline cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#FAF7F2] p-3 border border-[#E5DDD0]">
                  <div className="relative flex-1 w-full">
                    <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari ID pembayaran atau User ID..."
                      value={paySearch}
                      onChange={(e) => {
                        setPaySearch(e.target.value);
                        setPayPage(1);
                      }}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <select
                    value={payStatusFilter}
                    onChange={(e) => {
                      setPayStatusFilter(e.target.value as 'all' | 'settled' | 'pending' | 'cancelled');
                      setPayPage(1);
                    }}
                    className="w-full sm:w-auto px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none"
                  >
                    <option value="all">Semua Status</option>
                    <option value="settled">Lunas</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Dibatalkan</option>
                  </select>
                </div>

                {filteredPayments.length === 0 ? (
                  <div className="py-16 text-center">
                    <DollarSign className="w-10 h-10 text-[#DFD5C7] mx-auto mb-3" />
                    <p className="text-sm font-semibold text-[#1A1714]">Belum ada transaksi</p>
                    <p className="text-xs text-[#6B5F52] mt-1">
                      Pembayaran akan muncul setelah customer menyelesaikan checkout.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto border border-[#E5DDD0]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[#6B5F52] uppercase tracking-[0.12em] text-[10px]">
                          <tr>
                            <th className="py-3.5 px-4">ID Pembayaran</th>
                            <th className="py-3.5 px-4">User ID</th>
                            <th className="py-3.5 px-4">Jumlah</th>
                            <th className="py-3.5 px-4">Provider</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 px-4">Tanggal</th>
                            <th className="py-3.5 px-4 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5DDD0] bg-white">
                          {pagedPayments.map((pay) => (
                            <tr key={pay.id} className="hover:bg-[#FAF7F2]/60">
                              <td className="py-3.5 px-4 font-mono text-[11px] text-[#1A1714]">{pay.id}</td>
                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-[#1A1714] block">
                                  {pay.sender_name || pay.user_id}
                                </span>
                                {pay.sender_name && (
                                  <span className="font-mono text-[10px] text-[#6B5F52]">{pay.user_id}</span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-[#8C6239]">
                                Rp {pay.amount.toLocaleString('id-ID')}
                              </td>
                              <td className="py-3.5 px-4 uppercase text-[11px] text-[#4A4239]">{pay.provider}</td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2.5 py-1 text-[10px] font-bold uppercase border ${
                                    pay.status === 'settled'
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                      : pay.status === 'pending'
                                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                                      : 'bg-rose-50 border-rose-200 text-rose-800'
                                  }`}
                                >
                                  {pay.status === 'settled' ? 'Lunas' : pay.status === 'pending' ? 'Pending' : pay.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-[#6B5F52] whitespace-nowrap">
                                {new Date(pay.created_at).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                              <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                {pay.proof_url && (
                                  <button
                                    onClick={() => setSelectedPaymentProof(pay)}
                                    className="px-2.5 py-1 bg-[#FAF7F2] border border-[#DFD5C7] text-[#1A1714] hover:border-[#8C6239] text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Bukti TF</span>
                                  </button>
                                )}
                                {pay.status !== 'settled' && (
                                  <button
                                    onClick={() => handleUpdatePaymentStatus(pay.id, 'settled')}
                                    className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-[10px] font-semibold cursor-pointer"
                                  >
                                    Konfirmasi Lunas
                                  </button>
                                )}
                                {pay.status !== 'cancelled' && (
                                  <button
                                    onClick={() => handleUpdatePaymentStatus(pay.id, 'cancelled')}
                                    className="px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[10px] font-semibold cursor-pointer"
                                  >
                                    Batalkan
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeletePayment(pay.id)}
                                  title="Hapus riwayat pembayaran"
                                  className="px-2.5 py-1 bg-white border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1 transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Hapus</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#6B5F52]">
                      <span>
                        Halaman {payPage} dari {totalPayPages} ({filteredPayments.length} transaksi)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={payPage <= 1}
                          onClick={() => setPayPage((p) => p - 1)}
                          className="p-2 border border-[#DFD5C7] bg-white disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={payPage >= totalPayPages}
                          onClick={() => setPayPage((p) => p + 1)}
                          className="p-2 border border-[#DFD5C7] bg-white disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* TAB: USERS */}
            {activeTab === 'users' && (
              <motion.div
                key="admin-users"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="bg-white p-6 sm:p-8 border border-[#DFD5C7] space-y-6"
              >
                <div className="pb-5 border-b border-[#E5DDD0]">
                  <h2 className="text-xl font-bodoni font-bold text-[#1A1714]">
                    Daftar Pengguna &amp; Manajemen Role
                  </h2>
                  <p className="text-xs text-[#6B5F52] mt-0.5">
                    Kelola hak akses pengguna dan bersihkan akun yang tidak aktif.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#FAF7F2] p-3 border border-[#E5DDD0]">
                  <div className="relative flex-1 w-full">
                    <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari nama atau email pengguna..."
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUserPage(1);
                      }}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => {
                      setUserRoleFilter(e.target.value as 'all' | UserRole);
                      setUserPage(1);
                    }}
                    className="w-full sm:w-auto px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none"
                  >
                    <option value="all">Semua Role</option>
                    <option value="customer">Customer</option>
                    <option value="admin">Admin</option>
                    <option value="guest">Guest</option>
                  </select>
                </div>

                <div className="overflow-x-auto border border-[#E5DDD0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[#6B5F52] uppercase tracking-[0.12em] text-[10px]">
                      <tr>
                        <th className="py-3.5 px-4">Pengguna</th>
                        <th className="py-3.5 px-4">Email</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-4">Terdaftar</th>
                        <th className="py-3.5 px-4">Ubah Role</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DDD0] bg-white">
                      {pagedUsers.map((usr) => (
                        <tr key={usr.id} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-3.5 px-4 font-bold text-[#1A1714]">{usr.full_name}</td>
                          <td className="py-3.5 px-4 text-[#6B5F52] font-mono text-[11px]">{usr.email}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 text-[10px] font-bold uppercase border ${
                                usr.role === 'admin'
                                  ? 'bg-[#1A1714] border-[#1A1714] text-[#C49E65]'
                                  : usr.role === 'customer'
                                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                                  : 'bg-[#FAF7F2] border-[#DFD5C7] text-[#6B5F52]'
                              }`}
                            >
                              {usr.role}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#6B5F52] text-[11px]">
                            {new Date(usr.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={usr.role}
                              onChange={(e) => handleRoleChange(usr.id, e.target.value as UserRole)}
                              className="px-2.5 py-1.5 border border-[#DFD5C7] bg-white text-xs font-medium focus:outline-none focus:border-[#8C6239]"
                            >
                              <option value="guest">Guest</option>
                              <option value="customer">Customer</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {usr.role !== 'admin' && usr.id !== user?.id && (
                              <button
                                onClick={() => handleDeleteUser(usr.id, usr.full_name)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[10px] font-semibold transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Hapus</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between text-xs text-[#6B5F52]">
                  <span>
                    Halaman {userPage} dari {totalUserPages} ({filteredUsers.length} pengguna)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => p - 1)}
                      className="p-2 border border-[#DFD5C7] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={userPage >= totalUserPages}
                      onClick={() => setUserPage((p) => p + 1)}
                      className="p-2 border border-[#DFD5C7] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB: SECURITY AUDIT LOG */}
            {activeTab === 'security' && (
              <motion.div
                key="admin-security"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="bg-white p-6 sm:p-8 border border-[#DFD5C7] space-y-6"
              >
                <div className="pb-5 border-b border-[#E5DDD0]">
                  <h2 className="text-xl font-bodoni font-bold text-[#1A1714] flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-[#8C6239]" />
                    <span>Audit Log Keamanan (OWASP A09)</span>
                  </h2>
                  <p className="text-xs text-[#6B5F52] mt-0.5">
                    Pemantauan aktivitas sensitif: percobaan login gagal, perubahan role, penghapusan akun, dan transaksi.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#FAF7F2] p-3 border border-[#E5DDD0]">
                  <div className="relative flex-1 w-full">
                    <Search className="w-3.5 h-3.5 text-[#9E9488] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari event, aktor, atau detail..."
                      value={secSearch}
                      onChange={(e) => setSecSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <select
                    value={secSeverityFilter}
                    onChange={(e) =>
                      setSecSeverityFilter(e.target.value as 'all' | 'info' | 'warning' | 'critical')
                    }
                    className="w-full sm:w-auto px-3 py-2 bg-white border border-[#DFD5C7] text-xs text-[#1A1714] focus:outline-none"
                  >
                    <option value="all">Semua Level</option>
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                {filteredSecurityLogs.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#6B5F52]">
                    Belum ada log aktivitas keamanan tercatat.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#E5DDD0]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[#6B5F52] uppercase tracking-[0.12em] text-[10px]">
                        <tr>
                          <th className="py-3.5 px-4">Waktu</th>
                          <th className="py-3.5 px-4">Event</th>
                          <th className="py-3.5 px-4">Aktor</th>
                          <th className="py-3.5 px-4">Level</th>
                          <th className="py-3.5 px-4">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DDD0] bg-white">
                        {filteredSecurityLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[#FAF7F2]/60">
                            <td className="py-3.5 px-4 text-[#6B5F52] text-[11px] whitespace-nowrap">
                              {new Date(log.created_at).toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px] font-bold text-[#1A1714]">
                              {log.event}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px] text-[#6B5F52]">
                              {log.actor_email}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase border ${
                                  log.severity === 'critical'
                                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                                    : log.severity === 'warning'
                                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                                    : 'bg-sky-50 border-sky-200 text-sky-800'
                                }`}
                              >
                                {log.severity}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-[#4A4239]">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB: SETTINGS */}
            {activeTab === 'settings' && (
              <motion.div
                key="admin-settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="bg-white p-6 sm:p-8 border border-[#DFD5C7] max-w-2xl space-y-6"
              >
                <div className="pb-5 border-b border-[#E5DDD0]">
                  <h2 className="text-xl font-bodoni font-bold text-[#1A1714]">
                    Pengaturan Platform Atelier
                  </h2>
                  <p className="text-xs text-[#6B5F52] mt-0.5">
                    Konfigurasi identitas layanan dan status operasional.
                  </p>
                </div>

                <AnimatePresence>
                  {settingsSaved && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Pengaturan platform berhasil disimpan!</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                      Nama Platform
                    </label>
                    <input
                      type="text"
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#DFD5C7] bg-[#FAF7F2] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1.5">
                      Email Concierge &amp; Support
                    </label>
                    <input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#DFD5C7] bg-[#FAF7F2] text-xs text-[#1A1714] focus:outline-none focus:border-[#8C6239]"
                    />
                  </div>
                  <div className="pt-2">
                    <label className="flex items-center gap-2.5 text-xs text-[#1A1714] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={maintenanceMode}
                        onChange={(e) => setMaintenanceMode(e.target.checked)}
                        className="text-[#8C6239]"
                      />
                      <span className="font-semibold">Aktifkan Mode Pemeliharaan (Maintenance Mode)</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="py-3 px-6 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer"
                  >
                    Simpan Pengaturan
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Modal: Tambah Template Baru */}
      <AnimatePresence>
        {newTemplateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1A1714]/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              data-lenis-prevent
              className="bg-[#FAF7F2] border border-[#DFD5C7] max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
                <div>
                  <h3 className="font-bodoni font-bold text-xl text-[#1A1714]">
                    Tambah Template Baru
                  </h3>
                  <p className="text-xs text-[#6B5F52] mt-0.5">
                    Daftarkan edisi desain baru ke katalog publik.
                  </p>
                </div>
                <button
                  onClick={() => setNewTemplateModal(false)}
                  className="text-[#6B5F52] hover:text-[#1A1714] p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateTemplate} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1">
                    Nama Template
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ivory Elegance"
                    value={tplName}
                    onChange={(e) => {
                      setTplName(e.target.value);
                      if (!tplSlug) {
                        setTplSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                      }
                    }}
                    className="w-full px-3 py-2.5 bg-white border border-[#DFD5C7] text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1">
                      Slug Template
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="ivory-elegance"
                      value={tplSlug}
                      onChange={(e) => setTplSlug(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-[#DFD5C7] text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1">
                      Harga (IDR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={tplPrice}
                      onChange={(e) => setTplPrice(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-[#DFD5C7] text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1">
                    Gaya Layout Renderer
                  </label>
                  <select
                    value={tplLayout}
                    onChange={(e) =>
                      setTplLayout(e.target.value as 'editorial' | 'botanical' | 'royal' | 'celestial')
                    }
                    className="w-full px-3 py-2.5 bg-white border border-[#DFD5C7] text-xs"
                  >
                    <option value="editorial">Editorial (Putih &amp; Coklat Perunggu)</option>
                    <option value="botanical">Botanical (Linen &amp; Hijau Sage)</option>
                    <option value="royal">Royal (Espresso &amp; Emas Keraton)</option>
                    <option value="celestial">Celestial (Midnight Navy &amp; Champagne)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1">
                    Thumbnail Image URL
                  </label>
                  <input
                    type="text"
                    required
                    value={tplThumb}
                    onChange={(e) => setTplThumb(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-[#DFD5C7] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.14em] font-semibold text-[#4A4239] mb-1">
                    Deskripsi Template
                  </label>
                  <textarea
                    rows={2}
                    value={tplDesc}
                    onChange={(e) => setTplDesc(e.target.value)}
                    placeholder="Deskripsi singkat keunikan template..."
                    className="w-full px-3 py-2.5 bg-white border border-[#DFD5C7] text-xs"
                  />
                </div>
                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNewTemplateModal(false)}
                    className="px-4 py-2.5 border border-[#DFD5C7] bg-white text-[#4A4239] text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#8C6239] hover:bg-[#724E2C] text-white text-xs font-bold cursor-pointer"
                  >
                    Simpan Template
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Lihat Bukti Transfer */}
      <AnimatePresence>
        {selectedPaymentProof && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1A1714]/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              data-lenis-prevent
              className="bg-[#FAF7F2] border border-[#DFD5C7] max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
                <div>
                  <h3 className="font-bodoni font-bold text-xl text-[#1A1714]">
                    Bukti Transfer SeaBank
                  </h3>
                  <p className="text-xs text-[#6B5F52] mt-0.5 font-mono">
                    {selectedPaymentProof.id}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedPaymentProof(null)}
                  className="text-[#6B5F52] hover:text-[#1A1714] p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-white border border-[#E5DDD0] p-4 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B5F52]">Pengirim</span>
                  <span className="font-bold text-[#1A1714]">
                    {selectedPaymentProof.sender_name || selectedPaymentProof.user_id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B5F52]">Nominal</span>
                  <span className="font-bold text-[#8C6239]">
                    Rp {selectedPaymentProof.amount.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B5F52]">Status</span>
                  <span className="uppercase font-bold text-[#1A1714]">
                    {selectedPaymentProof.status}
                  </span>
                </div>
              </div>

              {selectedPaymentProof.proof_url ? (
                <div className="bg-white border border-[#DFD5C7] p-2 flex justify-center max-h-[50vh] overflow-auto">
                  <img
                    src={selectedPaymentProof.proof_url}
                    alt="Bukti Transfer Customer"
                    className="max-h-[46vh] object-contain"
                  />
                </div>
              ) : (
                <p className="text-xs text-[#6B5F52] text-center py-6">
                  Tidak ada gambar bukti transfer terlampir.
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                {selectedPaymentProof.status !== 'settled' && (
                  <button
                    onClick={() => {
                      handleUpdatePaymentStatus(selectedPaymentProof.id, 'settled');
                      setSelectedPaymentProof(null);
                    }}
                    className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Konfirmasi Lunas
                  </button>
                )}
                {selectedPaymentProof.status !== 'cancelled' && (
                  <button
                    onClick={() => {
                      handleUpdatePaymentStatus(selectedPaymentProof.id, 'cancelled');
                      setSelectedPaymentProof(null);
                    }}
                    className="px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer"
                  >
                    Tolak / Batalkan
                  </button>
                )}
                <button
                  onClick={() => setSelectedPaymentProof(null)}
                  className="px-4 py-2.5 border border-[#DFD5C7] bg-white text-[#4A4239] text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
