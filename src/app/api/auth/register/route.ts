import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sanitizeInput, validateEmail, validatePassword } from '@/lib/auth-security';

interface RegisterBody {
  fullName?: string;
  email?: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ fallbackToClient: true }, { status: 200 });
    }

    const body = (await req.json()) as RegisterBody;
    const cleanName = sanitizeInput(body.fullName || '', 80);
    const cleanEmail = sanitizeInput(body.email || '', 100).toLowerCase().trim();
    const password = body.password || '';

    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json(
        { error: 'Nama lengkap mempelai minimal 2 karakter.' },
        { status: 400 }
      );
    }

    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.isValid) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }

    const passCheck = validatePassword(password, true);
    if (!passCheck.isValid) {
      return NextResponse.json({ error: passCheck.error }, { status: 400 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Create user via Admin API with email_confirm: true (bypasses Supabase free SMTP rate limit)
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: cleanName,
        role: 'customer',
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        return NextResponse.json(
          { error: 'Email sudah terdaftar. Silakan pilih tab "Masuk Akun" untuk login.' },
          { status: 409 }
        );
      }
      if (msg.includes('invalid')) {
        return NextResponse.json(
          { error: 'Alamat email tidak valid. Silakan periksa kembali.' },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Ensure profile row exists in public.profiles
    if (data.user) {
      await supabaseAdmin.from('profiles').upsert(
        {
          id: data.user.id,
          email: cleanEmail,
          full_name: cleanName,
          avatar_url: '',
          role: 'customer',
        },
        { onConflict: 'id' }
      );
    }

    return NextResponse.json({
      success: true,
      userId: data.user?.id,
    });
  } catch (err) {
    console.error('Register API error:', err);
    return NextResponse.json({ error: 'Gagal memproses pendaftaran.' }, { status: 500 });
  }
}
