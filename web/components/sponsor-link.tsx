'use client';

import { track } from '@vercel/analytics';

/** Outbound link on a paid sponsor card, counted as a sponsor_click for the sponsor's monthly report. */
export function SponsorLink({ href, sponsor, field, className, children }: {
  href: string;
  sponsor: string;
  field: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={() => track('sponsor_click', { sponsor, field })}
      className={className}
    >
      {children}
    </a>
  );
}
