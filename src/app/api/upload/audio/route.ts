import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const BUCKET_NAME = 'wedding-media';
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25MB

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: 'Supabase Storage belum dikonfigurasi di server.' },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File audio tidak ditemukan.' }, { status: 400 });
    }

    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file musik maksimal 25MB.' },
        { status: 400 }
      );
    }

    const isAudioMime = file.type.startsWith('audio/');
    const isAudioExt = /\.(mp3|m4a|wav|ogg|aac|webm)$/i.test(file.name);
    if (!isAudioMime && !isAudioExt) {
      return NextResponse.json(
        { error: 'Format file harus berupa audio (MP3, M4A, WAV, OGG, AAC).' },
        { status: 400 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Ensure public bucket exists
    const { data: bucket } = await supabaseAdmin.storage.getBucket(BUCKET_NAME);
    if (!bucket) {
      const { error: bucketErr } = await supabaseAdmin.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: MAX_AUDIO_BYTES,
      });
      if (bucketErr && !bucketErr.message.toLowerCase().includes('already')) {
        return NextResponse.json(
          { error: 'Gagal menyiapkan penyimpanan audio.' },
          { status: 500 }
        );
      }
    }

    const safeExt = (file.name.split('.').pop() || 'mp3')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const filePath = `music/audio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(filePath, Buffer.from(arrayBuffer), {
        contentType: file.type || 'audio/mpeg',
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal mengunggah audio: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicData } = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return NextResponse.json({
      url: publicData.publicUrl,
      size: file.size,
    });
  } catch (err) {
    console.error('Audio upload API error:', err);
    return NextResponse.json({ error: 'Terjadi kesalahan saat mengunggah audio.' }, { status: 500 });
  }
}
