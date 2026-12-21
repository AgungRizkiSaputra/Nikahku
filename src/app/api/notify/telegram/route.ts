import { NextRequest, NextResponse } from 'next/server';

interface TelegramNotifyBody {
  paymentId?: string;
  senderName?: string;
  userEmail?: string;
  templateName?: string;
  amount?: number;
  provider?: string;
  status?: string;
  proofUrl?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TelegramNotifyBody;
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

    if (!botToken || !chatId) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        message: 'TELEGRAM_BOT_TOKEN atau TELEGRAM_ADMIN_CHAT_ID belum diatur di .env.local',
      });
    }

    const amountFormatted = Number(body.amount || 0).toLocaleString('id-ID');
    const statusLabel =
      body.status === 'settled'
        ? 'LUNAS (Otomatis)'
        : body.status === 'cancelled'
        ? 'DIBATALKAN'
        : 'MENUNGGU KONFIRMASI';

    const lines = [
      `<b>MAVENA — Notifikasi Pembayaran</b>`,
      ``,
      `<b>ID Transaksi:</b> <code>${escapeHtml(body.paymentId || '-')}</code>`,
      `<b>Status:</b> ${escapeHtml(statusLabel)}`,
      `<b>Metode:</b> ${escapeHtml((body.provider || 'manual').toUpperCase())}`,
      `<b>Template:</b> ${escapeHtml(body.templateName || '-')}`,
      `<b>Pengirim:</b> ${escapeHtml(body.senderName || '-')}`,
      body.userEmail ? `<b>Email Akun:</b> ${escapeHtml(body.userEmail)}` : '',
      `<b>Nominal:</b> Rp ${amountFormatted}`,
      ``,
      `Silakan cek Dashboard Admin untuk melihat detail transaksi.`,
    ].filter(Boolean);

    const caption = lines.join('\n');

    // If proofUrl is a base64 image data URL, sendPhoto directly to Telegram
    if (body.proofUrl && body.proofUrl.startsWith('data:image/')) {
      const match = body.proofUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1];
        const base64Data = match[2];
        const buffer = Buffer.from(base64Data, 'base64');
        const ext = mimeType.split('/')[1] || 'jpg';

        const formData = new FormData();
        formData.append('chat_id', chatId);
        formData.append('caption', caption);
        formData.append('parse_mode', 'HTML');
        formData.append('disable_notification', 'false');
        formData.append('photo', new Blob([buffer], { type: mimeType }), `bukti-tf.${ext}`);

        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
          method: 'POST',
          body: formData,
        });

        if (tgRes.ok) {
          return NextResponse.json({ ok: true, sent: 'photo' });
        }
      }
    }

    // Fallback to plain sendMessage
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: caption,
        parse_mode: 'HTML',
        disable_notification: false,
      }),
    });

    if (!tgRes.ok) {
      const errText = await tgRes.text();
      return NextResponse.json(
        { ok: false, error: 'Gagal mengirim notifikasi Telegram', detail: errText },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, sent: 'message' });
  } catch (err) {
    console.error('Telegram notify error:', err);
    return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 });
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
