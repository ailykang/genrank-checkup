import type { MetadataRoute } from 'next';
import { loadAnswersDataset } from '@/lib/answers-data';
import { AGE_GROUPS } from '@/lib/checkup-rules';
import { REGIONS } from '@/lib/institutions-data';
import { absoluteUrl } from '@/lib/site-config';

export default function sitemap(): MetadataRoute.Sitemap {
  const answersData = loadAnswersDataset();
  const lastModified = new Date('2026-12-23T00:00:00Z');

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified, changeFrequency: 'weekly', priority: 1.0 },
    { url: absoluteUrl('/questions'), lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/ages'), lastModified, changeFrequency: 'monthly', priority: 0.8 },
    { url: absoluteUrl('/regions'), lastModified, changeFrequency: 'monthly', priority: 0.8 },
    { url: absoluteUrl('/sources'), lastModified, changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/methodology'), lastModified, changeFrequency: 'monthly', priority: 0.7 },
  ];

  const questionRoutes: MetadataRoute.Sitemap = answersData.questions.map((q) => ({
    url: absoluteUrl(`/questions/${q.slug}`),
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const ageRoutes: MetadataRoute.Sitemap = AGE_GROUPS.map((g) => ({
    url: absoluteUrl(`/ages/${g.slug}`),
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  const regionRoutes: MetadataRoute.Sitemap = REGIONS.map((r) => ({
    url: absoluteUrl(`/regions/${r.slug}`),
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...questionRoutes, ...ageRoutes, ...regionRoutes];
}
