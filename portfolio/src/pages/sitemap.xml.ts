import { getEditorial,previewEnabled } from '../lib/editorial';
import type { APIRoute } from 'astro';
export const GET:APIRoute=async({site})=>{
 const {articles,projects}=await getEditorial();
 const routes=['/','/writing/','/projects/','/about/',...(previewEnabled?[]:[...articles.map(a=>'/writing/'+a.id+'/'),...projects.map(p=>'/projects/'+p.id+'/')])];
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>'<url><loc>'+new URL(r,site!).href+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}});
};
