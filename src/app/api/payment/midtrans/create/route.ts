import { NextRequest, NextResponse } from 'next/server';

interface CreateMidtransBody {
  orderId?: string;
  amount?: number;
  customerName?: string;
  customerEmail?: string;
  templateName?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CreateMidtransBody;
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();

    if (!serverKey) {
      return NextResponse.json({
        configured: false,
        message: 'MIDTRANS_SERVER_KEY belum diatur di .env.local',
      });
    }

    const orderId = (body.orderId || `MVN-${Date.now()}`).slice(0, 50);
    const grossAmount = Math.round(Number(body.amount || 0));

    if (!grossAmount || grossAmount < 1000) {
      return NextResponse.json(
        { configured: true, error: 'Nominal transaksi tidak valid.' },
        { status: 400 }
      );
    }

    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const endpoint = isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    const authHeader = 'Basic ' + Buffer.from(`${serverKey}:`).toString('base64');

    const payload = {
      transaction_details: {
        order_id: orderId,
        gross_amount: grossAmount,
      },
      item_details: [
        {
          id: 'template-invite',
          price: grossAmount,
          quantity: 1,
          name: (body.templateName || 'Undangan Digital MAVENΑ').slice(0, 50),
        },
      ],
      customer_details: {
        first_name: (body.customerName || 'Customer').slice(0, 50),
        email: body.customerEmail || 'customer@mavena.id',
      },
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
    };

    if (!res.ok || !data.token) {
      return NextResponse.json(
        {
          configured: true,
          error: data.error_messages?.join(', ') || 'Gagal membuat transaksi Midtrans.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      configured: true,
      orderId,
      token: data.token,
      redirect_url: data.redirect_url,
      isProduction,
    });
  } catch (err) {
    console.error('Midtrans create error:', err);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
