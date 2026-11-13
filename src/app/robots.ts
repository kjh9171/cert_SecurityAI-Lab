import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/pricing', '/pricing-comparison', '/terms', '/privacy', '/notices', '/contact', '/inquiry', '/training', '/auth/login', '/auth/register'],
        disallow: ['/api/', '/admin/', '/dashboard', '/assets', '/scan', '/reports', '/gap', '/manual', '/risk-assessment', '/settings', '/my-page', '/onboarding', '/unified-report', '/checklist', '/diagnostics'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
