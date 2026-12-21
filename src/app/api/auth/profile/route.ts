import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
    }

    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return NextResponse.json({ error: 'Missing access token' }, { status: 401 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // OWASP A01/A07: Verify JWT token directly with Supabase Auth
    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profile) {
      return NextResponse.json({ profile });
    }

    // Fallback: create missing profile row if trigger was skipped
    const fallbackName =
      (user.user_metadata?.full_name as string) ||
      user.email?.split('@')[0] ||
      'Pengguna';
    const fallbackRole =
      user.user_metadata?.role === 'admin' || user.user_metadata?.role === 'guest'
        ? user.user_metadata.role
        : 'customer';

    const { data: created, error: insertError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email || '',
          full_name: fallbackName,
          avatar_url: '',
          role: fallbackRole,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (insertError || !created) {
      return NextResponse.json({
        profile: {
          id: user.id,
          email: user.email || '',
          full_name: fallbackName,
          role: fallbackRole,
          created_at: user.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json({ profile: created });
  } catch (err) {
    console.error('Profile API error:', err);
    return NextResponse.json({ error: 'Failed to resolve profile' }, { status: 500 });
  }
}
