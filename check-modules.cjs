// Run from Hall/. Node 22+, no package dependencies.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const args = process.argv.slice(2);
const init = args[0] === '--init';
const allow = new Set(args.filter(x => x.startsWith('--allow=')).map(x => x.slice(8)));
const read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n');
const hash = s => createHash('sha256').update(s).digest('hex');
const manifest = 'modules.json';
// HTML revalidates on each visit. The CDN permits JS and CSS to stay in a
// browser's cache for hours. Update URLs only when the actual file changes.
for(const page of ['index.html','previews/objects.html']){
  const html = read(page);
  const versioned = html.replace(/(src|href)="([\w./-]+\.(?:css|js))(?:\?v=[a-f0-9]+)?"/g,
    (_, attr, file) => attr+'="'+file+'?v='+hash(read(file)).slice(0,12)+'"');
  if (html !== versioned) {
    if (args.includes('--refresh-assets')) fs.writeFileSync(page, versioned);
    else {
      console.error('Stale asset URLs. Run node check-modules.cjs --refresh-assets and review '+page);
      process.exitCode = 1;
    }
  }
}
const files = fs.globSync(['core/**/*','desktop/**/*','entities/**/*','properties/**/*','marks/**/*','materials/**/*','inventory/**/*',
  'layout/**/*','art/**/*','*.css','app.js','index.html','*.vcf','previews/**/*','tests/**/*'])
  .filter(f => fs.statSync(f).isFile()).map(f => f.replaceAll('\\','/')).sort();
const snapshot = {};
for (const f of files) {
  const group = f.startsWith('entities/') ? f.split('/').slice(0,2).join('/') :
    /^(core|desktop|inventory|properties|marks|materials)\//.test(f) ? f.replace(/\.(js|css)$/, '') :
    f.startsWith('art/') ? f.replace(/\.(webp|svg)$/, '') : f.split('/')[0];
  const data = /\.(css|js|cjs|html|json|svg|vcf)$/.test(f) ? read(f) : fs.readFileSync(f);
  (snapshot[group] ??= {})[f] = hash(data);
}
if (init) {
  const modules = {};
  for (const [name, files] of Object.entries(snapshot)) {
    const status = /^(art\/|entities\/|desktop\/renderer|core\/art|layout$)/.test(name) ? 'locked' :
      /^(core\/|desktop\/|inventory\/|properties\/|marks\/|materials\/|index.html|Tingxu-Chen.vcf|tests)/.test(name) ? 'preserve' : 'editable';
    modules[name] = { status, version: '1.0.0', files };
  }
  fs.writeFileSync(manifest, JSON.stringify(modules, null, 2)+'\n', {flag:'wx'});
}
const modules = JSON.parse(read(manifest));
const changed = [];
for (const name of new Set([...Object.keys(snapshot), ...Object.keys(modules)])) {
  const baseline = modules[name]?.files || {};
  const now = snapshot[name] || {};
  for (const file of new Set([...Object.keys(now), ...Object.keys(baseline)])) {
    if (now[file] === baseline[file]) continue;
    console.log(name, modules[name]?.status || 'new', file);
    changed.push(name);
    if (!allow.has(name) || (modules[name]?.status === 'locked' && !args.includes('--unlock='+name))) process.exitCode = 1;
  }
}
if (!changed.length) console.log('Hall matches the module baseline.');
if (args.includes('--record')) {
  const version = args.find(x => x.startsWith('--version='))?.slice(10);
  if (process.exitCode || !version || !changed.length) throw Error('Specify approved changes and a new version.');
  for (const name of new Set(changed)) {
    if (!modules[name] || !snapshot[name] || modules[name].version === version)
      throw Error('Review module additions/removals or choose a new version: '+name);
    modules[name] = { status: modules[name].status, version, files: snapshot[name] };
  }
  fs.writeFileSync(manifest, JSON.stringify(modules, null, 2)+'\n');
}
