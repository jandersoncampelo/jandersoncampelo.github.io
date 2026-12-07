import { getCollection } from 'astro:content';
import manifest from '../../generated/manifest.json';
export const previewEnabled = manifest.fixture;
export const label=(s:string)=>s.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
export async function getEditorial(){
  const articles=(await getCollection('articles')).sort((a,b)=>b.data.publishedAt.localeCompare(a.data.publishedAt)||a.id.localeCompare(b.id));
  const projects=(await getCollection('projects')).sort((a,b)=>Number(b.data.featured)-Number(a.data.featured)||a.id.localeCompare(b.id));
  return {articles,projects};
}
