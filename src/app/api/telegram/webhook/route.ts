import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface TelegramCallbackQuery {
  id: string;
  from?: { id: number };
  data?: string;
  message?: {
    message_id: number;
    chat?: { id: number };
    caption?: string;
    text?: string;
  };
}

interface TelegramUpdate {
  callback_query?: TelegramCallbackQuery;
}

export async function GET() {
  return NextResponse.json({ ok: true, service: 'MAVENA Telegram Callback Webhook' });
}

export async function POST(req: NextRequest) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

    if (!botToken || !adminChatId) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const update = (await req.json().catch(() => ({}))) as TelegramUpdate;
    const cb = update.callback_query;
    if (!cb || !cb.data) {
      return NextResponse.json({ ok: true });
    }

    // OWASP A01/A07: Verify only the configured Admin Chat ID can trigger payment confirmation
    const senderId = String(cb.from?.id || '');
    const msgChatId = String(cb.message?.chat?.id || '');
    if (senderId !== adminChatId && msgChatId !== adminChatId) {
      await answerCallback(botToken, cb.id, 'Akses ditolak: bukan akun Admin.');
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 403 });
    }

    const [action, paymentId] = cb.data.split(':');
    if (!paymentId || (action !== 'confirm' && action !== 'cancel')) {
      await answerCallback(botToken, cb.id, 'Aksi tidak dikenali.');
      return NextResponse.json({ ok: true });
    }

    const nextStatus = action === 'confirm' ? 'settled' : 'cancelled';
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (supabaseUrl && serviceKey) {
      const sb = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { data: updated } = await sb
        .from('payments')
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', paymentId)
        .select('id, invitation_id')
        .maybeSingle();

      if (updated?.invitation_id) {
        await sb
          .from('invitations')
          .update({
            paid: nextStatus === 'settled',
            payment_id: updated.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', updated.invitation_id);
      }

      await sb.from('security_logs').insert({
        id: 'sec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        event: nextStatus === 'settled' ? 'PAYMENT_CONFIRMED_TELEGRAM' : 'PAYMENT_CANCELLED_TELEGRAM',
        actor_email: 'admin-telegram',
        severity: 'info',
        details: `Pembayaran ${paymentId} diubah menjadi ${nextStatus} langsung dari Telegram Admin.`,
        created_at: new Date().toISOString(),
      });
    }

    const statusBadge =
      nextStatus === 'settled'
        ? '✅ DIKONFIRMASI LUNAS VIA TELEGRAM'
        : '❌ DIBATALKAN VIA TELEGRAM';

    await answerCallback(
      botToken,
      cb.id,
      nextStatus === 'settled' ? 'Pembayaran dikonfirmasi Lunas!' : 'Pembayaran dibatalkan.'
    );

    if (cb.message?.message_id && cb.message?.chat?.id) {
      const original = cb.message.caption || cb.message.text || '';
      const updatedBody = `${original}\n\n<b>Hasil:</b> ${statusBadge}`;
      const isPhoto = Boolean(cb.message.caption);

      await fetch(
        `https://api.telegram.org/bot${botToken}/${isPhoto ? 'editMessageCaption' : 'editMessageText'}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: cb.message.chat.id,
            message_id: cb.message.message_id,
            ...(isPhoto ? { caption: updatedBody } : { text: updatedBody }),
            parse_mode: 'HTML',
            reply_markup: { inline_keyboard: [] },
          }),
        }
      );
    }

    return NextResponse.json({ ok: true, paymentId, status: nextStatus });
  } catch (err) {
    console.error('Telegram webhook error:', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

async function answerCallback(botToken: string, callbackQueryId: string, text: string) {
  await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text,
      show_alert: false,
    }),
  }).catch(() => {});
}
