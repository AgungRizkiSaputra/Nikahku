import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const BUCKET_NAME = 'wedding-media';
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25MB

interface SignedUploadRequest {
  fileName?: string;
  fileSize?: number;
  contentType?: string;
}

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

    const body = (await req.json()) as SignedUploadRequest;
    const fileName = body.fileName || 'music.mp3';
    const fileSize = Number(body.fileSize || 0);
    const contentType = body.contentType || 'audio/mpeg';

    if (fileSize <= 0 || fileSize > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file musik harus antara 1 byte hingga 25MB.' },
        { status: 400 }
      );
    }

    const isAudioMime = contentType.startsWith('audio/');
    const isAudioExt = /\.(mp3|m4a|wav|ogg|aac|webm)$/i.test(fileName);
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

    const safeExt = (fileName.split('.').pop() || 'mp3')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const filePath = `music/audio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .createSignedUploadUrl(filePath);

    if (signedError || !signedData) {
      return NextResponse.json(
        { error: `Gagal membuat izin upload audio: ${signedError?.message || 'unknown'}` },
        { status: 500 }
      );
    }

    const { data: publicData } = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return NextResponse.json({
      signedUrl: signedData.signedUrl,
      token: signedData.token,
      path: filePath,
      publicUrl: publicData.publicUrl,
    });
  } catch (err) {
    console.error('Audio signed upload API error:', err);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat menyiapkan upload audio.' },
      { status: 500 }
    );
  }
}
