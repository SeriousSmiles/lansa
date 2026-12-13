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
const surfaceMedia = (f, type) => data(path.join(mobile, 'surfaces/media', f), type);
const employerArtFile = 'journey-business-handshake.jpg.asset.json';
const employerArt = JSON.parse(
  fs.readFileSync(path.join(root, 'src/assets/journey', employerArtFile), 'utf8'),
);
const resources = {
  'uoc-konekta-hosts.webp.asset.json': JSON.parse(
    fs.readFileSync(path.join(mobile, 'assets/event-hosts.json'), 'utf8'),
  ).uri,
  'lets-link-campus-evening.jpg.asset.json': media('event-evening.jpg', 'image/jpeg'),
  [employerArtFile]: new URL(employerArt.url, 'https://lansa.online').href,
  'journey-seeker-cv.jpg.asset.json': surfaceMedia('journey-seeker-cv.jpg', 'image/jpeg'),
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
        if (id === '\0local-media:' + employerArtFile + '.js') {
          const live = JSON.stringify(resources[employerArtFile]);
          const rehearsal = JSON.stringify(media('team.jpg', 'image/jpeg'));
          return 'export default {url:window.__LANSA_STATE__.demo?' + rehearsal + ':' + live + '};';
        }
        if (id.startsWith('\0local-media:'))
          return (
            'export default ' +
            JSON.stringify({ url: resources[id.slice('\0local-media:'.length, -3)] }) +
            ';'
          );
      },
      transform(src, id) {
        const original = src;
        const blocking = '<Loader2 className="h-6 w-6 animate-spin" />';
        if (
          /\/(?:EventCampaign|EventCard|EventPass|EventScan|SaveContact|Connections)\.tsx$/.test(
            id,
          ) &&
          src.includes(blocking)
        ) {
          src =
            "import { LoadingSpinner as MobileBrandLoader } from '@/components/loading/LoadingSpinner';\n" +
            src.replaceAll(blocking, '<MobileBrandLoader />');
        }
        if (id.endsWith('/QrScanner.tsx')) {
          return src
            .replace(
              'setErr(null); setOn(!on);',
              'setErr(null); void window.lansaScan().then(text => { if (text) emit(text); }).catch(error => setErr(error.message));',
            )
            .replace(
              '{err && <p',
              '{window.__LANSA_STATE__.demo && <button type="button" className="ev-link" onClick={() => window.lansaSample().then(emit)}>Try a sample contact card</button>}{err && <p',
            );
        }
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
            surfaceMedia('wordmark.svg', 'image/svg+xml'),
          );
        if (id.endsWith('/LoginForm.tsx'))
          return src.replace(
            /https:\/\/cdn\.builder\.io\/[^"]+/,
            surfaceMedia('google.svg', 'image/svg+xml'),
          );
        return src === original ? null : src;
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
const faces = fs
  .readFileSync(path.join(mobile, 'surfaces/media/fonts.css'), 'utf8')
  .replace(/url\(([^)]+\.woff2)\)/g, (_, file) => 'url(' + surfaceMedia(file, 'font/woff2') + ')');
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
console.log(
  'Embedded the LANSA sign-in, event directory, connections, invitation, pass, scanner and card pages.',
);
