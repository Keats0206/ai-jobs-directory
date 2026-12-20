import { SPONSOR_PRICE_USD } from '@/lib/sponsors';

/** Starts a Stripe Checkout subscription for a sponsor slot and redirects to it. */
export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const sent = request.headers.get('origin');
  if (sent && sent !== origin) return Response.json({ error: 'Invalid origin' }, { status: 403 });

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error('Sponsor checkout unavailable: STRIPE_SECRET_KEY is not configured');
    return Response.redirect(`${origin}/sponsor?status=unavailable`, 303);
  }

  const form = new URLSearchParams({
    mode: 'subscription',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(SPONSOR_PRICE_USD * 100),
    'line_items[0][price_data][recurring][interval]': 'month',
    'line_items[0][price_data][product_data][name]': 'Artificial Jobs sponsored platform slot',
    'custom_fields[0][key]': 'company',
    'custom_fields[0][label][type]': 'custom',
    'custom_fields[0][label][custom]': 'Company name',
    'custom_fields[0][type]': 'text',
    'custom_fields[1][key]': 'landing_url',
    'custom_fields[1][label][type]': 'custom',
    'custom_fields[1][label][custom]': 'Link people should land on',
    'custom_fields[1][type]': 'text',
    'custom_fields[2][key]': 'tagline',
    'custom_fields[2][label][type]': 'custom',
    'custom_fields[2][label][custom]': 'One-line tagline',
    'custom_fields[2][type]': 'text',
    'custom_fields[2][optional]': 'true',
    allow_promotion_codes: 'true',
    success_url: `${origin}/sponsor?status=paid`,
    cancel_url: `${origin}/sponsor`,
  });

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const session = await res.json();
    if (!res.ok || !session.url) throw new Error(session?.error?.message || `Stripe responded ${res.status}`);
    return Response.redirect(session.url, 303);
  } catch (error) {
    console.error('Sponsor checkout failed:', error instanceof Error ? error.message : 'provider error');
    return Response.redirect(`${origin}/sponsor?status=unavailable`, 303);
  }
}
