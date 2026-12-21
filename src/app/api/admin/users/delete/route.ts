import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ fallbackToClient: true }, { status: 200 });
    }

    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'Missing admin authorization token' }, { status: 401 });
    }

    const body = (await req.json()) as { userId?: string };
    const targetUserId = body.userId?.trim();
    if (!targetUserId) {
      return NextResponse.json({ error: 'User ID wajib diisi' }, { status: 400 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // OWASP A01/A07: Verify caller is an authenticated admin
    const {
      data: { user: caller },
      error: authErr,
    } = await supabaseAdmin.auth.getUser(token);

    if (authErr || !caller) {
      return NextResponse.json({ error: 'Sesi admin tidak valid' }, { status: 401 });
    }

    if (caller.id === targetUserId) {
      return NextResponse.json(
        { error: 'Tidak dapat menghapus akun admin yang sedang digunakan.' },
        { status: 400 }
      );
    }

    const { data: callerProfile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', caller.id)
      .maybeSingle();

    if (callerProfile?.role !== 'admin') {
      return NextResponse.json({ error: 'Akses ditolak: khusus Admin.' }, { status: 403 });
    }

    // Delete from Supabase Auth (cascades to profiles) and also ensure profile row is removed
    await supabaseAdmin.auth.admin.deleteUser(targetUserId).catch(() => {});
    const { error: profileDeleteErr } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('id', targetUserId);

    if (profileDeleteErr) {
      return NextResponse.json(
        { error: `Gagal menghapus profil pengguna: ${profileDeleteErr.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Admin delete user error:', err);
    return NextResponse.json({ error: 'Gagal menghapus pengguna.' }, { status: 500 });
  }
}
