// One private proof sheet beside Hall. Neither its path nor its contents ever
// come from the static site, and no manuscript or print is touched here.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomBytes,createHash}=require('node:crypto');
const directory=path.resolve(__dirname,'../../../.hall-proof');
const file=path.join(directory,'notes.json');
const pending=path.join(directory,'notes.tmp');
const limit=2*1024*1024;
const decision=fs.existsSync(path.join(__dirname,'../../press/decision.js'))?require('../../press/decision.js'):null;
const kinds={circle:'圈选',underline:'下划线',pin:'定位',pen:'手绘',comment:'整版批注',reject:'驳回'};
function expect(ok,message){if(!ok)throw Error(message);}
function fields(value,keys){
  return value && typeof value==='object' && !Array.isArray(value)
    && Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k));
}
function validate(sheet){
  const signed=fields(sheet,['version','notes','approved']);
  expect((signed||fields(sheet,['version','notes'])) && typeof sheet.version==='string'
    && /^(?:0|[a-f0-9]{32})$/.test(sheet.version),'校对单版本格式错误');
  expect(Array.isArray(sheet.notes) && sheet.notes.length<=1000,'校对单最多容纳 1000 条批注');
  const numbers=new Set();
  for(const note of sheet.notes){
    expect(fields(note,['n','id','kind','points','text','revision','resolved']),'批注字段不完整或包含多余字段');
    const {n,id,kind,points,text,revision,resolved}=note;
    expect(Number.isSafeInteger(n) && n>0 && !numbers.has(n),'批注编号需要是互不重复的正整数');
    numbers.add(n);
    expect(typeof id==='string' && /^[a-z0-9][\w-]*(\.[\w-]+)*$/i.test(id)
      && typeof revision==='string' && /^[a-f0-9]{16}$/.test(revision),'无效的印版或书稿版本');
    expect(typeof kind==='string' && Object.hasOwn(kinds,kind) && typeof resolved==='boolean','无效的校对符号或状态');
    expect(Array.isArray(points) && points.length>0 && points.length<=4096
      && points.every(pair=>Array.isArray(pair) && pair.length===2
        && pair.every(v=>Number.isFinite(v) && v>=0 && v<=1)),'画迹需要 1 至 4096 个版内坐标');
    expect(typeof text==='string' && text.length<=1000 && [...text].length<=500
      && !/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/.test(text),'备注最多 500 字，不能含控制字符');
  }
  if(signed){
    const a=sheet.approved;
    expect(fields(a,['revision','ids']) && typeof a.revision==='string' && /^[a-f0-9]{16}$/.test(a.revision)
      && Array.isArray(a.ids) && a.ids.length>0 && a.ids.every(id=>typeof id==='string')
      && new Set(a.ids).size===a.ids.length,'定稿记录无效');
  }
  return sheet;
}
// Save only server-generated layouts. A client may name a revision, never supply its HTML.
function archive(revision){
  expect(typeof revision==='string' && /^[a-f0-9]{16}$/.test(revision),'无效的校样版本');
  const name=path.join(directory,revision+'.json');
  const stat=fs.lstatSync(name,{throwIfNoEntry:false});
  if(!stat)return null;
  expect(stat.isFile(),'校样无效');
  const {pages,shared,originals}=JSON.parse(fs.readFileSync(name,'utf8'));
  const source={pages,shared,originals};
  expect(createHash('sha256').update(JSON.stringify(source)).digest('hex').slice(0,16)===revision,'旧样已改动');
  return source;
}
function baseline(revision){
  if(revision===decision?.rejected)return null;
  if(!read().notes.some(note=>note.revision===revision))return null;
  return archive(revision)?.pages||null;
}
function read(){
  const folder=fs.lstatSync(directory,{throwIfNoEntry:false});
  if(folder)expect(folder.isDirectory(),'校对目录不能为链接');
  const stat=fs.lstatSync(file,{throwIfNoEntry:false});
  if(!stat)return {version:'0',notes:[]};
  expect(stat.isFile() && stat.size<=limit,'无法读取本地校对单');
  return validate(JSON.parse(fs.readFileSync(file,'utf8')));
}
function save(input,book){
  const sheet=validate(input);
  const pages=new Set(book.pages.map(p=>p.id));
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  expect(fs.lstatSync(directory).isDirectory(),'校对目录不能为链接');
  // Two preview processes can share a sheet. Claim the pending file before
  // checking the version, then rename it so readers only see complete sheets.
  const conflict=current=>({error:'校对单已有更新，请重新核对后提交',...current});
  let fd,published=false;
  try{fd=fs.openSync(pending,'wx',0o600);}
  catch(e){if(e.code==='EEXIST')return conflict(read());throw e;}
  try{
    const current=read();
    if(sheet.version!==current.version)return conflict(current);
    const old=new Map(current.notes.map(note=>[note.n,note]));
    for(const note of sheet.notes){
      const prior=old.get(note.n);
      // Existing annotations stay readable and resolvable across editions.
      if(prior?.id===note.id && prior.revision===note.revision)continue;
      expect(pages.has(note.id) && note.revision===book.revision,'请在当前书稿的印版上新增批注');
    }
    const next={version:randomBytes(16).toString('hex'),notes:sheet.notes};
    if(sheet.approved){
      const {revision,ids}=sheet.approved;
      expect(revision!==decision?.rejected,'本次改版已整套驳回');
      expect(revision===book.revision && ids.every(id=>pages.has(id)),'稿件已变更，请重新审阅');
      expect(!sheet.notes.some(n=>!n.resolved&&(ids.includes(n.id)||ids.length===pages.size)),'还有未处理的批注');
      next.approved=sheet.approved;
    }
    const text=JSON.stringify(next)+'\n';
    expect(Buffer.byteLength(text)<=limit,'校对单超过 2 MiB');
    if(sheet.notes.some(n=>n.revision===book.revision)&&!archive(book.revision)){
      fs.writeFileSync(path.join(directory,book.revision+'.json'),JSON.stringify(book),{flag:'wx',mode:0o600});
    }
    fs.writeFileSync(fd,text);
    fs.closeSync(fd);
    fd=undefined;
    fs.renameSync(pending,file);
    published=true;
    return next;
  }finally{
    if(fd!==undefined)fs.closeSync(fd);
    if(!published)fs.rmSync(pending,{force:true});
  }
}
function area(points){
  const range=i=>{
    const values=points.map(pair=>pair[i]);
    const min=Math.min(...values),max=Math.max(...values);
    const a=Math.round(min*100),b=Math.round(max*100);
    return {band:Math.floor((min+max)*1.5),label:a===b?a+'%':a+'%–'+b+'%'};
  };
  const x=range(0),y=range(1);
  const zone=[['左上','上方','右上'],['左侧','中央','右侧'],['左下','下方','右下']][Math.min(2,y.band)][Math.min(2,x.band)];
  return zone+' · 距左 '+x.label+' · 距顶 '+y.label;
}
function report(book){
  const {version,notes,approved}=read();
  const titles=new Map(book.pages.map(p=>[p.id,p.title]));
  const lines=['校对单版本 '+version+' · 当前书稿 '+book.revision,
    '共 '+notes.length+' 条，待处理 '+notes.filter(n=>!n.resolved).length+' 条'];
  if(book.revision===decision?.rejected)lines.push('整套已驳回 · '+book.pages.length+' 版');
  else if(approved)lines.push(approved.revision===book.revision?'已定稿 '+approved.ids.length+'/'+book.pages.length+' 版 · '+approved.ids.join('、'):'上次定稿已失效，请复核当前书稿');
  for(const note of notes.sort((a,b)=>a.n-b.n)){
    const {n,id,kind,points,text,revision,resolved}=note;
    lines.push('','#'+n+' · '+(resolved?'已处理':'待处理')+' · '+(titles.get(id)||id)+' ['+id+']',
      '  '+kinds[kind]+' · '+area(points)+' · 书稿 '+revision+(revision===book.revision?'':'（旧稿）'),
      '  '+(text.trim().replace(/\s+/g,' ')||'（未附文字）'));
  }
  return lines.join('\n');
}
module.exports={limit,read,save,report,baseline};
