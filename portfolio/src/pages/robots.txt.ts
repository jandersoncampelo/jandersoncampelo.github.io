import type { APIRoute } from 'astro';
export const GET:APIRoute=({site})=>new Response('User-agent: *\nDisallow: /\nSitemap: '+new URL('/sitemap.xml',site!).href+'\nSitemap: '+new URL('/vault/sitemap.xml',site!).href+'\n');
