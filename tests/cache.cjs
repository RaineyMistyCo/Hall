// Use an older Hall checkout to emulate a returning visitor with four-hour static asset caching.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');

const types={'.png':'image/png','.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const previous='c33c8e3';
function git(...args){return execFileSync('git',args,{maxBuffer:8*1024*1024});}
const files=git('ls-files','--cached','--others','--exclude-standard','--',
  'index.html','hall.css','app.js','core','desktop','entities','inventory','properties','materials','marks','publishing/imprints.js','publishing/prints','layout','art').toString().split('\n').filter(p=>types[path.extname(p)] && fs.existsSync(p));
const old=git('ls-tree','-r','--name-only',previous).toString().split('\n')
  .filter(p=>types[path.extname(p)]);
const current=new Map(files.map(p=>[p,fs.readFileSync(p)]));
const gitChanged=new Set(git('diff','--name-only',previous).toString().split('\n'));
const original=new Map(old.map(p=>[p,!current.has(p)||gitChanged.has(p)?git('show',previous+':'+p):current.get(p)]));
let phase='old',partial=false;
const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost/').pathname.slice(1)||'index.html';
  const bytes=(phase==='old'?original:current).get(p);
  if(!bytes){res.writeHead(404);res.end();return;}
  const cache=p!=='index.html' && (!partial || p==='modules/interaction/desk.js');
  res.writeHead(200,{'Content-Type':types[path.extname(p)],'Cache-Control':cache?'public, max-age=14400, must-revalidate':'no-store'});
  res.end(bytes);
});
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/';
    for(partial of [false,true]){
      const page=await browser.newPage({viewport:{width:1024,height:650}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      phase='old';
      await page.goto(url);
      await page.waitForSelector('body.ready',{timeout:4500});
      await page.goto('about:blank');
      phase='new';
      await page.goto(url+'?visit=2');
      await page.waitForSelector('body.ready',{timeout:4500});
      await page.mouse.click(135,185);
      await page.waitForSelector('[data-entity="passport"][data-fold="open"]',{timeout:2200,state:'attached'}).catch(()=>{});
      const result=await page.evaluate(()=>({view:document.querySelector('dialog').open,fold:document.querySelector('[data-entity="passport"]')?.dataset.fold,old:!!document.querySelector('.spread')}));
      console.log(partial?'older desk.js only':'all prior scripts cached',result,errors);
      if(result.view || result.fold!=='open' || errors.length || await page.locator('#inventory-toggle').count()!==1)process.exitCode=1;
      await page.close();
    }
  } finally {server.close();await browser.close();}
})();
