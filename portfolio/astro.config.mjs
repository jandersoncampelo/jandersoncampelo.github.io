import { defineConfig } from 'astro/config';
import { siteHost } from './src/lib/site-settings.mjs';
export default defineConfig({
  site: 'https://'+siteHost(process.env.PORTFOLIO_SITE_HOST || undefined),
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
