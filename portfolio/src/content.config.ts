import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { generatedArticleSchema, generatedProjectSchema } from './lib/editorial-schema.mjs';
export const collections = {
  articles: defineCollection({ loader: glob({pattern:'*.md',base:'./generated/articles',generateId:({data})=>String(data.slug)}),schema:generatedArticleSchema }),
  projects: defineCollection({ loader: glob({pattern:'*.md',base:'./generated/projects',generateId:({data})=>String(data.slug)}),schema:generatedProjectSchema }),
};
