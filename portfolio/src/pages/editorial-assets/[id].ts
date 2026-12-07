import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import manifest from '../../../generated/manifest.json';
import type { APIRoute } from 'astro';
export function getStaticPaths(){return manifest.assets.map(id=>({params:{id}}));}
export const GET:APIRoute=async({params})=>{
  const id=params.id!;
  if(!/^[a-f0-9]{64}\.(png|jpg|jpeg|webp|pdf)$/.test(id)||!manifest.assets.includes(id))return new Response(null,{status:404});
  const bytes=await readFile(resolve('generated/assets',id));
  return new Response(new Uint8Array(bytes));
};
