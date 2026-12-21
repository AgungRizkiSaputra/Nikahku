import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

interface MidtransWebhookBody {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
}

export async function GET() {
  return NextResponse.json({ ok: true, service: 'MAVENA Midtrans Webhook' });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as MidtransWebhookBody;

    // Allow Midtrans Dashboard "Test notification URL" health check pings cleanly (without mutating DB)
    if (
      !body ||
      !body.order_id ||
      body.order_id === 'sample-order-id' ||
      body.order_id.startsWith('payment_notif_test')
    ) {
      return NextResponse.json({ ok: true, test: true });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();

    if (!serverKey) {
      return NextResponse.json({ error: 'Midtrans server key not configured' }, { status: 503 });
    }

    const orderId = body.order_id || '';
    const statusCode = body.status_code || '';
    const grossAmount = body.gross_amount || '';
    const signatureKey = body.signature_key || '';

    // OWASP A02/A07: Verify Midtrans SHA-512 signature
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');

    if (!signatureKey || signatureKey !== expectedSignature) {
      return NextResponse.json({ error: 'Invalid Midtrans signature' }, { status: 403 });
    }

    const txStatus = body.transaction_status || '';
    const fraudStatus = body.fraud_status || '';

    let mappedStatus: 'pending' | 'settled' | 'cancelled' = 'pending';
    if (txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus === 'accept')) {
      mappedStatus = 'settled';
    } else if (txStatus === 'cancel' || txStatus === 'deny' || txStatus === 'expire') {
      mappedStatus = 'cancelled';
    }

    // Sync payment status to Supabase if configured
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (supabaseUrl && supabaseKey && orderId) {
      const sb = createClient(supabaseUrl, supabaseKey);
      const { data: updatedPayment } = await sb
        .from('payments')
        .update({ status: mappedStatus, updated_at: new Date().toISOString() })
        .eq('gateway_order_id', orderId)
        .select('id, invitation_id')
        .maybeSingle();

      if (updatedPayment?.invitation_id) {
        await sb
          .from('invitations')
          .update({
            paid: mappedStatus === 'settled',
            payment_id: updatedPayment.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', updatedPayment.invitation_id);
      }
    }

    // Send instant Telegram notification when payment settles
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
    if (botToken && chatId && mappedStatus === 'settled') {
      const amountFmt = Number(grossAmount || 0).toLocaleString('id-ID');
      const text = [
        `<b>MAVENA — Pembayaran Otomatis LUNAS</b>`,
        ``,
        `<b>Order ID:</b> <code>${orderId}</code>`,
        `<b>Metode:</b> ${(body.payment_type || 'midtrans').toUpperCase()}`,
        `<b>Nominal:</b> Rp ${amountFmt}`,
        `<b>Status:</b> LUNAS via Midtrans Webhook`,
      ].join('\n');

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
        }),
      }).catch((e) => console.error('Webhook Telegram notify failed:', e));
    }

    return NextResponse.json({
      received: true,
      order_id: orderId,
      mapped_status: mappedStatus,
    });
  } catch (err) {
    console.error('Midtrans webhook error:', err);
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }
}
