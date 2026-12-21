import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get('orderId')?.trim();
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();

    if (!orderId || !serverKey) {
      return NextResponse.json({ status: 'pending', skipped: true });
    }

    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const endpoint = isProduction
      ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;

    const res = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${serverKey}:`).toString('base64'),
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json({ status: 'pending' });
    }

    const data = (await res.json()) as {
      transaction_status?: string;
      fraud_status?: string;
    };

    const txStatus = data.transaction_status || '';
    const fraudStatus = data.fraud_status || '';

    let mappedStatus: 'pending' | 'settled' | 'cancelled' = 'pending';
    if (txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus === 'accept')) {
      mappedStatus = 'settled';
    } else if (txStatus === 'cancel' || txStatus === 'deny' || txStatus === 'expire') {
      mappedStatus = 'cancelled';
    }

    if (mappedStatus !== 'pending') {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const supabaseKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

      if (supabaseUrl && supabaseKey) {
        const sb = createClient(supabaseUrl, supabaseKey);
        await sb
          .from('payments')
          .update({ status: mappedStatus, updated_at: new Date().toISOString() })
          .eq('gateway_order_id', orderId);
      }
    }

    return NextResponse.json({ status: mappedStatus, transaction_status: txStatus });
  } catch (err) {
    console.error('Midtrans status check error:', err);
    return NextResponse.json({ status: 'pending' });
  }
}
