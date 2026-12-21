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

    const providerLower = (body.provider || 'manual').toLowerCase();
    const isManualTransfer = providerLower.includes('manual') || providerLower.includes('seabank');

    // For Midtrans, only notify Telegram once settled (no pending noise)
    if (!isManualTransfer && body.status !== 'settled') {
      return NextResponse.json({ ok: true, skipped: true, reason: 'midtrans-pending-skipped' });
    }

    const amountFormatted = Number(body.amount || 0).toLocaleString('id-ID');
    const statusLabel =
      body.status === 'settled'
        ? 'LUNAS (Otomatis)'
        : body.status === 'cancelled'
        ? 'DIBATALKAN'
        : 'MENUNGGU KONFIRMASI ADMIN';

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
      isManualTransfer
        ? `Cek mutasi SeaBank, lalu konfirmasi langsung lewat tombol di bawah:`
        : `Pembayaran otomatis terverifikasi. Customer sudah dapat membuat undangan.`,
    ].filter(Boolean);

    const caption = lines.join('\n');

    const replyMarkup =
      isManualTransfer && body.paymentId && body.status === 'pending'
        ? JSON.stringify({
            inline_keyboard: [
              [
                { text: 'Konfirmasi Lunas', callback_data: `confirm:${body.paymentId}` },
                { text: 'Batalkan', callback_data: `cancel:${body.paymentId}` },
              ],
            ],
          })
        : undefined;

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
        if (replyMarkup) {
          formData.append('reply_markup', replyMarkup);
        }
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
        ...(replyMarkup ? { reply_markup: JSON.parse(replyMarkup) } : {}),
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
