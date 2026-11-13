import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  const now = new Date();

  const routes: Array<{ url: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
    { url: '/', changeFrequency: 'weekly', priority: 1.0 },
    { url: '/pricing-comparison', changeFrequency: 'weekly', priority: 0.9 },
    { url: '/notices', changeFrequency: 'daily', priority: 0.7 },
    { url: '/training', changeFrequency: 'weekly', priority: 0.6 },
    { url: '/contact', changeFrequency: 'monthly', priority: 0.5 },
    { url: '/inquiry', changeFrequency: 'monthly', priority: 0.5 },
    { url: '/terms', changeFrequency: 'yearly', priority: 0.3 },
    { url: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  ];

  return routes.map((r) => ({
    url: `${siteUrl}${r.url}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
