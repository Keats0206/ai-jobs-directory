import Link from 'next/link';
import { SponsorLink } from '@/components/sponsor-link';
import { activeSponsors, SPONSOR_PRICE_USD, SPONSOR_SLOTS } from '@/lib/sponsors';

/** Pinned sponsor cards above the role list, plus an open-slot card while slots remain. */
export function SponsorSlot({ field }: { field: string }) {
  const sponsors = activeSponsors();
  const open = sponsors.length < SPONSOR_SLOTS;
  return (
    <div className="mb-10 grid gap-3 sm:grid-cols-2">
      {sponsors.map((s) => (
        <SponsorLink
          key={s.name}
          href={s.url}
          sponsor={s.name}
          field={field}
          className="tile flex flex-col gap-1 rounded-md p-4"
        >
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Sponsored</span>
          <span className="font-heading text-lg font-medium leading-tight tracking-tight">{s.name}</span>
          <span className="text-sm text-muted-foreground">{s.tagline}</span>
        </SponsorLink>
      ))}
      {open && (
        <Link
          href="/sponsor"
          className="flex flex-col justify-center gap-1 rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground transition-colors hover:bg-card"
        >
          <span className="font-medium text-foreground">Hiring AI trainers?</span>
          <span>Pin your platform here for ${SPONSOR_PRICE_USD}/month →</span>
        </Link>
      )}
    </div>
  );
}
