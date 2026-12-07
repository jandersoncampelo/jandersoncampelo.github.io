import { z } from 'zod';
const text = z.string().trim().min(1).max(500);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => {
  const d = new Date(s + 'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0,10)===s && s<=new Date().toISOString().slice(0,10);
});
const https = z.string().url().refine(s => { const u=new URL(s); return u.protocol==='https:' && !u.username && !u.password; });
const common = {
  title:text, slug, description:text, language:z.enum(['en','pt']), publish:z.literal(true),
  publication:z.literal('published'), featured:z.boolean().default(false), draft:z.literal(false).optional(),
  topics:z.array(z.enum(['software-engineering','software-architecture','applied-ai','product-engineering','cloud-infrastructure'])).min(1),
  assets:z.array(text).default([]), cover:text.optional(), relatedArticleSlugs:z.array(slug).default([])
};
const articleObject=z.object({...common,type:z.literal('article'),format:z.enum(['case-study','deep-dive','engineering-decision','experiment','reflection']),publishedAt:date,updatedAt:date.optional(),tags:z.array(text).default([]),projectSlugs:z.array(slug).default([])}).strict();
const dates=d=>!d.updatedAt||d.updatedAt>=d.publishedAt;
export const articleSchema=articleObject.refine(dates);
const projectObject=z.object({...common,type:z.literal('project'),category:z.enum(['professional-case-study','open-source','personal-product','personal-infrastructure','experiment']),status:z.enum(['operational','in-development','experiment','completed','archived']),technologies:z.array(text).default([]),repository:https.optional(),demo:https.optional()}).strict();

export const projectSchema=projectObject;
export const generatedArticleSchema=articleObject.extend({readingMinutes:z.number().int().positive()}).refine(dates);
export const generatedProjectSchema=projectObject.extend({readingMinutes:z.number().int().positive()});
