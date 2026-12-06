// Build a static site and an identical single-file offline edition. No runtime packages.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const compiled = path.join(root, '.build');
const dist = path.join(root, 'dist');
fs.rmSync(compiled, { recursive: true, force: true });
fs.rmSync(dist, { recursive: true, force: true });
// Prefer the pinned local compiler; allow an installed compiler for offline development.
const localTsc = path.join(root, 'node_modules/typescript/bin/tsc');
if (fs.existsSync(localTsc)) execFileSync(process.execPath, [localTsc, '-p', root], { stdio: 'inherit' });
else execFileSync('tsc', ['-p', root], { stdio: 'inherit', shell: process.platform === 'win32' });
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e => {
    const p = path.join(dir, e.name); return e.isDirectory() ? files(p) : [p];
  });
}
// All imports are internal, static, relative CommonJS imports emitted by TypeScript.
// Bundle only modules reachable from the browser entry point. The historical
// solver remains compiled for Node regression tests, but is not shipped.
const reachable = new Set();
function visit(id) {
  if (reachable.has(id)) return;
  reachable.add(id);
  const code = fs.readFileSync(path.join(compiled,id),'utf8');
  for(const [,spec] of code.matchAll(/\brequire\(["']([^"']+)["']\)/g)) {
    if(!spec.startsWith('.')) throw Error('External import '+spec);
    let target=path.posix.normalize(path.posix.join(path.posix.dirname(id),spec));
    if(!target.endsWith('.js'))target+='.js';
    visit(target);
  }
}
visit('browser.js');
for(const id of ['index.js','engine/solve.js','engine/transitions.js','scenarios/random.js','ui/editor-conversion.js']) {
  if(reachable.has(id))throw Error('Historical reference module reached from browser: '+id);
}
const modules = [...reachable].sort().map(id => {
  return `${JSON.stringify(id)}: function(module,exports,require){\n${fs.readFileSync(path.join(compiled,id),'utf8')}\n}`;
});
const bundle = `/* Generated from src/; do not edit. */\n(()=>{'use strict';\nconst modules={${modules.join(',\n')}};\nconst cache=Object.create(null);\nfunction load(id){if(cache[id])return cache[id].exports;if(!Object.hasOwn(modules,id))throw Error('Missing internal module '+id);const m=cache[id]={exports:{}};modules[id](m,m.exports,spec=>{if(!spec.startsWith('.'))throw Error('External import '+spec);const parts=id.split('/');parts.pop();for(const part of spec.split('/')){if(part==='..')parts.pop();else if(part!=='.'&&part!=='')parts.push(part);}let target=parts.join('/');if(!target.endsWith('.js'))target+='.js';return load(target);});return m.exports;}\nload('browser.js');})();\n`;
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
fs.cpSync(path.join(root,'public'), dist, { recursive: true });
const version = require(path.join(root,'package.json')).version;
const template = fs.readFileSync(path.join(root,'src/ui/index.html'),'utf8');
if (template.split('__QPP_VERSION__').length!==2) throw Error('Expected exactly one HTML version token');
const html = template.replace('__QPP_VERSION__',()=>version);
const css = fs.readFileSync(path.join(root,'src/styles/style.css'),'utf8');
fs.writeFileSync(path.join(dist,'index.html'),html);
fs.writeFileSync(path.join(dist,'style.css'),css);
fs.writeFileSync(path.join(dist,'assets/qpp.js'),bundle);
const hash = createHash('sha256');
for(const p of files(dist)) hash.update(path.relative(dist,p).replaceAll(path.sep,'/')).update(fs.readFileSync(p));
const sw = path.join(dist,'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw,'utf8').replace('cruces-v5', 'cruces-v5-'+hash.digest('hex').slice(0,16)));
// Kept outside dist so Pages does not publish an unnecessary duplicate.
const standalone = html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<link rel="manifest" href="manifest.webmanifest">','')
  .replace('<link rel="icon" href="favicon.svg" type="image/svg+xml">',()=>'<link rel="icon" href="data:image/svg+xml;base64,'+Buffer.from(fs.readFileSync(path.join(root,'public/favicon.svg'))).toString('base64')+'" type="image/svg+xml">')
  .replace('<script src="assets/qpp.js"></script>',()=>'<script>'+bundle.replace(/<\/script/gi,'<\\/script')+'</script>');
fs.writeFileSync(path.join(compiled,'standalone.html'),standalone);
console.log(`Built ${modules.length} modules; dist/ and .build/standalone.html`);
