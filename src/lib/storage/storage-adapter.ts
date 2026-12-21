import {
  TemplateCategory,
  Template,
  UserProfile,
  Invitation,
  RSVP,
  Wish,
  Guest,
  Payment,
  PlatformStats,
  PlatformSettings,
  SecurityLog,
  UserRole,
} from '@/types';
import {
  INITIAL_CATEGORIES,
  INITIAL_TEMPLATES,
  DEMO_USERS,
  INITIAL_INVITATIONS,
} from './mock-data';
import { supabase, isSupabaseConfigured } from '../supabase/client';

const STORAGE_KEYS = {
  CATEGORIES: 'pwi_categories',
  TEMPLATES: 'pwi_templates_v2',
  USERS: 'pwi_users_v2',
  INVITATIONS: 'pwi_invitations_v2',
  PAYMENTS: 'pwi_payments',
  SETTINGS: 'pwi_platform_settings',
  SECURITY_LOGS: 'pwi_security_logs',
};

const DEFAULT_SETTINGS: PlatformSettings = {
  siteName: 'MAVENA Digital Atelier',
  supportEmail: 'concierge@mavena.id',
  maintenanceMode: false,
  paymentRetentionDays: 0,
  updated_at: '2026-01-01T00:00:00.000Z',
};

// Safe local storage helpers
function getLocal<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to set localStorage', err);
  }
}

// In-memory fallback if server-side or localStorage disabled
let memoryCategories = [...INITIAL_CATEGORIES];
let memoryTemplates = [...INITIAL_TEMPLATES];
let memoryUsers = [...DEMO_USERS];
let memoryInvitations: Invitation[] = [];

