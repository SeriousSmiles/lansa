import fs from 'node:fs';
import path from 'node:path';

const [source = 'dist/web', destination = 'dist/LANSA-event-demo.html'] = process.argv.slice(2);
const index = fs.readFileSync(path.join(source, 'index.html'), 'utf8');
const directory = path.join(source, '_expo/static/js/web');
const mainPath = index.match(/<script src="([^"]+)"[^>]*><\/script>/)?.[1];
if (!mainPath) throw new Error('Cannot find the Metro web entry script.');
const mime = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
};
const dataUri = (file, content = fs.readFileSync(file)) =>
  'data:' +
  (mime[path.extname(file)] || 'application/octet-stream') +
  ';base64,' +
  Buffer.from(content).toString('base64');
function walk(root) {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? walk(path.join(root, d.name)) : [path.join(root, d.name)]));
}
const localFile = (url) => path.join(source, url.replace(/^\//, ''));
const assets = new Map(
  walk(path.join(source, 'assets')).map((file) => [
    '/' + path.relative(source, file).split(path.sep).join('/'),
    file,
  ]),
);
function inlineAssets(js) {
  return js.replace(/"(\/assets\/[^"\n]+)"/g, (match, url) =>
    assets.has(url) ? JSON.stringify(dataUri(assets.get(url))) : match,
  );
}
let main = inlineAssets(fs.readFileSync(localFile(mainPath), 'utf8'));
for (const name of fs.readdirSync(directory)) {
  const chunk = path.join(directory, name);
  if (name === path.basename(mainPath) || !name.endsWith('.js')) continue;
  const url = '/' + path.relative(source, chunk).split(path.sep).join('/');
  main = main.replaceAll(
    JSON.stringify(url),
    JSON.stringify(dataUri(chunk, inlineAssets(fs.readFileSync(chunk, 'utf8')))),
  );
}
const tag =
  '<script>globalThis.__LANSA_REHEARSAL_ONLY__=true;</script><script src="' +
  dataUri('main.js', main) +
  '" defer></script>';
const html = index
  .replace(/<script src="[^"]+"[^>]*><\/script>/, () => tag)
  .replace('href="/favicon.ico"', 'href="' + dataUri(path.join(source, 'favicon.ico')) + '"')
  .replace('<title>LANSA</title>', '<title>LANSA · Event demo</title>');
fs.mkdirSync(path.dirname(path.resolve(destination)), { recursive: true });
fs.writeFileSync(destination, html);
console.log('Created ' + path.resolve(destination));
