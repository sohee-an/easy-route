import type { MetadataRoute } from 'next';
import { ROADS } from '@/lib/roads';
import { siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [{ url: base }, { url: `${base}/practice` }, { url: `${base}/road` }, ...ROADS.map((r) => ({ url: `${base}/road/${r.slug}` }))];
}