export const storageAdapter = {
  // ================= CATEGORIES =================
  async getCategories(): Promise<TemplateCategory[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('template_categories')
        .select('*')
        .order('sort_order', { ascending: true });
      if (!error && data && data.length > 0) return data;
    }
    const local = getLocal<TemplateCategory[]>(STORAGE_KEYS.CATEGORIES, memoryCategories);
    if (!local.length) {
      setLocal(STORAGE_KEYS.CATEGORIES, memoryCategories);
      return memoryCategories;
    }
    return local;
  },

  async createCategory(cat: Omit<TemplateCategory, 'id' | 'created_at'>): Promise<TemplateCategory> {
    const newCat: TemplateCategory = {
      ...cat,
      id: 'cat-' + Date.now(),
      created_at: new Date().toISOString(),
    };
    if (isSupabaseConfigured && supabase) {
      await supabase.from('template_categories').insert(newCat);
    }
    const current = await this.getCategories();
    const updated = [...current, newCat];
    memoryCategories = updated;
    setLocal(STORAGE_KEYS.CATEGORIES, updated);
    return newCat;
  },

  // ================= TEMPLATES =================
  async getTemplates(onlyActive = true): Promise<Template[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('templates').select('*');
      if (onlyActive) query = query.eq('is_active', true);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        return (data as Template[]).map((t) => ({
          ...t,
          price: typeof t.price === 'number' ? t.price : 150000,
        }));
      }
    }
    const local = getLocal<Template[]>(STORAGE_KEYS.TEMPLATES, memoryTemplates);
    if (!local.length) {
      setLocal(STORAGE_KEYS.TEMPLATES, memoryTemplates);
      return onlyActive ? memoryTemplates.filter((t) => t.is_active) : memoryTemplates;
    }
    return onlyActive ? local.filter((t) => t.is_active) : local;
  },

  async getTemplateBySlug(slug: string): Promise<Template | null> {
    const templates = await this.getTemplates(false);
    return templates.find((t) => t.slug === slug) || null;
  },

  async getTemplateById(id: string): Promise<Template | null> {
    const templates = await this.getTemplates(false);
    return templates.find((t) => t.id === id) || null;
  },

  async createTemplate(templateData: Omit<Template, 'id' | 'created_at' | 'updated_at'>): Promise<Template> {
    const newTemplate: Template = {
      ...templateData,
      id: 'tpl-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (isSupabaseConfigured && supabase) {
      await supabase.from('templates').insert(newTemplate);
    }
    const current = await this.getTemplates(false);
    const updated = [newTemplate, ...current];
    memoryTemplates = updated;
    setLocal(STORAGE_KEYS.TEMPLATES, updated);
    return newTemplate;
  },

  async updateTemplate(id: string, updates: Partial<Template>): Promise<Template | null> {
    const current = await this.getTemplates(false);
    const index = current.findIndex((t) => t.id === id);
    if (index === -1) return null;

    const updated = {
      ...current[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    current[index] = updated;

    if (isSupabaseConfigured && supabase) {
      await supabase.from('templates').update(updates).eq('id', id);
    }
    memoryTemplates = current;
    setLocal(STORAGE_KEYS.TEMPLATES, current);
    return updated;
  },

  async deleteTemplate(id: string): Promise<boolean> {
    const current = await this.getTemplates(false);
    const filtered = current.filter((t) => t.id !== id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('templates').delete().eq('id', id);
    }
    memoryTemplates = filtered;
    setLocal(STORAGE_KEYS.TEMPLATES, filtered);
    return true;
  },

  // ================= INVITATIONS =================
  async getInvitations(userId?: string, role: UserRole = 'customer'): Promise<Invitation[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('invitations').select('*, content:invitation_content(*)');
      if (role !== 'admin' && userId) {
        query = query.eq('user_id', userId);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) return data;
    }

    const local = getLocal<Invitation[]>(STORAGE_KEYS.INVITATIONS, memoryInvitations);

    const invMap = new Map<string, Invitation>();
    for (const item of local) {
      if (item && item.id) {
        invMap.set(item.id, item);
      }
    }

    const cleanMerged = Array.from(invMap.values());
    if (role === 'admin') {
      return cleanMerged;
    }
    if (userId) {
      return cleanMerged.filter((inv) => inv.user_id === userId);
    }
    return cleanMerged;
  },

  async getInvitationBySlug(slug: string): Promise<Invitation | null> {
    const cleanSlug = slug.toLowerCase().trim();

    // 0. Canonical template demo slugs always render their true template design & palette
    const demoSlugMap: Record<string, { invId: string; tplId: string }> = {
      'lumiere-editorial': { invId: 'inv-1', tplId: 'tpl-1' },
      'editorial-grace': { invId: 'inv-1', tplId: 'tpl-1' },
      'botanica-garden': { invId: 'inv-2', tplId: 'tpl-2' },
      'keraton-royal': { invId: 'inv-3', tplId: 'tpl-3' },
      'midnight-celestial': { invId: 'inv-4', tplId: 'tpl-4' },
    };

    if (demoSlugMap[cleanSlug]) {
      const { invId, tplId } = demoSlugMap[cleanSlug];
      const baseDemo = INITIAL_INVITATIONS.find((inv) => inv.id === invId);
      if (baseDemo) {
        const canonicalTemplate = await this.getTemplateById(tplId);
        return {
          ...baseDemo,
          template_id: tplId,
          template: canonicalTemplate || undefined,
        };
      }
    }

    const all = await this.getInvitations(undefined, 'admin');

    // 1. Direct slug match
    let invitation = all.find((inv) => inv.slug.toLowerCase() === cleanSlug);

    // 2. Friendly alias for Arya & Dinda
    if (!invitation && cleanSlug === 'arya-dinda') {
      invitation = all.find((inv) => inv.id === 'inv-1');
    }

    // 3. Match by template_id (e.g. tpl-1, tpl-2)
    if (!invitation) {
      invitation = all.find((inv) => inv.template_id === cleanSlug || inv.template?.slug.toLowerCase() === cleanSlug);
    }

    // 4. Fallback search in INITIAL_INVITATIONS
    if (!invitation) {
      invitation = INITIAL_INVITATIONS.find(
        (inv) =>
          inv.slug.toLowerCase() === cleanSlug ||
          inv.template_id === cleanSlug ||
          inv.slug.toLowerCase().includes(cleanSlug)
      );
    }

    if (!invitation) return null;

    // Always attach fresh template config so palette/layout updates reflect immediately
    const freshTemplate = await this.getTemplateById(invitation.template_id);
    return {
      ...invitation,
      template: freshTemplate || invitation.template,
    };
  },

  async getInvitationById(id: string): Promise<Invitation | null> {
    const all = await this.getInvitations(undefined, 'admin');
    const invitation = all.find((inv) => inv.id === id);
    if (!invitation) return null;
    const freshTemplate = await this.getTemplateById(invitation.template_id);
    return {
      ...invitation,
      template: freshTemplate || invitation.template,
    };
  },

  async createInvitation(payload: {
    userId: string;
    templateId: string;
    title: string;
    slug: string;
    eventDate: string;
    content: Invitation['content'];
    paymentId?: string;
  }): Promise<Invitation> {
    const template = await this.getTemplateById(payload.templateId);

    // OWASP A04: Verify paymentId actually exists and belongs to the user
    let verifiedPayment: Payment | null = null;
    if (payload.paymentId) {
      const candidate = await this.getPaymentById(payload.paymentId);
      if (candidate && candidate.user_id === payload.userId && candidate.status !== 'cancelled') {
        verifiedPayment = candidate;
      }
    }

    const newInvitation: Invitation = {
      id: 'inv-' + Date.now(),
      user_id: payload.userId,
      template_id: payload.templateId,
      template: template || undefined,
      title: payload.title,
      slug: payload.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      status: 'draft',
      event_date: payload.eventDate,
      views_count: 0,
      paid: verifiedPayment?.status === 'settled',
      payment_id: verifiedPayment?.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      content: payload.content,
      gallery: [],
      rsvps: [],
      wishes: [],
      guests: [],
    };

    if (isSupabaseConfigured && supabase) {
      await supabase.from('invitations').insert(newInvitation);
    }

    const all = await this.getInvitations(undefined, 'admin');
    const updated = [newInvitation, ...all];
    memoryInvitations = updated;
    setLocal(STORAGE_KEYS.INVITATIONS, updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('invitation-changed'));
    }
    return newInvitation;
  },

  async updateInvitation(id: string, updates: Partial<Invitation>): Promise<Invitation | null> {
    const all = await this.getInvitations(undefined, 'admin');
    const index = all.findIndex((i) => i.id === id);
    if (index === -1) return null;

    const updated: Invitation = {
      ...all[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (updates.template_id && updates.template_id !== all[index].template_id) {
      updated.template = (await this.getTemplateById(updates.template_id)) || undefined;
    }

    all[index] = updated;

    if (isSupabaseConfigured && supabase) {
      await supabase.from('invitations').update(updates).eq('id', id);
    }

    memoryInvitations = all;
    setLocal(STORAGE_KEYS.INVITATIONS, all);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('invitation-changed'));
    }
    return updated;
  },

  async deleteInvitation(id: string): Promise<boolean> {
    const all = await this.getInvitations(undefined, 'admin');
    const filtered = all.filter((i) => i.id !== id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('invitations').delete().eq('id', id);
    }
    memoryInvitations = filtered;
    setLocal(STORAGE_KEYS.INVITATIONS, filtered);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('invitation-changed'));
    }
    return true;
  },

  async incrementViews(slug: string): Promise<void> {
    const inv = await this.getInvitationBySlug(slug);
    if (!inv) return;
    await this.updateInvitation(inv.id, {
      views_count: (inv.views_count || 0) + 1,
    });
  },

  // ================= RSVPS =================
  async submitRSVP(payload: Omit<RSVP, 'id' | 'created_at'>): Promise<RSVP> {
    const newRsvp: RSVP = {
      ...payload,
      id: 'rsvp-' + Date.now(),
      created_at: new Date().toISOString(),
    };

    const inv = await this.getInvitationById(payload.invitation_id);
    if (inv) {
      const currentRsvps = inv.rsvps || [];
      await this.updateInvitation(inv.id, {
        rsvps: [newRsvp, ...currentRsvps],
      });
    }

    if (isSupabaseConfigured && supabase) {
      await supabase.from('rsvps').insert(newRsvp);
    }

    return newRsvp;
  },

  // ================= WISHES =================
  async submitWish(payload: Omit<Wish, 'id' | 'created_at'>): Promise<Wish> {
    const newWish: Wish = {
      ...payload,
      id: 'wsh-' + Date.now(),
      created_at: new Date().toISOString(),
    };

    const inv = await this.getInvitationById(payload.invitation_id);
    if (inv) {
      const currentWishes = inv.wishes || [];
      await this.updateInvitation(inv.id, {
        wishes: [newWish, ...currentWishes],
      });
    }

    if (isSupabaseConfigured && supabase) {
      await supabase.from('wishes').insert(newWish);
    }

    return newWish;
  },

  // ================= GUESTS =================
  async addGuest(payload: Omit<Guest, 'id' | 'created_at'>): Promise<Guest> {
    const newGuest: Guest = {
      ...payload,
      id: 'gst-' + Date.now(),
      created_at: new Date().toISOString(),
    };
    const inv = await this.getInvitationById(payload.invitation_id);
    if (inv) {
      const currentGuests = inv.guests || [];
      await this.updateInvitation(inv.id, {
        guests: [newGuest, ...currentGuests],
      });
    }
    return newGuest;
  },

  async addGuestsBulk(
    invitationId: string,
    guestList: { name: string; category?: string; phone?: string }[]
  ): Promise<Guest[]> {
    const inv = await this.getInvitationById(invitationId);
    if (!inv) return [];

    const now = Date.now();
    const newGuests: Guest[] = guestList
      .filter((g) => g.name && g.name.trim().length > 0)
      .map((g, idx) => ({
        id: `gst-${now}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        invitation_id: invitationId,
        name: g.name.trim(),
        category: g.category || 'Keluarga & Sahabat',
        phone: g.phone || undefined,
        attendance_status: 'uncertain',
        created_at: new Date().toISOString(),
      }));

    if (newGuests.length === 0) return [];

    const currentGuests = inv.guests || [];
    const updated = [...newGuests, ...currentGuests];
    await this.updateInvitation(invitationId, { guests: updated });
    return newGuests;
  },

  async deleteGuest(invitationId: string, guestId: string): Promise<boolean> {
    const inv = await this.getInvitationById(invitationId);
    if (!inv) return false;
    const filtered = (inv.guests || []).filter((g) => g.id !== guestId);
    await this.updateInvitation(invitationId, { guests: filtered });
    return true;
  },

  // ================= USERS =================
  async getUsers(): Promise<UserProfile[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('profiles').select('*');
      if (!error && data) return data;
    }
    const local = getLocal<UserProfile[]>(STORAGE_KEYS.USERS, memoryUsers);
    if (!local.length) {
      setLocal(STORAGE_KEYS.USERS, memoryUsers);
      return memoryUsers;
    }
    return local;
  },

  async createUser(user: UserProfile): Promise<UserProfile> {
    const users = await this.getUsers();
    const existingIndex = users.findIndex(
      (u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase()
    );
    if (existingIndex !== -1) {
      return users[existingIndex];
    }
    const updated = [user, ...users];
    memoryUsers = updated;
    setLocal(STORAGE_KEYS.USERS, updated);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').insert(user);
    }
    return user;
  },

  async updateUserRole(userId: string, role: UserRole): Promise<UserProfile | null> {
    const users = await this.getUsers();
    const index = users.findIndex((u) => u.id === userId);
    if (index === -1) return null;
    users[index].role = role;
    users[index].updated_at = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update({ role }).eq('id', userId);
    }

    memoryUsers = users;
    setLocal(STORAGE_KEYS.USERS, users);
    return users[index];
  },

  // ================= PLATFORM STATS =================
  async getPlatformStats(): Promise<PlatformStats> {
    const users = await this.getUsers();
    const invitations = await this.getInvitations(undefined, 'admin');
    const payments = await this.getPayments();

    const totalPublished = invitations.filter((i) => i.status === 'published').length;
    const totalViews = invitations.reduce((acc, curr) => acc + (curr.views_count || 0), 0);
    const totalRsvps = invitations.reduce((acc, curr) => acc + (curr.rsvps?.length || 0), 0);
    const totalWishes = invitations.reduce((acc, curr) => acc + (curr.wishes?.length || 0), 0);
    const totalRevenue = payments
      .filter((p) => p.status === 'settled')
      .reduce((acc, curr) => acc + curr.amount, 0);

    return {
      totalUsers: users.length,
      totalInvitations: invitations.length,
      totalPublished,
      totalRsvps,
      totalWishes,
      totalViews,
      totalPayments: payments.length,
      totalRevenue,
    };
  },

  // ================= PAYMENTS =================
  async getPayments(): Promise<Payment[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        const rows = data as Payment[];
        setLocal(STORAGE_KEYS.PAYMENTS, rows);
        return rows;
      }
    }
    return getLocal<Payment[]>(STORAGE_KEYS.PAYMENTS, []);
  },

  async getPaymentById(id: string): Promise<Payment | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('id', id)
        .single();
      if (!error && data) return data as Payment;
    }
    const payments = await this.getPayments();
    return payments.find((p) => p.id === id) || null;
  },

  async createPayment(data: Omit<Payment, 'id' | 'created_at' | 'updated_at'>): Promise<Payment> {
    const newPayment: Payment = {
      ...data,
      id: 'pay-' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (isSupabaseConfigured && supabase) {
      const { data: inserted, error } = await supabase
        .from('payments')
        .insert(newPayment)
        .select()
        .single();
      if (!error && inserted) {
        const row = inserted as Payment;
        const local = getLocal<Payment[]>(STORAGE_KEYS.PAYMENTS, []);
        setLocal(STORAGE_KEYS.PAYMENTS, [row, ...local.filter((p) => p.id !== row.id)]);
        return row;
      }
    }
    const payments = await this.getPayments();
    const updated = [newPayment, ...payments];
    setLocal(STORAGE_KEYS.PAYMENTS, updated);
    return newPayment;
  },

  async updatePayment(id: string, updates: Partial<Payment>): Promise<Payment | null> {
    const updatedAt = new Date().toISOString();
    let updated: Payment | null = null;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('payments')
        .update({ ...updates, updated_at: updatedAt })
        .eq('id', id)
        .select()
        .single();
      if (!error && data) {
        updated = data as Payment;
      }
    }

    const payments = getLocal<Payment[]>(STORAGE_KEYS.PAYMENTS, []);
    const index = payments.findIndex((p) => p.id === id);
    if (!updated) {
      if (index === -1) return null;
      updated = {
        ...payments[index],
        ...updates,
        updated_at: updatedAt,
      };
    }

    if (index !== -1) {
      payments[index] = updated;
    } else {
      payments.unshift(updated);
    }
    setLocal(STORAGE_KEYS.PAYMENTS, payments);

    // Sync paid status with linked invitation if present
    if (updated.invitation_id && updates.status) {
      await this.updateInvitation(updated.invitation_id, {
        paid: updates.status === 'settled',
        payment_id: updated.id,
      });
    }
    return updated;
  },

  async deletePayment(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('payments').delete().eq('id', id);
      if (!error) {
        const local = getLocal<Payment[]>(STORAGE_KEYS.PAYMENTS, []);
        setLocal(
          STORAGE_KEYS.PAYMENTS,
          local.filter((p) => p.id !== id)
        );
        return true;
      }
    }
    const payments = await this.getPayments();
    const filtered = payments.filter((p) => p.id !== id);
    if (filtered.length === payments.length) return false;
    setLocal(STORAGE_KEYS.PAYMENTS, filtered);
    return true;
  },

  async purgeExpiredPayments(
    retentionDays?: number
  ): Promise<{ removedCount: number; remaining: Payment[] }> {
    const payments = await this.getPayments();
    const days = retentionDays ?? (await this.getSettings()).paymentRetentionDays ?? 0;
    if (!days || days <= 0) {
      return { removedCount: 0, remaining: payments };
    }
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const expiredIds: string[] = [];
    const remaining = payments.filter((p) => {
      const ts = Math.max(
        new Date(p.created_at).getTime() || 0,
        new Date(p.updated_at || p.created_at).getTime() || 0
      );
      const keep = ts >= cutoff;
      if (!keep) expiredIds.push(p.id);
      return keep;
    });
    const removedCount = expiredIds.length;
    if (removedCount > 0) {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('payments').delete().in('id', expiredIds);
      }
      setLocal(STORAGE_KEYS.PAYMENTS, remaining);
    }
    return { removedCount, remaining };
  },

  async deleteAllPayments(): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('payments').delete().neq('id', '');
      if (error) return false;
    }
    setLocal(STORAGE_KEYS.PAYMENTS, []);
    return true;
  },

  // ================= DELETE USER =================
  async deleteUser(userId: string): Promise<boolean> {
    const users = await this.getUsers();
    const filtered = users.filter((u) => u.id !== userId);
    if (filtered.length === users.length) return false;

    if (isSupabaseConfigured && supabase) {
      let {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        const refreshed = await supabase.auth.refreshSession();
        session = refreshed.data.session;
      }

      if (session?.access_token) {
        let res = await fetch('/api/admin/users/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ userId }),
        });

        // If token was expired, refresh session once and retry
        if (res.status === 401) {
          const refreshed = await supabase.auth.refreshSession();
          if (refreshed.data.session?.access_token) {
            res = await fetch('/api/admin/users/delete', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${refreshed.data.session.access_token}`,
              },
              body: JSON.stringify({ userId }),
            });
          }
        }

        const json = (await res.json().catch(() => ({}))) as {
          success?: boolean;
          fallbackToClient?: boolean;
          error?: string;
        };
        if (!json.fallbackToClient && !res.ok) {
          throw new Error(json.error || `Gagal menghapus pengguna (${res.status}).`);
        }
        if (json.fallbackToClient) {
          const { error } = await supabase.from('profiles').delete().eq('id', userId);
          if (error) throw new Error(error.message);
        }
      } else {
        const { error } = await supabase.from('profiles').delete().eq('id', userId);
        if (error) {
          throw new Error('Sesi Supabase habis. Silakan keluar lalu login ulang sebagai Admin.');
        }
      }
    }

    memoryUsers = filtered;
    setLocal(STORAGE_KEYS.USERS, filtered);
    return true;
  },

  // ================= PLATFORM SETTINGS =================
  async getSettings(): Promise<PlatformSettings> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*')
        .eq('id', 'global')
        .single();
      if (!error && data) {
        const mapped: PlatformSettings = {
          siteName: data.site_name,
          supportEmail: data.support_email,
          maintenanceMode: data.maintenance_mode,
          paymentRetentionDays: (data.payment_retention_days ?? 0) as 0 | 7 | 30 | 90,
          updated_at: data.updated_at,
        };
        setLocal(STORAGE_KEYS.SETTINGS, mapped);
        return mapped;
      }
    }
    return getLocal<PlatformSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  },

  async saveSettings(settings: Omit<PlatformSettings, 'updated_at'>): Promise<PlatformSettings> {
    const updated: PlatformSettings = {
      ...settings,
      updated_at: new Date().toISOString(),
    };
    if (isSupabaseConfigured && supabase) {
      await supabase.from('platform_settings').upsert({
        id: 'global',
        site_name: updated.siteName,
        support_email: updated.supportEmail,
        maintenance_mode: updated.maintenanceMode,
        payment_retention_days: updated.paymentRetentionDays ?? 0,
        updated_at: updated.updated_at,
      });
    }
    setLocal(STORAGE_KEYS.SETTINGS, updated);
    return updated;
  },

  // ================= SECURITY AUDIT LOGS (OWASP A09) =================
  async getSecurityLogs(): Promise<SecurityLog[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('security_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!error && data) {
        const rows = data as SecurityLog[];
        setLocal(STORAGE_KEYS.SECURITY_LOGS, rows);
        return rows;
      }
    }
    return getLocal<SecurityLog[]>(STORAGE_KEYS.SECURITY_LOGS, []);
  },

  async addSecurityLog(
    entry: Omit<SecurityLog, 'id' | 'created_at'>
  ): Promise<SecurityLog> {
    const log: SecurityLog = {
      ...entry,
      id: 'sec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      created_at: new Date().toISOString(),
    };
    if (isSupabaseConfigured && supabase) {
      await supabase.from('security_logs').insert(log);
    }
    const existing = getLocal<SecurityLog[]>(STORAGE_KEYS.SECURITY_LOGS, []);
    const updated = [log, ...existing].slice(0, 100); // keep latest 100 events
    setLocal(STORAGE_KEYS.SECURITY_LOGS, updated);
    return log;
  },
};

