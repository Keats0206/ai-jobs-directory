import { MetadataRoute } from 'next';
import { trainingJobs, micro1Jobs, mercorJobs, isIndexableJob, type Job } from '@/lib/jobs';
import { getTrainingFields, getTrainingCollections } from '@/lib/training-jobs';
import { posts, dataUpdated } from '@/lib/blog';
import { getEditions, editionPath } from '@/lib/pay-index';
import { getComparisons, FACTS_CHECKED } from '@/lib/compare';

// Real data dates, not build time: freshness is a ranking and citation signal.
function latest(list: Job[]): Date | undefined {
  const times = list.map(job => Date.parse(job.last_verified || job.first_seen || '')).filter(Number.isFinite);
  return times.length ? new Date(Math.max(...times)) : undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.artificialjobs.dev';
  return [
    { url: base, lastModified: latest(trainingJobs), changeFrequency: 'daily', priority: 1 },
    { url: `${base}/sell-company-data`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/sell-company-data/what-is-it-worth`, lastModified: new Date('2026-10-24'), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/micro1`, lastModified: latest(micro1Jobs), changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/mercor`, lastModified: latest(mercorJobs), changeFrequency: 'daily', priority: 0.9 },
    ...getComparisons().map(c => ({ url: `${base}/platforms/${c.slug}`, lastModified: new Date(FACTS_CHECKED), changeFrequency: 'weekly' as const, priority: 0.9 })),
    { url: `${base}/pay-index`, lastModified: new Date(getEditions()[0].published), changeFrequency: 'monthly', priority: 0.9 },
    ...getEditions().map(e =>({ url: `${base}${editionPath(e.edition)}`, lastModified: new Date(e.published), changeFrequency: 'monthly' as const, priority: 0.9 })),
    { url: `${base}/blog`, lastModified: new Date(dataUpdated()), changeFrequency: 'weekly', priority: 0.8 },
    ...posts.map(post => ({ url: `${base}/blog/${post.slug}`, lastModified: new Date(dataUpdated()), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...[...getTrainingFields(), ...getTrainingCollections()].map(field => ({
      url: `${base}/ai-training-jobs/${field.slug}`,
      lastModified: latest(field.jobs),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    })),
    ...trainingJobs.filter(isIndexableJob).map(job => ({
      url: `${base}/jobs/${job.slug}`,
      lastModified: latest([job]),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
