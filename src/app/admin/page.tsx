'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { storageAdapter } from '@/lib/storage/storage-adapter';
import {
  Template,
  TemplateCategory,
  UserProfile,
  Invitation,
  Payment,
  PlatformStats,
  UserRole,
} from '@/types';
import {
  Shield,
  LayoutGrid,
  Users,
  FileText,
  Settings,
  Sparkles,
  Plus,
  Eye,
  Trash2,
  CheckCircle,
  XCircle,
  Star,
  Lock,
  ArrowRight,
  TrendingUp,
  MessageSquareHeart,
  CreditCard,
  DollarSign,
  LogOut,
  Home,
} from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

type AdminTab = 'stats' | 'templates' | 'categories' | 'users' | 'invitations' | 'payments' | 'settings';

export default function AdminDashboardPage() {
  const { user, role, switchRole, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('stats');
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [invitationsList, setInvitationsList] = useState<Invitation[]>([]);
  const [paymentsList, setPaymentsList] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  // New Template Modal state
  const [newTemplateModal, setNewTemplateModal] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplSlug, setTplSlug] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplThumb, setTplThumb] = useState('https://images.unsplash.com/photo-1519741497674-611481863552?w=800');
  const [tplLayout, setTplLayout] = useState<'editorial' | 'botanical' | 'royal' | 'celestial'>('editorial');
  const [tplCategory, setTplCategory] = useState('');

  // Platform settings state
  const [siteName, setSiteName] = useState('NikahKu Digital Platform');
  const [supportEmail, setSupportEmail] = useState('support@nikahku.id');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    async function loadAdminData() {
      try {
        const [statsData, tpls, cats, users, invs, pays] = await Promise.all([
          storageAdapter.getPlatformStats(),
          storageAdapter.getTemplates(false),
          storageAdapter.getCategories(),
          storageAdapter.getUsers(),
          storageAdapter.getInvitations(undefined, 'admin'),
          storageAdapter.getPayments(),
        ]);
        setStats(statsData);
        setTemplates(tpls);
        setCategories(cats);
        setUsersList(users);
        setInvitationsList(invs);
        setPaymentsList(pays);
        if (cats.length > 0) setTplCategory(cats[0].id);
      } catch (err) {
        console.error('Error loading admin data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAdminData();
  }, []);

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

    const newTpl = await storageAdapter.createTemplate({
      name: tplName,
      slug: tplSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      category_id: tplCategory || undefined,
      description: tplDesc,
      thumbnail_url: tplThumb,
      price: 150000,
      theme_config: {
        layout: tplLayout,
        fontHeading: tplLayout === 'royal' ? 'Cinzel' : tplLayout === 'botanical' ? 'Cormorant Garamond' : 'Playfair Display',
        fontBody: 'Plus Jakarta Sans',
        primaryColor: tplLayout === 'royal' ? '#C49746' : tplLayout === 'botanical' ? '#4A6B53' : '#8B5E3C',
        accentColor: '#F7F4EF',
        cardBg: '#FFFFFF',
        textColor: '#1C1917',
      },
      is_active: true,
      is_featured: false,
    });

    setTemplates([newTpl, ...templates]);
    setNewTemplateModal(false);
    setTplName('');
    setTplSlug('');
    setTplDesc('');
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    const updated = await storageAdapter.updateUserRole(userId, newRole);
    if (updated) {
      setUsersList(usersList.map((u) => (u.id === userId ? updated : u)));
    }
  };

  const handleDeleteUser = async (userId: string, fullName: string) => {
    if (confirm(`Hapus pengguna "${fullName}"? Tindakan ini tidak dapat dibatalkan.`)) {
      const success = await storageAdapter.deleteUser(userId);
      if (success) {
        setUsersList(usersList.filter((u) => u.id !== userId));
      }
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  };

  // Role Gate: if not admin
  if (role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4">
        <div className="max-w-md bg-white rounded-3xl p-8 border border-stone-200 shadow-xl text-center">
          <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 mx-auto mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-stone-900 mb-2">
            Akses Ditolak
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed mb-6">
            Halaman ini hanya dapat diakses oleh akun dengan hak akses <strong>Admin</strong>. Anda dapat menguji akses Admin melalui tombol di bawah.
          </p>
          <button
            onClick={() => switchRole('admin')}
            className="w-full py-2.5 px-4 rounded-xl bg-purple-700 text-white text-xs font-semibold hover:bg-purple-800 transition cursor-pointer"
          >
            Beralih ke Role Admin Sekarang
          </button>
        </div>
      </div>
    );
  }

  const sidebarItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'stats', label: 'Dashboard', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'templates', label: 'Katalog Template', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'invitations', label: 'Semua Undangan', icon: <FileText className="w-4 h-4" /> },
    { id: 'payments', label: 'Pembayaran', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'users', label: 'Pengguna & Role', icon: <Users className="w-4 h-4" /> },
    { id: 'settings', label: 'Pengaturan', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-[#FAF8F5]">
      {/* LEFT SIDEBAR */}
      <aside className="w-64 bg-stone-900 text-white flex flex-col shrink-0 sticky top-0 h-screen">
        {/* Sidebar Header */}
        <div className="px-5 py-6 border-b border-stone-700/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-purple-600 flex items-center justify-center">
              <Shield className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="text-sm font-bold">NikahKu Admin</p>
              <p className="text-[10px] text-stone-400">Super Admin Panel</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeTab === item.id
                  ? 'bg-purple-600 text-white'
                  : 'text-stone-300 hover:bg-stone-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="px-4 py-4 border-t border-stone-700/50 space-y-2">
          <div className="flex items-center gap-2 px-2 py-1.5">
            <div className="w-7 h-7 rounded-full bg-purple-500/30 flex items-center justify-center text-purple-300 text-[10px] font-bold">
              {user?.full_name?.charAt(0) || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate">{user?.full_name || 'Admin'}</p>
              <p className="text-[10px] text-stone-400 truncate">{user?.email}</p>
            </div>
          </div>
          <Link
            href="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-stone-400 hover:text-white hover:bg-stone-800 transition"
          >
            <Home className="w-3.5 h-3.5" />
            Ke Halaman Utama
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">

          {/* TAB: STATS / DASHBOARD */}
          {activeTab === 'stats' && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h1 className="text-2xl font-serif font-bold text-stone-900">Dashboard Overview</h1>
                <p className="text-xs text-stone-500 mt-1">Ringkasan data dan metrik platform undangan digital.</p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm">
                  <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">Total Pengguna</span>
                  <p className="text-3xl font-serif font-bold text-stone-900">{stats?.totalUsers || 0}</p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm">
                  <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">Total Undangan</span>
                  <p className="text-3xl font-serif font-bold text-purple-700">{stats?.totalInvitations || 0}</p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm">
                  <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">Pembayaran Masuk</span>
                  <p className="text-3xl font-serif font-bold text-emerald-700">{stats?.totalPayments || 0}</p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm">
                  <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">Total Pendapatan</span>
                  <p className="text-2xl font-serif font-bold text-amber-700">
                    Rp {(stats?.totalRevenue || 0).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    Template Tersedia
                  </h3>
                  <div className="space-y-2">
                    {templates.slice(0, 4).map((t) => (
                      <div key={t.id} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 text-xs">
                        <span className="font-semibold text-stone-800">{t.name}</span>
                        <span className="text-stone-500 font-mono text-[10px]">
                          Rp {t.price.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <MessageSquareHeart className="w-4 h-4 text-emerald-600" />
                    Aktivitas Platform
                  </h3>
                  <div className="space-y-2 text-xs text-stone-600">
                    <p>Total <strong>{stats?.totalRsvps || 0}</strong> RSVP diterima</p>
                    <p>Total <strong>{stats?.totalWishes || 0}</strong> ucapan doa terkirim</p>
                    <p>Total <strong>{stats?.totalViews || 0}</strong> kunjungan undangan</p>
                    <p>Undangan published: <strong>{stats?.totalPublished || 0}</strong></p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TEMPLATES */}
          {activeTab === 'templates' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-serif font-bold text-stone-900">Manajemen Katalog Template</h2>
                  <p className="text-xs text-stone-500">Aktifkan, nonaktifkan, jadikan unggulan, atau tambah template baru.</p>
                </div>
                <button
                  onClick={() => setNewTemplateModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Template</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Template</th>
                      <th className="py-3 px-4">Harga</th>
                      <th className="py-3 px-4">Layout</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Unggulan</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {templates.map((tpl) => (
                      <tr key={tpl.id} className="hover:bg-stone-50/50">
                        <td className="py-3 px-4 flex items-center gap-3">
                          <img src={tpl.thumbnail_url} alt="" className="w-10 h-10 rounded-lg object-cover bg-stone-100" />
                          <div>
                            <span className="font-bold text-stone-900 block">{tpl.name}</span>
                            <span className="text-[11px] text-stone-400 font-mono">slug: {tpl.slug}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-stone-700 font-medium">
                          Rp {tpl.price.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 uppercase text-[11px] font-mono text-stone-600">
                          {tpl.theme_config.layout}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleTemplateActive(tpl)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition cursor-pointer ${
                              tpl.is_active
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {tpl.is_active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            <span>{tpl.is_active ? 'Aktif' : 'Nonaktif'}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleTemplateFeatured(tpl)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition cursor-pointer ${
                              tpl.is_featured
                                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                : 'bg-stone-100 text-stone-400 hover:bg-stone-200'
                            }`}
                          >
                            <Star className={`w-3 h-3 ${tpl.is_featured ? 'fill-current' : ''}`} />
                            <span>{tpl.is_featured ? 'Unggulan' : 'Standar'}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <Link href={`/invitation/${tpl.slug}`} target="_blank" className="text-stone-600 hover:text-stone-900 p-1" title="Preview Template">
                            <Eye className="w-4 h-4 inline" />
                          </Link>
                          <button onClick={() => handleDeleteTemplate(tpl.id, tpl.name)} className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer" title="Hapus">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: ALL INVITATIONS */}
          {activeTab === 'invitations' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-lg font-serif font-bold text-stone-900">Seluruh Undangan Pengguna Platform</h2>
                <p className="text-xs text-stone-500">Monitoring konten, status publikasi, dan traffic undangan pernikahan.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Undangan</th>
                      <th className="py-3 px-4">Pemilik</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Bayar</th>
                      <th className="py-3 px-4">Views</th>
                      <th className="py-3 px-4">RSVP</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {invitationsList.map((inv) => (
                      <tr key={inv.id} className="hover:bg-stone-50/50">
                        <td className="py-3 px-4">
                          <span className="font-bold text-stone-900 block">{inv.title}</span>
                          <span className="text-[11px] text-stone-400 font-mono">/invitation/{inv.slug}</span>
                        </td>
                        <td className="py-3 px-4 text-stone-600 font-mono text-[11px]">{inv.user_id}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inv.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inv.paid ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-500'
                          }`}>
                            {inv.paid ? 'Lunas' : 'Belum'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-stone-700 font-medium">{inv.views_count || 0}</td>
                        <td className="py-3 px-4 text-emerald-700 font-semibold">{inv.rsvps?.length || 0}</td>
                        <td className="py-3 px-4 text-right">
                          <Link href={`/invitation/${inv.slug}`} target="_blank" className="inline-flex items-center gap-1 text-purple-700 hover:underline font-semibold">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Buka</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-lg font-serif font-bold text-stone-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-purple-700" />
                  Daftar Pembayaran
                </h2>
                <p className="text-xs text-stone-500">Semua transaksi pembayaran dari customer.</p>
              </div>

              {paymentsList.length === 0 ? (
                <div className="py-16 text-center">
                  <DollarSign className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-stone-600">Belum ada pembayaran</p>
                  <p className="text-xs text-stone-400 mt-1">Pembayaran akan muncul setelah customer melakukan checkout template.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase font-semibold">
                      <tr>
                        <th className="py-3 px-4">ID Pembayaran</th>
                        <th className="py-3 px-4">User ID</th>
                        <th className="py-3 px-4">Jumlah</th>
                        <th className="py-3 px-4">Provider</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Tanggal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {paymentsList.map((pay) => (
                        <tr key={pay.id} className="hover:bg-stone-50/50">
                          <td className="py-3 px-4 font-mono text-[11px] text-stone-700">{pay.id}</td>
                          <td className="py-3 px-4 font-mono text-[11px] text-stone-600">{pay.user_id}</td>
                          <td className="py-3 px-4 font-semibold text-stone-900">
                            Rp {pay.amount.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4 uppercase text-[11px] text-stone-600">{pay.provider}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              pay.status === 'settled'
                                ? 'bg-emerald-100 text-emerald-800'
                                : pay.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                              {pay.status === 'settled' ? 'Lunas' : pay.status === 'pending' ? 'Pending' : pay.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-stone-600">
                            {new Date(pay.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB: USERS & ROLES */}
          {activeTab === 'users' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-lg font-serif font-bold text-stone-900">Daftar Pengguna & Manajemen Role</h2>
                <p className="text-xs text-stone-500">Kelola hak akses pengguna dan hapus akun yang tidak aktif.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Pengguna</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Role Saat Ini</th>
                      <th className="py-3 px-4">Terdaftar</th>
                      <th className="py-3 px-4">Ubah Role</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {usersList.map((usr) => (
                      <tr key={usr.id} className="hover:bg-stone-50/50">
                        <td className="py-3 px-4 font-bold text-stone-900">{usr.full_name}</td>
                        <td className="py-3 px-4 text-stone-600 font-mono text-[11px]">{usr.email}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            usr.role === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : usr.role === 'customer'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-stone-100 text-stone-700'
                          }`}>
                            {usr.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-stone-500 text-[11px]">
                          {new Date(usr.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={usr.role}
                            onChange={(e) => handleRoleChange(usr.id, e.target.value as UserRole)}
                            className="px-2.5 py-1 rounded-lg border border-stone-300 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-600"
                          >
                            <option value="guest">Guest</option>
                            <option value="customer">Customer</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {usr.role !== 'admin' && (
                            <button
                              onClick={() => handleDeleteUser(usr.id, usr.full_name)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-semibold transition cursor-pointer"
                              title="Hapus pengguna"
                            >
                              <Trash2 className="w-3 h-3" />
                              Hapus
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm max-w-2xl space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-lg font-serif font-bold text-stone-900">Pengaturan Platform Digital</h2>
                <p className="text-xs text-stone-500">Konfigurasi nama layanan dan operasional aplikasi.</p>
              </div>

              {settingsSaved && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>Pengaturan platform berhasil diperbarui!</span>
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Nama Platform</label>
                  <input
                    type="text"
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Email Kontak & Support</label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs"
                  />
                </div>
                <div className="pt-2">
                  <label className="flex items-center gap-2.5 text-xs text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={maintenanceMode}
                      onChange={(e) => setMaintenanceMode(e.target.checked)}
                      className="rounded text-purple-600 focus:ring-purple-500"
                    />
                    <span className="font-semibold">Aktifkan Mode Pemeliharaan (Maintenance Mode)</span>
                  </label>
                  <p className="text-[11px] text-stone-500 mt-1 pl-6">
                    Bila aktif, pengunjung umum akan melihat pemberitahuan pemeliharaan sistem.
                  </p>
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
                >
                  Simpan Pengaturan
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Modal: Tambah Template Baru */}
      {newTemplateModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            <h3 className="font-serif font-bold text-lg text-stone-900 mb-1">
              Tambah Template Baru
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Daftarkan desain template baru ke katalog publik.
            </p>

            <form onSubmit={handleCreateTemplate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Nama Template</label>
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
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Slug Template</label>
                <input
                  type="text"
                  required
                  placeholder="ivory-elegance"
                  value={tplSlug}
                  onChange={(e) => setTplSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Gaya Layout Renderer</label>
                <select
                  value={tplLayout}
                  onChange={(e) => setTplLayout(e.target.value as 'editorial' | 'botanical' | 'royal' | 'celestial')}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                >
                  <option value="editorial">Editorial (Modern Minimalist)</option>
                  <option value="botanical">Botanical (Sage Romance)</option>
                  <option value="royal">Royal (Keraton Heritage Gold)</option>
                  <option value="celestial">Celestial (Dark Starlight Glamour)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Thumbnail Image URL</label>
                <input
                  type="text"
                  required
                  value={tplThumb}
                  onChange={(e) => setTplThumb(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Deskripsi Template</label>
                <textarea
                  rows={2}
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Deskripsi singkat keunikan template..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewTemplateModal(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer"
                >
                  Simpan Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
