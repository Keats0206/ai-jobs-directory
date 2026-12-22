import jobsData from '@/data/jobs.json';
import { slugify } from './job-utils';
export { slugify, jobSlug, formatSalary } from './job-utils';

export interface Job {
  title: string;
  company: string;
  apply_url: string;
  location: string;
  is_remote: boolean;
  salary_min: number;
  salary_max: number;
  tags: string[];
  description: string;
  job_type?: string;
  slug?: string;
  status?: string;
  source?: string;
  source_board?: string;
  source_job_id?: string;
  source_verified?: boolean;
  last_verified?: string;
  first_seen?: string;
  date_posted?: string | null;
  /** Contract pay for expert-network roles (micro1, Mercor); salary_min/max stay annual-only. */
  hourly_min?: number | null;
  hourly_max?: number | null;
  /** Mercor paid interviews, surveys and tasks pay a flat amount instead of an hourly rate. */
  flat_pay_min?: number | null;
  flat_pay_max?: number | null;
  pay_frequency?: 'per-task' | 'one-time' | null;
  hours_per_week?: number | null;
  work_arrangement?: string;
  referral_reward?: number | null;
  /** Apply link carries our referral code, so it needs a disclosure and rel="sponsored". */
  is_referral?: boolean;
  /** AI training (expert network) fields; Mercor domains are mapped onto micro1's field slugs. */
  field?: string;
  field_label?: string;
  skills?: string[];
  /** Countries the platform accepts applicants from. */
  applicant_countries?: string[];
  high_demand?: boolean;
  openings?: number | null;
  facts?: JobFacts;
}

/** Facts extracted from the description by scripts/enrich_jobs.py; empty or null when not stated. */
export interface JobFacts {
  seniority: 'intern' | 'junior' | 'mid' | 'senior' | 'staff' | 'principal' | 'manager' | 'unknown';
  yoe_min: number | null;
  stack: string[];
  model_providers: string[];
  visa_sponsorship: 'yes' | 'no' | 'unstated';
  remote_regions: string[];
  work_type: 'research' | 'applied' | 'infra' | 'evals' | 'data' | 'product' | 'other';
  team: string | null;
  salary_min_usd: number | null;
  salary_max_usd: number | null;
}

// Freeze slugs before filtering closed records, so filled roles can still redirect.
export const allJobs: Job[] = (jobsData as Job[]).map((job, index) => ({
  ...job,
  slug: job.slug || `${slugify(`${job.title}-${job.company}`)}-${index}`,
}));
export const PLATFORMS = {
  micro1: { name: 'micro1', site: 'https://micro1.ai', review: '/micro1' },
  mercor: { name: 'Mercor', site: 'https://mercor.com', review: '/mercor' },
} as const;
export type PlatformId = keyof typeof PLATFORMS;

const isOpen = (job: Job) => !job.status || job.status === 'active';
const isPlatform = (job: Job): job is Job & { source: PlatformId } => Boolean(job.source && job.source in PLATFORMS);

/**
 * micro1 "US Taxpayer" data-sourcing offers pay you for your own records, not for expert work.
 * They look out of place next to expert roles, so they are kept off every list.
 */
export const isDataSourcingOffer = (job: Job) => /tax ?payer|data (sourcing )?opportunity/i.test(job.title);

/** Same platform, title, pay and location: the same role re-posted, so only the newest is listed. */
const repostKey = (job: Job) =>
  [job.source, job.title.toLowerCase().replace(/\s+/g, ' ').trim(), job.hourly_min, job.hourly_max, job.flat_pay_max, job.location].join('|');
const reposts = new Set<string>();
const openRoles = allJobs
  .filter(job => isPlatform(job) && isOpen(job) && !isDataSourcingOffer(job))
  .sort((a, b) => (Date.parse(b.date_posted || '') || 0) - (Date.parse(a.date_posted || '') || 0));
const newestByRole = new Set<Job>();
{
  const seen = new Set<string>();
  for (const job of openRoles) {
    const key = repostKey(job);
    if (seen.has(key)) reposts.add(job.slug!);
    else { seen.add(key); newestByRole.add(job); }
  }
}

/** Open AI training roles from every expert network: everything the site lists. */
export const trainingJobs: Job[] = allJobs.filter(job => newestByRole.has(job));
export const micro1Jobs: Job[] = trainingJobs.filter(job => job.source === 'micro1');
export const mercorJobs: Job[] = trainingJobs.filter(job => job.source === 'mercor');

/**
 * Regional and batch variants share the opening of their description with a sibling listing.
 * They stay reachable, but only the first of each group is indexed or listed in the sitemap,
 * so Google spends its crawl on pages that say something different.
 */
const duplicateJobSlugs = new Set<string>(reposts);
{
  const seen = new Set<string>();
  for (const job of trainingJobs) {
    const key = (job.description || '').slice(0, 200).trim().toLowerCase();
    if (!key) continue;
    if (seen.has(key)) duplicateJobSlugs.add(job.slug!);
    else seen.add(key);
  }
}
export const isIndexableJob = (job: Job) => !duplicateJobSlugs.has(job.slug!);

/** The expert network a listing comes from (micro1 or Mercor). */
export function platformOf(job: Job) {
  return PLATFORMS[isPlatform(job) ? job.source : 'micro1'];
}

export function getJobBySlug(slug: string): { job: Job; index: number } | null {
  const index = allJobs.findIndex(job => job.slug === slug);
  if (index < 0) return null;
  return { job: allJobs[index], index };
}

export { salaryRange } from './job-quality';
