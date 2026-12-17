'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '@/types';
import { DEMO_USERS } from './storage/mock-data';
import { storageAdapter } from './storage/storage-adapter';
import { supabase, isSupabaseConfigured } from './supabase/client';
import { hashPassword, sanitizeInput, validateEmail, validatePassword, resetRateLimit } from './auth-security';

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: UserProfile;
}

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  isLoading: boolean;
  loginAs: (role: UserRole) => Promise<void>;
  loginWithEmail: (email: string, password?: string) => Promise<AuthResult>;
  registerWithEmail: (fullName: string, email: string, password?: string) => Promise<AuthResult>;
  logout: () => void;
  switchRole: (newRole: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_USER_KEY = 'pwi_auth_user_v2';
const CREDENTIALS_KEY = 'pwi_user_credentials';

function getStoredCredentials(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CREDENTIALS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredCredential(email: string, hashedPass: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getStoredCredentials();
    current[email.toLowerCase().trim()] = hashedPass;
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check local session or Supabase session
    async function initAuth() {
      if (isSupabaseConfigured && supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();
          if (profile) {
            setUser(profile);
            setIsLoading(false);
            return;
          }
        }
      }

      // Check localStorage for active session
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(AUTH_USER_KEY);
        if (saved) {
          try {
            setUser(JSON.parse(saved));
          } catch {
            setUser(null);
          }
        } else {
          // Unauthenticated visitors start cleanly as guest
          const guestUser: UserProfile = {
            id: 'guest-anon',
            email: 'guest@mavena.id',
            full_name: 'Pengunjung',
            role: 'guest',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setUser(guestUser);
        }
      }
      setIsLoading(false);
    }

    initAuth();
  }, []);

  const loginAs = async (targetRole: UserRole) => {
    setIsLoading(true);
    const demo = DEMO_USERS.find((u) => u.role === targetRole) || {
      id: 'usr-' + targetRole + '-' + Date.now(),
      email: `${targetRole}@pernikahan.id`,
      full_name: targetRole.toUpperCase() + ' Demo User',
      role: targetRole,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setUser(demo);
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(demo));
    }
    setIsLoading(false);
  };

  const loginWithEmail = async (email: string, password = ''): Promise<AuthResult> => {
    setIsLoading(true);
    try {
      const cleanEmail = sanitizeInput(email, 100).toLowerCase().trim();
      const emailCheck = validateEmail(cleanEmail);
      if (!emailCheck.isValid) {
        setIsLoading(false);
        return { success: false, error: emailCheck.error };
      }

      const passCheck = validatePassword(password, false);
      if (!passCheck.isValid) {
        setIsLoading(false);
        return { success: false, error: passCheck.error };
      }

      // If Supabase is configured, use real Supabase Auth
      if (isSupabaseConfigured && supabase) {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (authError || !authData.user) {
          await storageAdapter.addSecurityLog({
            event: 'LOGIN_FAILED',
            actor_email: cleanEmail,
            severity: 'warning',
            details: 'Percobaan login Supabase gagal.',
          });
          setIsLoading(false);
          return {
            success: false,
            error: authError?.message || 'Email atau kata sandi tidak sesuai.',
          };
        }
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();
        if (profile) {
          resetRateLimit();
          setUser(profile);
          setIsLoading(false);
          return { success: true, user: profile };
        }
      }

      const users = await storageAdapter.getUsers();
      const found = users.find((u) => u.email.toLowerCase() === cleanEmail);

      if (!found) {
        setIsLoading(false);
        return {
          success: false,
          error: 'Akun dengan email ini tidak ditemukan. Silakan periksa kembali atau daftar baru.',
        };
      }

      // Verify password hash strictly (OWASP A02 & A07)
      const credentials = getStoredCredentials();
      const storedHash = credentials[cleanEmail];
      const providedHash = await hashPassword(password);

      const isBootstrapAdmin =
        (cleanEmail === 'admin@mavena.id' || cleanEmail === 'admin@pernikahan.id') &&
        !storedHash &&
        password === 'admin123';
      const isHashMatch = storedHash ? storedHash === providedHash : false;

      if (!isHashMatch && !isBootstrapAdmin) {
        await storageAdapter.addSecurityLog({
          event: 'LOGIN_FAILED',
          actor_email: cleanEmail,
          severity: 'warning',
          details: 'Percobaan login gagal: kata sandi tidak sesuai.',
        });
        setIsLoading(false);
        return {
          success: false,
          error: 'Kata sandi tidak sesuai. Pastikan pengetikan huruf besar dan kecil benar.',
        };
      }

      // Persist hashed password on initial admin login
      if (!storedHash) {
        saveStoredCredential(cleanEmail, providedHash);
      }

      await storageAdapter.addSecurityLog({
        event: 'LOGIN_SUCCESS',
        actor_email: cleanEmail,
        severity: 'info',
        details: `Login berhasil dengan role ${found.role}.`,
      });

      resetRateLimit();
      setUser(found);
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(found));
      }
      setIsLoading(false);
      return { success: true, user: found };
    } catch (err: unknown) {
      setIsLoading(false);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Terjadi kendala saat memproses login.',
      };
    }
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password = ''
  ): Promise<AuthResult> => {
    setIsLoading(true);
    try {
      const cleanName = sanitizeInput(fullName, 80);
      const cleanEmail = sanitizeInput(email, 100).toLowerCase().trim();

      if (!cleanName || cleanName.length < 2) {
        setIsLoading(false);
        return { success: false, error: 'Nama lengkap mempelai minimal 2 karakter.' };
      }

      const emailCheck = validateEmail(cleanEmail);
      if (!emailCheck.isValid) {
        setIsLoading(false);
        return { success: false, error: emailCheck.error };
      }

      const passCheck = validatePassword(password, true);
      if (!passCheck.isValid) {
        setIsLoading(false);
        return { success: false, error: passCheck.error };
      }

      const users = await storageAdapter.getUsers();
      const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (existing) {
        setIsLoading(false);
        return {
          success: false,
          error: 'Email sudah terdaftar. Silakan pilih tab "Masuk Akun" untuk login.',
        };
      }

      const hashedPassword = await hashPassword(password);
      saveStoredCredential(cleanEmail, hashedPassword);

      const newUser: UserProfile = {
        id: 'usr-' + Date.now(),
        email: cleanEmail,
        full_name: cleanName,
        role: 'customer',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await storageAdapter.createUser(newUser);
      resetRateLimit();
      setUser(newUser);
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(newUser));
      }
      setIsLoading(false);
      return { success: true, user: newUser };
    } catch (err: unknown) {
      setIsLoading(false);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Gagal mendaftarkan akun.',
      };
    }
  };

  const logout = () => {
    // Switch to Guest role
    const guestUser: UserProfile = {
      id: 'guest-anon',
      email: 'guest@public.id',
      full_name: 'Pengunjung',
      role: 'guest',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setUser(guestUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(guestUser));
    }
    if (isSupabaseConfigured && supabase) {
      supabase.auth.signOut();
    }
  };

  const switchRole = (newRole: UserRole) => {
    loginAs(newRole);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'guest',
        isLoading,
        loginAs,
        loginWithEmail,
        registerWithEmail,
        logout,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

