import rss from '@astrojs/rss';
import { getEditorial, previewEnabled } from '../lib/editorial';
import type { APIRoute } from 'astro';
export const GET:APIRoute=async({site})=>{
  const {articles}=await getEditorial();
  return rss({title:'Janderson Campelo — Writing',description:'Technical writing and engineering decisions.',site:site!,items:previewEnabled?[]:articles.map(a=>({title:a.data.title,description:a.data.description,pubDate:new Date(a.data.publishedAt+'T00:00:00Z'),link:'/writing/'+a.id+'/'}))});
};
