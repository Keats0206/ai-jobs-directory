import sponsors from '@/data/sponsors.json';

/** A paid platform placement. Add an entry to data/sponsors.json after a sponsor pays; it drops off after `until`. */
export type Sponsor = {
  name: string;
  /** One line, written or approved by the sponsor. */
  tagline: string;
  /** Where the card sends people. */
  url: string;
  /** Last day shown, YYYY-MM-DD. Push it out a month on each renewal. */
  until: string;
};

export const SPONSOR_SLOTS = 3;
export const SPONSOR_PRICE_USD = 99;

export function activeSponsors(today = new Date().toISOString().slice(0, 10)): Sponsor[] {
  return (sponsors as Sponsor[]).filter((s) => s.until >= today).slice(0, SPONSOR_SLOTS);
}
