import { paraglideVitePlugin } from '@inlang/paraglide-js';
import babel from '@rolldown/plugin-babel';
import { sentryTanstackStart } from '@sentry/tanstackstart-react/vite';
import tailwindcss from '@tailwindcss/vite';
import { devtools } from '@tanstack/devtools-vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

import powersyncVite from './powersync-vite-plugin.ts';

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    paraglideVitePlugin({
      project: './project.inlang',
      outdir: './src/paraglide',
      strategy: ['url', 'baseLocale']
    }),
    nitro({ rollupConfig: { external: [/^@sentry\//] } }),
    powersyncVite(),
    tailwindcss(),
    tanstackStart(),
    sentryTanstackStart({
      org: 'smart-clinic-1c',
      project: 'prisma-tanstack',
      authToken: process.env.SENTRY_AUTH_TOKEN
    }),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] })
  ]
});

export default config;
