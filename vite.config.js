import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const walk = dir => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

// Политика безопасности страницы: из внешних адресов разрешён только ваш Supabase.
const csp = supabase => ({
  name: 'fit-csp', apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta', injectTo: 'head-prepend',
    attrs: { 'http-equiv': 'Content-Security-Policy', content: `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'${supabase ? ' ' + new URL(supabase).origin : ''}` },
  }],
});

// После сборки записывает в sw.js список файлов для работы без интернета.
const offline = () => {
  let out;
  return {
    name: 'fit-offline', apply: 'build', enforce: 'post',
    configResolved(c) { out = resolve(c.root, c.build.outDir); },
    closeBundle() {
      const files = walk(out).filter(f => !f.endsWith('sw.js')).sort(), hash = createHash('sha256');
      const list = files.map(f => { const n = relative(out, f).replace(/\\/g, '/'); hash.update(n).update(readFileSync(f)); return n === 'index.html' ? './' : n; });
      const sw = join(out, 'sw.js'), src = readFileSync(sw, 'utf8');
      hash.update(src);
      writeFileSync(sw, src.replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('/*__FILES__*/', list.map(n => JSON.stringify(n)).join(', ')));
    },
  };
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    plugins: [react(), tailwindcss(), csp(env.VITE_SUPABASE_URL), offline()],
    build: { target: 'es2022', cssTarget: ['chrome123', 'safari17.5'] },
  };
});
