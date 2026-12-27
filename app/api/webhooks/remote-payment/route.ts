import { NextResponse } from 'next/server';

import { getEnabledPaymentProviders } from '@/config/payments';
import {
  isWebhookAlreadyProcessed,
  markOrderPaymentStatus,
  recordWebhookProcessed,
} from '@/lib/payments/mark-paid';
import { parsePublicOrderNumber } from '@/lib/orders/public-number';
import {
  getOrderById,
  getOrderByPaymentId,
  getOrderByPublicNumber,
} from '@/lib/orders/store';
import type { Order } from '@/types/order';

export const runtime = 'nodejs';

async function resolveOrderFromRemoteCallback(orderIdField: string): Promise<Order | null> {
  const byPayment = await getOrderByPaymentId(`remote_${orderIdField}`);
  if (byPayment) return byPayment;

  const publicNumber = parsePublicOrderNumber(orderIdField);
  if (publicNumber !== null) {
    const byPublic = await getOrderByPublicNumber(publicNumber);
    if (byPublic) return byPublic;
  }

  return getOrderById(orderIdField);
}

/**
 * Woo Remote Payment Client callback — POST order_id only (wc-api/processremotepayment).
 */
export async function POST(request: Request) {
  if (!getEnabledPaymentProviders().some((p) => p.id === 'remote-payment')) {
    return NextResponse.json(
      { ok: false, error: 'Remote payments are disabled.' },
      { status: 503 },
    );
  }

  try {
    const contentType = request.headers.get('content-type') ?? '';
    const fields = new Map<string, string>();

    if (contentType.includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      for (const [key, value] of Object.entries(body)) {
        if (value !== undefined && value !== null) fields.set(key, String(value));
      }
    } else {
      const form = await request.formData();
      for (const [key, value] of form.entries()) {
        fields.set(key, String(value));
      }
    }

    const orderId = (fields.get('order_id') ?? fields.get('orderId') ?? '').trim();
    if (!orderId) {
      return new NextResponse('Bad Request', { status: 400 });
    }

    const order = await resolveOrderFromRemoteCallback(orderId);
    if (!order) {
      return new NextResponse('Not Found', { status: 404 });
    }

    const eventId = `woo_remote_${orderId}`;
    if (await isWebhookAlreadyProcessed('remote-payment', eventId)) {
      return new NextResponse('OK', {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    if (order.payment?.status === 'paid') {
      await recordWebhookProcessed({
        provider: 'remote-payment',
        eventId,
        eventType: 'remote-payment.paid',
        paymentId: order.payment.paymentId,
      });
      return new NextResponse('OK', {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const paymentId = order.payment?.paymentId ?? `remote_${orderId}`;

    await markOrderPaymentStatus({
      paymentId,
      orderId: order.id,
      status: 'paid',
      amountMinor: order.total.amount,
      providerReference: paymentId,
    });

    await recordWebhookProcessed({
      provider: 'remote-payment',
      eventId,
      eventType: 'remote-payment.paid',
      paymentId,
    });

    return new NextResponse('OK', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (error) {
    console.error('[remote-payment webhook]', {
      message: error instanceof Error ? error.message : 'unknown',
    });
    return NextResponse.json(
      {
        ok: false,
        error: 'Unable to process callback.',
      },
      { status: 400 },
    );
  }
}