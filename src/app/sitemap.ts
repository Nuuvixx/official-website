import { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/site-origin';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteOrigin}/`,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${siteOrigin}/studio`,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${siteOrigin}/studio/launch-rescue`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteOrigin}/studio/commerce`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteOrigin}/studio/secure`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteOrigin}/studio/creative`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteOrigin}/studio/trade`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteOrigin}/studio/bids`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteOrigin}/studio/work`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${siteOrigin}/studio/contact`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${siteOrigin}/labs`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteOrigin}/projects`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${siteOrigin}/manifesto`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteOrigin}/about`,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: `${siteOrigin}/open-source`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteOrigin}/contact`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteOrigin}/roadmap`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteOrigin}/community`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteOrigin}/blog`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteOrigin}/research`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteOrigin}/contributors`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteOrigin}/careers`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];
}
