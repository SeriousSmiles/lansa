/** Build the original LANSA phone pages into an offline, app-owned document.
 * Run with the repository web dependencies installed. Metro consumes the checked-in asset. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { gzipSync } from 'node:zlib';
const mobile = fileURLToPath(new URL('../', import.meta.url)),
  root = path.resolve(mobile, '..');
const adapter = path.join(mobile, 'surfaces/adapter.tsx');
const local = new Set([
  '@/integrations/supabase/client',
  '@/contexts/AuthContext',
  '@/contexts/UnifiedAuthProvider',
  '@/lib/events/eventService',
  '@/hooks/profile/useProfileImage',
  '@/components/SEOHead',
  './useEventJourney',
]);
const data = (p, m) => 'data:' + m + ';base64,' + fs.readFileSync(p).toString('base64');
const media = (f, m) => data(path.join(mobile, 'assets', f), m);
const resources = {
  'uoc-konekta-hosts.webp.asset.json': JSON.parse(fs.readFileSync(path.join(mobile,'assets/event-hosts.json'),'utf8')).uri,
  'lets-link-campus-evening.jpg.asset.json': media('event-evening.jpg', 'image/jpeg'),
  'journey-business-handshake.jpg.asset.json': media('team.jpg', 'image/jpeg'),
  'journey-seeker-cv.jpg.asset.json': media('office.jpg', 'image/jpeg'),
};
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  plugins: [
    {
      name: 'native-lansa-boundary',
      enforce: 'pre',
      resolveId(id) {
        if (local.has(id)) return adapter;
        const last = path.basename(id);
        if (resources[last]) return '\0local-media:' + last + '.js';
      },
      load(id) {
        if (id.startsWith('\0local-media:'))
          return (
            'export default ' +
            JSON.stringify({ url: resources[id.slice('\0local-media:'.length, -3)] }) +
            ';'
          );
      },
      transform(src, id) {
        if (id.endsWith('/EventCard.tsx'))
          return src.replace(
            'Your admission pass is ready and on its way to your email.',
            "{window.__LANSA_STATE__?.demo ? 'Your demo admission pass is ready.' : 'Your admission pass is ready and on its way to your email.'}",
          );
        if (id.endsWith('/EventPass.tsx'))
          return src.replace(
            "{status === 'sent' &&",
            "{status === 'demo' && <span>Rehearsal pass. Use your registered LANSA account for admission at the event.</span>}{status === 'sent' &&",
          );
        if (id.endsWith('/ConnectionCard.tsx'))
          return src
            .replace(
              'export function downloadVCard(v: VCardInput) {',
              'export function downloadVCard(v: VCardInput) { if(window.ReactNativeWebView){void window.lansaExport(buildVCard(v),v.first+" "+v.last); return;}',
            )
            .replace(
              'export async function shareVCard(v: VCardInput) {',
              'export async function shareVCard(v: VCardInput) { if(window.ReactNativeWebView){await window.lansaExport(buildVCard(v),v.first+" "+v.last); return;}',
            );
        if (id.endsWith('/contactCard.ts'))
          return src.replace(
            'if (!url || !userId) return false;',
            'if (window.__LANSA_STATE__?.demo && /^data:image\\/(jpeg|png|webp);base64,/.test(url)) return true; if (!url || !userId) return false;',
          );
        if (id.endsWith('/pages/Login.tsx')) return src.replace(/ imageSrc="https:[^"]+"/, '');
        if (id.endsWith('/AuthLayout.tsx'))
          return src.replace(
            /https:\/\/cdn\.builder\.io\/[^"]+/,
            media('lansa-logo.png', 'image/png'),
          );
        if (id.endsWith('/LoginForm.tsx'))
          return src.replace(
            /https:\/\/cdn\.builder\.io\/[^"]+/,
            data(path.join(mobile, 'surfaces/google-mark.svg'), 'image/svg+xml'),
          );
      },
    },
    react(),
  ],
  resolve: {
    alias: [
      ...[...local]
        .filter((k) => k.startsWith('@'))
        .map((find) => ({ find, replacement: adapter })),
      { find: '@', replacement: path.join(root, 'src') },
    ],
    dedupe: ['react', 'react-dom'],
  },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    assetsInlineLimit: 20_000_000,
    write: false,
    lib: {
      entry: path.join(mobile, 'surfaces/entry.tsx'),
      formats: ['iife'],
      name: 'LansaScreens',
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const files = result[0].output;
let css = files
  .filter((x) => x.type === 'asset' && x.fileName.endsWith('.css'))
  .map((x) => String(x.source))
  .join('');
css = css.replace(/@import[^;]+;/g, '');
const faces = [
  ['Urbanist', 700, 'urbanist-700'],
  ['Urbanist', 800, 'urbanist-800'],
  ['Public Sans', 400, 'public-sans-400'],
  ['Public Sans', 600, 'public-sans-600'],
]
  .map(
    ([name, w, f]) =>
      '@font-face{font-family:"' +
      name +
      '";font-weight:' +
      w +
      ';src:url(' +
      media(f + '.ttf', 'font/ttf') +
      ') format("truetype")}',
  )
  .join('');
const code = files.find((x) => x.type === 'chunk').code.replace(/<\/script/gi, '<\\/script');
const loading =
  '<div style="min-height:100vh;display:grid;place-items:center"><div class="lx-loader" role="status" aria-label="Loading">' +
  ['coral', 'blue', 'mango', 'lagoon']
    .map(
      (tone, i) =>
        '<span class="lx-loader-lane"><i class="lx-confetti lx-loader-piece" data-shape="' +
        (i % 2 ? 'dot' : 'sq') +
        '" data-tone="' +
        tone +
        '" style="animation-delay:' +
        i * 0.14 +
        's"></i><i class="lx-loader-shadow" style="animation-delay:' +
        i * 0.14 +
        's"></i></span>',
    )
    .join('') +
  '</div></div>';
const html =
  '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob: https:; font-src data:; connect-src data: blob:; form-action \'none\'; base-uri \'none\'"><style>' +
  faces +
  css +
  '</style></head><body><div id="root">' +
  loading +
  '</div><!--LANSA_CONTEXT--><script>' +
  code +
  '</script></body></html>';
fs.mkdirSync(path.join(mobile, 'src/reference'), { recursive: true });
fs.writeFileSync(
  path.join(mobile, 'src/reference/document.json'),
  JSON.stringify(gzipSync(html, { mtime: 0, level: 9 }).toString('base64')),
);
console.log('Embedded the LANSA sign-in, invitation, pass and card pages.');
