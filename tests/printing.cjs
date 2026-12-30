// A self-contained press. No author source, visitor storage or generated asset
// in Hall itself is written, and the CLI tests need no browser installation.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const source=path.resolve(__dirname,'..');
const sandbox=fs.mkdtempSync(path.join(os.tmpdir(),'hall-press-'));
const tmp=path.join(sandbox,'Hall');
const put=(f,data)=>{
  const file=path.join(tmp,f);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data));
};
const get=f=>fs.readFileSync(path.join(tmp,f),'utf8');
const cli=(...args)=>execFileSync(process.execPath,['publishing/build.cjs',...args],{
  cwd:tmp,encoding:'utf8',windowsHide:true,stdio:'pipe'
});
const letter='entities/notes/pages/';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAADCAYAAABWKLW/AAAADElEQVR4nGNgIAoAAAAnAAHKRxGqAAAAAElFTkSuQmCC';
function fixture(){
  put('core/page.js',fs.readFileSync(path.join(source,'core/page.js'),'utf8'));
  for(const file of ['build.cjs','cli/loopback.cjs','cli/notes.cjs','typeset.js','printer.js','shared/identity.json'])
    put('publishing/'+file,fs.readFileSync(path.join(source,'publishing',file),'utf8'));
  put('publishing/shared/style.css','.plate{color:black}');
  put('publishing/layouts/letter.cjs',fs.readFileSync(path.join(source,'entities/postcards/pages/layouts/letter.cjs'),'utf8'));
  put('publishing/layouts/itinerary.cjs',fs.readFileSync(path.join(source,'entities/guide/pages/layouts/itinerary.cjs'),'utf8'));
  put('publishing/layouts/letter.css','p{margin:0}');
  put('publishing/layouts/itinerary.css','section{padding:1em}');
  put(letter+'index.json',[
    {id:'notes.first',title:'湖边来信',source:'first.md',layout:'letter',site:'Example',style:'first.css',width:1,height:1},
    {id:'notes.inside',source:'inside.json',layout:'itinerary',responsive:true,width:300,height:400}
  ]);
  put(letter+'first.md','# 入夜\n\n灯火从湖的对岸亮起来。');
  put(letter+'inside.json',{title:'访客',intro:'<b>初次来访</b>',destinations:[]});
  put(letter+'first.css','p{color:red}');
  put('index.html','<title>Hall</title><h1 class="sr">Hall</h1><a data-id="contact" href="mailto:contact@example.org">contact</a>');
  put('press/index.html','<html><head></head><body></body></html>');
  put('check-modules.cjs','require("node:assert")(process.argv.includes("--refresh-assets"))');
}
function proofs(book){
  return Object.fromEntries(book.pages.map(p=>{
    const {html,css,description,width,height}=p;
    return [p.id,{width,height,links:[],description,...(p.responsive?{html,css}:{png})}];
  }));
}
async function withServer(mode,fn){
  const processHandle=spawn(process.execPath,['publishing/build.cjs',mode],{cwd:tmp,windowsHide:true});
  const done=once(processHandle,'exit');
  let error='';
  processHandle.stderr.on('data',text=>error+=text);
  try{
    const first=await Promise.race([once(processHandle.stdout,'data'),done.then(()=>{throw Error(error);})]);
    const url=new URL(String(first[0]).trim().split(' ').at(-1));
    assert.equal(url.hostname,'127.0.0.1');
    assert.equal((await fetch(url.origin+'/publishing/build.cjs')).status,404);
    const post=(name,payload,origin=url.origin,token=url.hash.substring(1))=>fetch(url.origin+'/__press/'+name,{
      method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Press-Key':token},
      body:JSON.stringify(payload),signal:AbortSignal.timeout(5000)
    });
    await fn(url,post);
  }finally{
    if(processHandle.exitCode==null)processHandle.kill();
    await done;
  }
}
function decode(text){
  return JSON.parse(text.slice(text.indexOf(' = ')+3).trim().slice(0,-1));
}
async function annotations(url,book){
  const api=url.origin+'/__press/notes';
  const read=()=>fetch(api).then(r=>r.json());
  const save=(sheet,headers={Origin:url.origin,'Content-Type':'application/json'})=>
    fetch(api,{method:'PUT',body:JSON.stringify(sheet),headers});
  const pathToSheet=path.join(sandbox,'.hall-proof','notes.json');
  const empty=await read();
  assert.deepEqual(empty,{version:'0',notes:[]});
  assert.match(cli('--notes'),/共 0 条/);
  assert.equal(fs.existsSync(pathToSheet),false);
  assert.equal((await fetch(api,{method:'OPTIONS'})).status,405);
  assert.equal((await fetch(api,{headers:{Origin:'https://example.org'}})).status,403);
  assert.equal((await save(empty,{'Content-Type':'application/json'})).status,403);
  assert.equal((await save(empty,{Origin:'https://example.org','Content-Type':'application/json'})).status,403);
  assert.equal((await save(empty,{Origin:url.origin,'Content-Type':'text/plain'})).status,415);
  assert.equal((await save('X'.repeat(2*1024*1024))).status,413);
  const marker={n:1,id:'notes.first',kind:'circle',points:[[0,0],[0.3,0.4]],text:'标点压线',revision:book.revision,resolved:false};
  const initial={...empty,notes:[marker]};
  for(const edit of [{n:0},{id:'fiction'},{text:'字'.repeat(501)},{resolved:0},{revision:'bad'},
    {kind:'erase'},{points:[[1.1,0]]},{points:[['1',1]]},{points:[]},{points:[[1]]},{content:'extra field'}]){
    assert.equal((await save({...empty,notes:[{...marker,...edit}]})).status,400);
  }
  assert.equal((await save({...initial,notes:[marker,marker]})).status,400);
  assert.equal((await save({...initial,book})).status,400);
  assert.equal(fs.existsSync(pathToSheet),false);
  const replies=await Promise.all([save(initial),save(initial)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  const accepted=replies.find(r=>r.ok);
  assert.equal(accepted.headers.has('Access-Control-Allow-Origin'),false);
  const sheet=await accepted.json();
  assert.match(sheet.version,/^[\da-f]{32}$/);
  assert.deepEqual(await read(),sheet);
  assert.deepEqual(JSON.parse(fs.readFileSync(pathToSheet,'utf8')),sheet);
  const {error,...latest}=await replies.find(r=>r.status===409).json();
  assert.ok(error);
  assert.deepEqual(latest,sheet);
  assert.equal((await fetch(url.origin+'/.hall-proof/notes.json')).status,404);
  const baseline=api+'?baseline='+marker.revision;
  assert.deepEqual(await fetch(baseline).then(r=>r.json()),book.pages);
  assert.equal((await fetch(baseline,{headers:{Origin:'https://example.org'}})).status,403);
  assert.equal(await fetch(api+'?baseline=0000000000000000').then(r=>r.json()),null);
  for(const ids of [['notes.first'],['missing'],[],['notes.inside','notes.inside']]){
    assert.equal((await save({...sheet,approved:{revision:book.revision,ids}})).status,400);
  }
  const valid={revision:book.revision,ids:['notes.inside']};
  const partial=await (await save({...sheet,approved:valid})).json();
  assert.deepEqual(partial.approved,valid);
  assert.match(cli('--notes'),/已定稿 1\/2/);
  assert.match(cli('--notes'),/#1 · 待处理 · 湖边来信.*\n.*左上.*\n.*标点压线/);
  return partial;
}
async function run(){
  fixture();
  assert.throws(()=>cli('--preview','--port','80'),/1024/);
  assert.throws(()=>cli('--preview','--bundle-only'),/one mode/);
  assert.throws(()=>cli('--notes','--bundle-only'),/one mode/);
  const home=get('index.html');
  const has=f=>fs.existsSync(path.join(tmp,f));
  let current;
  await withServer('--preview',async(url,post)=>{
    assert.equal(url.hash,'');
    assert.equal(url.pathname,'/press/');
    assert.match(await (await fetch(url)).text(),/<html data-press-preview>/);
    assert.match(await (await fetch(url.origin)).text(),/data-id="contact"/);
    for(const route of ['print','print.js','save'])assert.equal((await fetch(url.origin+'/__press/'+route)).status,404);
    for(const route of ['save','catalog','print','notes'])assert.equal((await post(route,{})).status,405);
    for(const method of ['POST','PUT','DELETE','PATCH'])assert.equal((await fetch(url,{method})).status,405);
    assert.equal(has('publishing/catalog.js'),false);
    const script=()=>fetch(url.origin+'/publishing/catalog.js?v=old').then(r=>r.text()).then(decode);
    const revision=rev=>fetch(url.origin+'/__press/catalog?revision='+rev);
    const book=await script();
    const sheet=await annotations(url,book);
    // A local layout with the same name overrides the shared one for just
    // this object. Editing its code must also invalidate the live catalogue.
    const local=letter+'layouts/letter.cjs';
    const localSheet=letter+'layouts/letter.css';
    put(local,"module.exports=()=>({html:'<p>地方版</p>'});");
    put(localSheet,'p{margin:9px}');
    const special=await script();
    assert.equal(special.pages[0].html,'<p>地方版</p>');
    assert.match(special.pages[0].css,/margin:9px/);
    assert.deepEqual(special.pages[1],book.pages[1]);
    put(local,"module.exports=()=>({html:'<p>改版</p>'});");
    assert.equal((await script()).pages[0].html,'<p>改版</p>');
    fs.unlinkSync(path.join(tmp,local));fs.unlinkSync(path.join(tmp,localSheet));
    assert.deepEqual(await script(),book);
    assert.deepEqual(book.pages.map(p=>p.id),['notes.first','notes.inside']);
    assert.match(proofs(book)['notes.inside'].html,/&lt;b&gt;/);
    assert.equal(await (await revision(book.revision)).json(),null);
    put(letter+'first.md','# 诗\n\n露水  \n铁轨\n\n*十二月的夜*\n\n[铁路](play)');
    const poem=(await script()).pages[0];
    assert.match(poem.html,/露水<br\/>铁轨/);
    assert.match(poem.html,/data-role="signature"/);
    assert.match(poem.html,/data-to="play"/);
    put(letter+'first.md','[test](javascript:alert)');
    assert.match((await (await revision(book.revision)).json()).error,/HTTPS/);
    put(letter+'first.md','# 入夜');
    put(letter+'first.css','@import "external.css"');
    assert.equal((await revision(book.revision)).status,400);
    put(letter+'first.css','p{background-image:linear-gradient(red,blue)}');
    assert.match((await (await revision(book.revision)).json()).error,/文字印版不能包含底图/);
    assert.throws(()=>cli('--bundle-only'),/文字印版不能包含底图/);
    put(letter+'first.css','p{color:black}');
    put(letter+'first.md','# 晨光\n\n**第一封信**');
    put('publishing/shared/identity.json',{...book.shared,email:'letters@example.org',company:'Ink & Paper',name:'<Editor>'});
    current=await (await revision(book.revision)).json();
    assert.ok(current.pages[0].css.endsWith('p{color:black}'));
    assert.equal(current.originals['notes.first'],get(letter+'first.md'));
    assert.match(cli('--notes'),/上次定稿已失效/);
    assert.deepEqual(await fetch(url.origin+'/__press/notes?baseline='+book.revision).then(r=>r.json()),book.pages);
    assert.match(current.pages[0].html,/晨光/);
    assert(!('content' in current.pages[0]));
    assert.deepEqual(await script(),current);
    assert.equal(await (await revision(current.revision)).json(),null);
    assert.equal((await post('save',{book,prints:proofs(book)})).status,405);
    const old={...sheet.notes[0],resolved:true};
    const pin={...old,n:2,kind:'pin',points:[[1,1]],resolved:false,revision:current.revision,text:''};
    const update=body=>fetch(url.origin+'/__press/notes',{method:'PUT',headers:{
      Origin:url.origin,'Content-Type':'application/json'
    },body:JSON.stringify(body)});
    assert.equal((await update({...sheet,notes:[old,pin]})).status,400);
    const revised=await update({version:sheet.version,notes:[old,pin]});
    assert.equal(revised.status,200);
    const latest=await revised.json();
    assert.notEqual(latest.version,sheet.version);
    const report=cli('--notes');
    assert.match(report,/#1 · 已处理/);
    assert.match(report,/（旧稿）/);
    assert.match(report,/#2 · 待处理/);
    assert.match(report,/右下/);
    assert.ok(report.includes(current.revision));
    const signed=await update({...latest,notes:[old,{...pin,resolved:true}],
      approved:{revision:current.revision,ids:current.pages.map(p=>p.id)}});
    assert.equal(signed.status,200);
    assert.match(cli('--notes'),/已定稿 2\/2/);
    assert.equal(get(letter+'first.md'),'# 晨光\n\n**第一封信**');
    assert.equal(get('index.html'),home);
    for(const f of ['publishing/catalog.js','publishing/imprints.js','publishing/prints',current.shared.vcard])
      assert.equal(has(f),false);
  });
  cli('--bundle-only');
  assert.deepEqual(decode(get('publishing/catalog.js')),current);
  assert.equal(has('publishing/imprints.js'),false);
  await withServer('--browser',async(url,post)=>{
    assert.match(url.hash,/^#[\da-f]{48}$/);
    assert.equal(url.pathname,'/__press/print');
    const html=await (await fetch(url)).text();
    assert.match(html,/\/__press\/print\.js/);
    assert.match(html,/publishing\/printer\.js/);
    assert.doesNotMatch(html,/\/press\//);
    assert.equal((await fetch(url.origin+'/press/')).status,404);
    assert.equal((await fetch(url.origin+'/__press/catalog')).status,404);
    assert.equal((await fetch(url.origin+'/__press/notes')).status,404);
    assert.equal((await post('print',{},'https://example.org')).status,403);
    assert.equal((await post('print',{},undefined,'wrong')).status,403);
    assert.equal((await post('print',{prints:proofs(current)})).status,200);
  });
  assert.match(get('index.html'),/mailto:letters@example.org/);
  assert.match(get('index.html'),/Ink &amp; Paper · Hall — &lt;Editor&gt;/);
  assert.match(get('publishing/imprints.js'),/Hall.publisher = "Ink & Paper"/);
  assert.match(get(current.shared.vcard),/letters@example.org/);
  assert.match(cli('--check'),/2 pages/);
  put(letter+'first.css','p{color:red}');
  assert.throws(()=>cli('--check'),/stale/);
  put(letter+'first.css','p{color:black}');
  const file=fs.readdirSync(path.join(tmp,'publishing/prints'))[0];
  put('publishing/prints/'+file,'damaged');
  assert.throws(()=>cli('--check'),/changed PNG/);
  assert.doesNotMatch(get('publishing/imprints.js')+get('publishing/catalog.js'),/标点压线/);
  console.log('Hall Press OK: isolated proof notes, read-only manuscripts, live preview, printing, contacts and stale output.');
}
run().finally(()=>{
  if(path.dirname(sandbox)===path.resolve(os.tmpdir()) && path.basename(sandbox).startsWith('hall-press-'))
    fs.rmSync(sandbox,{force:true,recursive:true,maxRetries:3});
});
