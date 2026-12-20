import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Container } from '@/components/page-shell';
import { Headline } from '@/components/training-ui';
import { activeSponsors, SPONSOR_PRICE_USD, SPONSOR_SLOTS } from '@/lib/sponsors';

export const metadata: Metadata = {
  title: 'Sponsor Artificial Jobs — Pin Your Platform Above Every AI Training Role',
  description: `Put your AI training platform at the top of every Artificial Jobs field page for $${SPONSOR_PRICE_USD}/month. ${SPONSOR_SLOTS} slots, cancel anytime.`,
  alternates: { canonical: '/sponsor' },
};

const INCLUDED = [
  ['Pinned on every field page', 'Your card sits above the ranked role list on every AI training jobs page: law, medicine, software engineering, PhDs and the rest.'],
  ['Clearly labelled', 'Marked “Sponsored” and linked with rel="sponsored", so readers trust the rest of the list.'],
  [`${SPONSOR_SLOTS} slots only`, 'We never show more than three sponsors at once.'],
  ['Monthly clicks report', 'At the end of each month you get the clicks your card sent, so you can judge it on results.'],
];

const NOTICES: Record<string, string> = {
  paid: 'Payment received, thank you. Your card goes live within one business day; we’ll email you when it does.',
  unavailable: 'Checkout is temporarily unavailable. Please try again in a few minutes.',
};

export default async function SponsorPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const notice = status ? NOTICES[status] : undefined;
  const left = SPONSOR_SLOTS - activeSponsors().length;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Container className="pb-24 pt-16 sm:pt-24">
          {notice && <p role="status" className="mb-8 max-w-3xl rounded-md border border-border bg-card p-4 text-sm">{notice}</p>}
          <p className="mb-6 text-sm text-muted-foreground">Sponsor</p>
          <Headline
            lead="Reach experts looking for AI training work."
            rest={`Pin your platform above every role on Artificial Jobs for $${SPONSOR_PRICE_USD}/month.`}
          />
          <ul className="mt-12 grid max-w-4xl gap-x-10 gap-y-8 sm:grid-cols-2">
            {INCLUDED.map(([title, body]) => (
              <li key={title}>
                <h2 className="font-heading text-lg font-medium tracking-tight">{title}</h2>
                <p className="mt-1 text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-12 max-w-3xl text-[17px] leading-relaxed text-muted-foreground">
            Upfront: we’re a small, focused board, about 2,400 page views a month and growing. That’s why the price is low.
            Billed monthly, cancel anytime.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            {left > 0 ? (
              <form action="/api/sponsor/checkout" method="post">
                <button type="submit" className="btn-money h-11 rounded-full px-6 text-sm font-medium">
                  Sponsor for ${SPONSOR_PRICE_USD}/month
                </button>
              </form>
            ) : (
              <p className="font-medium">All slots are taken right now. Check back next month.</p>
            )}
            {left > 0 && <span className="text-sm text-muted-foreground">{left} of {SPONSOR_SLOTS} slots open · secure checkout by Stripe</span>}
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
