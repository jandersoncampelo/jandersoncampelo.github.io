import { indexingAllowed } from '../lib/site-settings.mjs';
import { previewEnabled } from '../lib/editorial';
import type { APIRoute } from 'astro';
export const GET:APIRoute=({site})=>new Response('User-agent: *\n'+(indexingAllowed({host:site!.hostname,requested:process.env.PORTFOLIO_INDEXING_ENABLED,fixture:previewEnabled})?'Allow: /\n':'Disallow: /\n')+'Sitemap: '+new URL('/sitemap.xml',site!).href+'\nSitemap: '+new URL('/vault/sitemap.xml',site!).href+'\n');
