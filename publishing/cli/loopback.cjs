// Only used by local author tools. No API routes or credentials on the static site.
'use strict';
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {randomBytes}=require('node:crypto');
const mime={
  html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  webp:'image/webp',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf',
  vcf:'text/vcard; charset=utf-8'
};
const maxBytes=24*1024*1024;

// Only the dedicated, one-shot print server exposes this minimal document.
const printing='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>雾岛出版社</title>'+
  '<body>正在印刷…'+['catalog','printer'].map(id=>'<script src="/publishing/'+id+'.js"></script>').join('')+
  '<script src="/__press/print.js"></script></body></html>';
async function client(){
  const token=location.hash.substring(1);
  if(!/^[a-f0-9]{48}$/.test(token))return;
  let payload;
  try{payload={prints:await window.PressPrint()};}
  catch(error){payload={error:error.message};}
  try{
    const response=await fetch('/__press/print',{
      method:'POST',headers:{'Content-Type':'application/json','X-Press-Key':token},
      body:JSON.stringify(payload)
    });
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Local press unavailable.');
    document.body.textContent='印刷完成。可以关闭这个窗口。';
  }catch(error){document.body.textContent=error.message;}
}
function serve({catalog,bundle,parse,savePrint,port=0}){
  const root=fs.realpathSync('.');
  const preview=!!catalog;
  const secret=preview?null:randomBytes(24).toString('hex');
  let origin,finished=false,timer;
  return new Promise((resolve,reject)=>{
    const stop=()=>{
      clearTimeout(timer);
      server.close();
      server.closeIdleConnections();
    };
    function fatal(e){stop();reject(e);}
    const server=http.createServer(async(req,res)=>{
      const send=(status,value)=>{
        res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
        res.end(JSON.stringify(value));
      };
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Referrer-Policy','no-referrer');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Cross-Origin-Resource-Policy','same-origin');
      res.setHeader('X-Frame-Options','DENY');
      if(!origin || 'http://'+req.headers.host!==origin || finished)return send(403,{error:'Offline'});
      const route=req.url.split('?')[0];
      try{
        if(preview && route==='/__press/notes'){
          const notes=require('./notes.cjs');
          if(req.headers.origin!==undefined && req.headers.origin!==origin)return send(403,{error:'Forbidden'});
          if(req.method==='GET'){
            const revision=new URL(req.url,origin).searchParams.get('baseline');
            return send(200,revision===null?notes.read():notes.baseline(revision));
          }
          if(req.method!=='PUT')return send(405,{error:'Only GET and PUT allowed'});
          if(req.headers.origin!==origin)return send(403,{error:'Forbidden'});
          if(req.headers['content-type']!=='application/json')return send(415,{error:'Expected application/json'});
          const size=Number(req.headers['content-length']);
          if(!Number.isSafeInteger(size) || size>notes.limit)return send(413,{error:'校对单不得超过 2 MiB'});
          const chunks=[];
          for await(const chunk of req)chunks.push(chunk);
          const data=parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)),'notes');
          const result=notes.save(data,catalog());
          return send(result.error?409:200,result);
        }
        if(preview && req.method!=='GET')return send(405,{error:'Read-only preview'});
        if(req.method==='GET'){
          if(!preview){
            if(route==='/__press/print'){
              res.writeHead(200,{'Content-Type':mime.html});
              return res.end(printing);
            }
            if(route==='/__press/print.js'){
              res.writeHead(200,{'Content-Type':mime.js});
              return res.end('('+client.toString()+')();\n');
            }
            if(!['/publishing/catalog.js','/publishing/printer.js'].includes(route))
              return send(404,{});
          }else if(route==='/__press/catalog'){
            const book=catalog();
            const revision=new URL(req.url,origin).searchParams.get('revision');
            return send(200,revision===book.revision?null:book);
          }else if(route==='/publishing/catalog.js'){
            const source=bundle(catalog());
            res.writeHead(200,{'Content-Type':mime.js});
            return res.end(source);
          }
          if(route==='/press'){res.writeHead(307,{Location:'/press/'});return res.end();}
          const file=route==='/'?'/index.html':route==='/press/'?'/press/index.html':route;
          if(!/^\/(?:(?:press|previews|publishing|art|entities|core|properties|materials|marks|inventory|layout|desktop)\/(?:[\w-]+\/)*)?[\w.-]+$/.test(file)
            || file.includes('..') || file.includes('/.'))return send(404,{});
          const ext=path.extname(file).slice(1);
          const full=path.resolve(root,'.'+file);
          if(!Object.hasOwn(mime,ext) || !fs.existsSync(full) || !fs.statSync(full).isFile())return send(404,{});
          const relative=path.relative(root,fs.realpathSync(full));
          if(path.isAbsolute(relative)||relative.startsWith('..'))return send(404,{});
          res.writeHead(200,{'Content-Type':mime[ext]});
          if(file==='/press/index.html'){
            const html=fs.readFileSync(full,'utf8');
            return res.end(html.replace(/<html\b/i,'$& data-press-preview'));
          }
          return fs.createReadStream(full).on('error',()=>res.destroy()).pipe(res);
        }
        if(route!=='/__press/print'||req.method!=='POST'||req.headers.origin!==origin||req.headers['x-press-key']!==secret
          || req.headers['content-type']!=='application/json')return send(403,{error:'Forbidden'});
        if(!Number.isInteger(Number(req.headers['content-length']))||Number(req.headers['content-length'])>maxBytes)
          return send(413,{error:'Request too large.'});
        const chunks=[];
        for await(const chunk of req)chunks.push(chunk);
        if(finished)return send(409,{error:'Already printed'});
        const input=parse(Buffer.concat(chunks).toString('utf8'),'print');
        finished=true;
        if(input.error)throw Error(input.error);
        const result=await savePrint(input.prints);
        send(200,{ok:true});
        stop();resolve(result);
      }catch(e){
        if(!res.headersSent)send(400,{error:e.message});
        if(finished)fatal(e);
      }
    });
    server.on('error',fatal);
    server.listen(port,'127.0.0.1',()=>{
      origin='http://127.0.0.1:'+server.address().port;
      if(preview)return console.log('Preview · '+origin+'/press/');
      console.log('Open once to print · '+origin+'/__press/print#'+secret);
      timer=setTimeout(()=>fatal(Error('Local press timed out.')),300000);
    });
  });
}
module.exports=serve;
