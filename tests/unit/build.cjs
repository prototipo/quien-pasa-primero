const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dist = path.resolve(__dirname, '../../dist');
const files = ['index.html','style.css','assets/qpp.js','manifest.webmanifest','icon.svg','favicon.svg','sw.js'];
for (const file of files) assert.ok(fs.statSync(path.join(dist,file)).size > 0,file);
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
assert.match(html,/src="assets\/qpp\.js"/);
assert.doesNotMatch(html,/src="(?:engine|app)\.js"/);
assert.ok(html.includes(`Versión ${require('../../package.json').version}`));
assert.ok(fs.readFileSync(path.resolve(dist,'../.build/standalone.html'),'utf8').includes(`Versión ${require('../../package.json').version}`));
assert.ok(!html.includes('__QPP_VERSION__'));
assert.match(html,/no está avalada, homologada ni certificada/);
const events={};let cacheName,precache,claimed=false,skipped=false,deleted=[];
const hit={test:'cache hit'},network={test:'network'};
const self={addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{skipped=true;},clients:{claim:async()=>{claimed=true;}}};
const caches={open:async name=>{cacheName=name;return {addAll:async list=>{precache=Array.from(list);},match:async req=>req.url.endsWith('index.html')?hit:undefined};},keys:async()=>['cruces-v4',cacheName,'unrelated'],delete:async key=>deleted.push(key)};
vm.runInNewContext(fs.readFileSync(path.join(dist,'sw.js'),'utf8'),{self,caches,URL,location:{origin:'https://example.test'},fetch:async()=>network});
async function main(){
 let task;events.install({waitUntil:p=>task=p});await task;assert.match(cacheName,/^cruces-v5-[0-9a-f]{16}$/);assert.ok(skipped);
 for(const name of precache)assert.ok(fs.existsSync(path.join(dist,name)),name);
 events.activate({waitUntil:p=>task=p});await task;assert.ok(claimed);assert.deepEqual(deleted,['cruces-v4']);
 for(const [name,value] of [['index.html',hit],['other',network]]){events.fetch({request:{method:'GET',url:'https://example.test/'+name},respondWith:p=>task=p});assert.equal(await task,value);}
 task=null;events.fetch({request:{method:'GET',url:'https://other.test/index.html'},respondWith:p=>task=p});assert.equal(task,null);
 console.log('Compiled assets and service-worker lifecycle (mocked Cache API): OK');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
