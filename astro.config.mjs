import { defineConfig } from 'astro/config';
import markdoc from '@astrojs/markdoc';

export default defineConfig({
  site: 'https://stratigraphe.dev',
  integrations: [markdoc()],
  vite: {
    server: {
      allowedHosts: ['.ngrok-free.app'],
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark-dimmed',
    },
  },
});
