import { track as vercelTrack } from '@vercel/analytics';

type Props = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window { dataLayer?: unknown[] }
}

/**
 * Sends a custom event to Vercel Analytics and to Google Tag Manager's dataLayer, where a
 * GA4 Event tag (event name {{Event}}, Custom Event trigger `.*`) forwards it to GA4.
 */
export function track(name: string, props: Props = {}) {
  vercelTrack(name, props);
  if (typeof window === 'undefined') return;
  (window.dataLayer = window.dataLayer || []).push({ event: name, ...props });
}
