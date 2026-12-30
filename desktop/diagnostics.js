// Opt-in, device-local diagnostics. No canvas data or logs are uploaded.
(() => {
  'use strict';
  const query=new URLSearchParams(location.search);
  if(query.get('debug')!=='1')return;
  const H=window.Hall,{ink:mode}=Object.fromEntries(query);
  const compatible=mode==='native'?false:mode==='safe'?true:undefined;
  const names={map:'地图',train:'列车',mill:'风车',lake:'湖畔',card:'名片',passport:'护照',book:'手稿',ink:'瓶签'};
  const images=new Map(),passes=new Map(),errors=new Set();
  const label=url=>decodeURI(new URL(url,location.href).pathname).split('/').slice(-2).join('/');
  const record=message=>{if(errors.size<15)errors.add(String(message).slice(0,180));};
  addEventListener('error',e=>{
    if(e.message)record(e.message+' '+(e.filename?label(e.filename):'')+':'+e.lineno);
    else if(e.target?.src)record('载入失败 '+label(e.target.src));
  },true);
  addEventListener('unhandledrejection',e=>record(e.reason));
  const host=document.createElement('aside');
  host.style.cssText='position:fixed;z-index:2147483647;right:8px;top:10px;max-width:calc(100vw - 16px)';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML='<style>details{width:min(400px,94vw);box-sizing:border-box;background:#fff4dceF;color:#372312;font:14px/1.5 system-ui;border:1px solid #b99563;border-radius:8px;padding:10px;box-shadow:0 3px 16px #24130255}details:not([open]){width:auto}summary{font-weight:bold;cursor:pointer}button,a{display:inline-block;background:#21483c;color:white;border:0;font:inherit;padding:6px;margin:6px 4px 4px 0;border-radius:4px;text-decoration:none}pre{font:12px/1.6 monospace;max-height:48vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;touch-action:pan-y;margin:6px 0}textarea{width:95%}</style>'+
    '<details open><summary>Hall · 贴图诊断</summary><button>复制报告</button><button>重新检查</button><a href="?debug=1&ink=safe">兼容绘制</a><a href="?debug=1&ink=native">原绘制</a><div>仅在本机检查。展开或收起面板可查看书桌。</div><pre></pre></details>';
  document.body.append(host);
  const log=root.querySelector('pre'),[copy,refresh]=root.querySelectorAll('button');
  const sample=document.createElement('canvas');
  sample.width=sample.height=72;
  const pen=sample.getContext('2d',{willReadFrequently:true});
  function read(canvas){
    try{
      pen.clearRect(0,0,72,72);
      pen.drawImage(canvas,0,0,72,72);
      return pen.getImageData(0,0,72,72).data;
    }catch(error){record('无法采样 '+error.name);return null;}
  }
  H.textureDebug={
    compatible,
    image(image,status){
      const key=label(image.src);
      images.set(key,(image.src.includes('hall-retry=')?'重试 · ':'')+status);
    },
    begin(c,image,rect,safe){
      const key=label(image.src)+' '+rect.slice(0,2).join(',');
      if(passes.has(key))return;
      const before=read(c.canvas);
      const prefix=(safe?'兼容 ':'原生 ')+key;
      passes.set(key,prefix+' · 绘制中');
      return ()=>{
        const after=read(c.canvas);
        let changed=0;
        if(before&&after)for(let i=0;i<after.length;i+=4){
          if(Math.abs(after[i]-before[i])+Math.abs(after[i+1]-before[i+1])+Math.abs(after[i+2]-before[i+2])>12)changed++;
        }
        passes.set(key,prefix+' · '+(!before||!after?'不可读':changed?'变化 '+changed:'⚠ 未检出变化'));
      };
    }
  };
  function report(){
    const ready=document.body.classList.contains('ready');
    const entries=performance.getEntriesByType('resource').filter(e=>/\.(webp|png)(?:\?|$)/i.test(e.name));
    const rows=['Hall 贴图诊断 · '+(ready?'书桌已显示':'书桌未就绪'),navigator.userAgent,
      innerWidth+'×'+innerHeight+' @'+devicePixelRatio+' 触点 '+navigator.maxTouchPoints+
      ' 滤镜 '+('filter' in pen?'支持':'无')+' 模式 '+(compatible===undefined?'自动':compatible?'兼容':'原生'),
      '异常 '+errors.size,...errors,'','纸面合成 · 采样变化点数',...passes.values(),'','最终画布 · 非透明采样点数'];
    for(const [id,name] of Object.entries(names)){
      const canvas=H.entities.get(id)?.face;
      if(!canvas?.isConnected||!canvas.getClientRects().length){rows.push(name+' · 未显示或已收纳');continue;}
      const data=read(canvas);
      let hits=0;
      if(data)for(let i=3;i<data.length;i+=4)if(data[i]>32)hits++;
      rows.push(name+' · '+canvas.width+'×'+canvas.height+' · '+(data?hits||'⚠ 空白':'不可读'));
    }
    rows.push('','请求记录 '+entries.length+' · 状态 / 传输字节 / 耗时');
    for(const e of entries)rows.push(label(e.name)+' '+(e.responseStatus||'?')+' / '+e.transferSize+' / '+Math.round(e.duration)+'ms');
    rows.push('0 字节可能来自缓存，也可能是传输信息不可用。','','解码状态');
    for(const [key,status] of images)rows.push(key+' '+status);
    log.textContent=rows.join('\n');
    return log.textContent;
  }
  refresh.onclick=report;
  copy.onclick=async()=>{
    const text=report();
    try{await navigator.clipboard.writeText(text);copy.textContent='已复制';}
    catch{
      const area=root.querySelector('textarea')||document.createElement('textarea');
      area.readOnly=true;area.value=text;log.before(area);area.select();copy.textContent='请长按复制';
    }
  };
  let tries=0;
  function update(){
    report();
    if(!document.body.classList.contains('ready')&&++tries<40)setTimeout(update,750);
  }
  setTimeout(update,300);
})();
