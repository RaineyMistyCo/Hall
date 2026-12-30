// Disposable overlay on the imposed sheet. Coordinates belong to the trimmed
// piece, not to the browser, so a mark survives zoom, reflow and reprinting.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const endpoint='/__press/notes',key='hall.proof.notes.1';
  const kinds={circle:'圈选',underline:'划线',pen:'手绘',pin:'批注',comment:'整版批注',reject:'驳回'};
  const whole=note=>note.kind==='comment'||note.kind==='reject';
  const piece=id=>[...document.querySelectorAll('#prints .piece')].find(b=>b.dataset.print===id);
  const name=note=>piece(note.id)?.getAttribute('aria-label')||note.id;
  const title=note=>'#'+note.n+'　'+name(note)+' · '+kinds[note.kind];
  const add=(parent,tag,text,cls)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    el.textContent=text;parent.append(el);return el;
  };
  function action(parent,text,fn,cls){
    const b=add(parent,'button',text,cls);
    b.onclick=fn;return b;
  }
  function layer(b,note){
    if(whole(note))return;
    const w=parseFloat(b.style.width),h=parseFloat(b.style.height);
    const root=add(b,'span','','mark');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    svg.append(path);root.append(svg);
    const badge=add(root,'span',note.n,'badge');
    badge.title=title(note)+'　'+note.text;
    badge.dataset.number=note.n;
    function update(){
      const points=note.points.map(([x,y])=>[x*w,y*h]);
      const [x,y]=points[0],[u,v]=points.at(-1);
      let d='',left=x,top=y;
      if(note.kind==='circle'){
        const rx=Math.max(3,Math.abs(x-u)/2),ry=Math.max(3,Math.abs(y-v)/2);
        const a=(x+u)/2,b=(y+v)/2;
        d='M'+(a-rx)+' '+b+'a'+rx+' '+ry+' 0 1 0 '+(2*rx)+' 0a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0';
        left=a+rx*.8;top=b-ry*.8;
      }else if(note.kind==='underline'){
        d='M'+x+' '+y+'L'+u+' '+v;left=u;top=v;
      }else if(note.kind==='pen'){
        d='M'+points.map(p=>p.join(' ')).join('L');
      }
      path.setAttribute('d',d);
      badge.style.left=left+'px';badge.style.top=top+'px';
    }
    update();
    return update;
  }
  function position(event,b){
    const rect=b.getBoundingClientRect();
    const unit=n=>Math.round(Math.max(0,Math.min(1,n))*10000)/10000;
    return [unit((event.clientX-rect.left)/rect.width),unit((event.clientY-rect.top)/rect.height)];
  }
  function report(notes){
    const pct=n=>Math.round(n*100)+'%';
    return notes.map(note=>{
      const xs=note.points.map(p=>p[0]),ys=note.points.map(p=>p[1]);
      return title(note)+'　'+(note.resolved?'已处理':'待校')+'　'+note.id+' @ '+note.revision+'\n'+
        '左上起算　横向 '+pct(Math.min(...xs))+'–'+pct(Math.max(...xs))+'　纵向 '+pct(Math.min(...ys))+'–'+pct(Math.max(...ys))+
        '\n'+(note.text||(note.kind==='reject'?'驳回':'（只标位置）'));
    }).join('\n\n');
  }

  window.ProofNotes=({local,focus,revision,recheck,changed})=>{
    let state={version:'0',notes:[]},kind=null,stroke,saving=false;
    const slip=$('slip'),entries=$('entries'),info=$('info');
    const noteSource=local?'校对单单独保存在本机项目旁，供联调查阅。':'仅存在当前浏览器。复制校对单发给对方即可分享。';
    const returned=()=>revision()===window.PressDecision?.rejected;
    const rejection=id=>state.notes.find(n=>n.id===id&&n.kind==='reject'&&!n.resolved&&n.revision===revision());
    const rejected=id=>returned()||!!rejection(id);
    function draw(){
      document.querySelectorAll('.piece .mark').forEach(el=>el.remove());
      let count=0;
      for(const note of state.notes){
        if(note.resolved)continue;
        count++;
        for(const b of document.querySelectorAll('.piece')){
          if(b.dataset.print===note.id)layer(b,note);
        }
      }
      const sup=$('notes').querySelector('sup');
      sup.hidden=!count;sup.textContent=count;
      const approved=signed().length;
      const options=[...$('page').options];
      const all=options.length&&options.every(o=>rejected(o.value));
      $('approve').textContent=all?'已驳回':approved&&approved===options.length?'已定稿':'定稿';
      $('approve').title=all?'整套已驳回 · 查看审阅记录':'查看定稿记录';
      $('reject').textContent=rejected($('page').value)?'驳回意见':'驳回';
      const id=$('page').value,done=signed().includes(id);
      const reason=rejected(id)?'此版已驳回':piece(id)?.classList.contains('error')?'出样异常':
        state.notes.some(n=>!n.resolved&&(n.id===id||!piece(n.id)))?'请先处理批注':'';
      $('confirm').textContent=done?'撤回定稿':'确认定稿';
      $('confirm').disabled=$('reject').disabled||!id||(!done&&!!reason);
      $('confirm').title=reason||'只确认当前版，不会付印或推送';
      for(const o of options)o.textContent=piece(o.value).dataset.label+(rejected(o.value)?' · 已驳回':'');
    }
    function signed(){return !returned()&&state.approved?.revision===revision()?state.approved.ids:[];}
    async function load(){
      try{
        if(local){
          const r=await fetch(endpoint,{cache:'no-store'});
          if(!r.ok)throw Error('校对单暂时无法读取');
          state=await r.json();
        }else state=JSON.parse(localStorage.getItem(key)||'null')||{version:'0',notes:[]};
        draw();
        return true;
      }catch(error){
        $('notice').hidden=false;$('notice').textContent=error.message;
      }
    }
    async function save(notes,ids=signed(),capture){
      if(saving)return;
      saving=true;info.textContent='正在记录…';
      try{
        const pending=notes.filter(n=>!n.resolved);
        ids=ids.filter(id=>!returned()&&!pending.some(n=>n.id===id||!piece(n.id)));
        let next={version:state.version,notes};
        if(ids.length)next.approved={revision:revision(),ids};
        if(local){
          const r=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
          const result=await r.json();
          if(r.status===409){
            const {error,...current}=result;
            state=current;
            draw();
            throw Error('另一个窗口已更新校对单。请复制当前批注，关闭后重新核对。');
          }
          if(!r.ok)throw Error(result.error||'写入失败');
          next=result;
        }else{
          if(capture){
            try{await PressEditions.remember(capture,piece(capture.id).proof);}
            catch{
              $('notice').hidden=false;
              $('notice').textContent='未能留存旧样，批注仍可单独查看。';
            }
          }
          const current=JSON.parse(localStorage.getItem(key)||'null');
          if(current&&current.version!==state.version)throw Error('另一个窗口已更新校对单。请重新打开校对单。');
          next.version=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
          localStorage.setItem(key,JSON.stringify(next));
        }
        state=next;slip.close();draw();
        changed();
      }catch(error){
        if(!slip.open)open('校对单');
        info.textContent='没有保存。'+error.message;
        if(local&&error.message.startsWith('另一个窗口'))entries.querySelectorAll('button').forEach(b=>b.disabled=true);
      }finally{saving=false;}
    }
    function open(title){
      $('heading').textContent=title;entries.replaceChildren();info.textContent=noteSource;
      if(!slip.open)slip.showModal();
    }
    async function write(id,reject){
      if(!await load())return;
      const existing=id&&reject&&rejection(id);
      if(existing)return comment(existing,true);
      const targets=id?[id]:[...$('page').options].map(o=>o.value).filter(k=>!rejected(k));
      if(!targets.length)return;
      open(!id?'整套驳回':(reject?'驳回意见':'写批注')+' · '+piece(id).getAttribute('aria-label'));
      const text=add(entries,'textarea','');
      text.setAttribute('aria-label','校对批注');
      text.rows=5;text.maxLength=500;
      text.placeholder=reject?'写下驳回原因或修改意见（可选）':'写下对这一版的意见';
      if(returned())add(entries,'p','整套已驳回。意见会附在这一版上。');
      const row=add(entries,'div','','actions');
      action(row,'取消',()=>slip.close());
      const submit=action(row,!id?'驳回全部 '+targets.length+' 版':reject&&!returned()?'驳回本版':'保存批注',()=>{
        const first=state.notes.reduce((n,item)=>Math.max(n,item.n+1),1);
        const notes=targets.map((key,i)=>({n:first+i,id:key,kind:reject?'reject':'comment',
          points:[[0,0],[1,1]],text:text.value.trim(),revision:revision(),resolved:false}));
        save([...state.notes,...notes],signed(),notes.length===1?notes[0]:null);
      },'primary');
      text.oninput=()=>submit.disabled=!reject&&!text.value.trim();
      text.oninput();text.focus();
    }
    function comment(note,existing=false){
      open(title(note));
      const text=add(entries,'textarea','');
      text.setAttribute('aria-label','校对批注');
      text.rows=3;text.maxLength=500;text.value=note.text;
      text.placeholder=whole(note)?'写下修改意见':'写一句批注，也可以只留红笔标记';
      const row=add(entries,'div','','actions');
      const others=state.notes.filter(n=>n.n!==note.n);
      if(existing){
        action(row,'移除',()=>save(others));
        action(row,note.resolved?'重新打开':'已处理',()=>commit(!note.resolved));
      }else action(row,'取消',()=>slip.close());
      function commit(resolved){
        const updated={...note,text:text.value.trim(),resolved};
        save([...others,updated].sort((a,b)=>a.n-b.n),signed(),existing?null:updated);
      }
      action(row,existing?'保存批注':'留在校样上',()=>commit(note.resolved),'primary');
      text.focus();
    }
    function list(review=false){
      open(review?'复校 · 选择批注':'校对单');
      if(!state.notes.length)add(entries,'p','还没有批注。用红笔标出问题，改稿后就能在这里对照旧样。');
      for(const note of state.notes){
        const row=add(entries,'div','',note.resolved?'entry done':'entry');
        const label=title(note)+(note.resolved?'　已处理':note.revision===revision()?'':'　旧样');
        const locate=action(row,label,()=>{
          slip.close();choose(null);
          if(review)recheck(note);
          else focus(piece(note.id),note);
        },'locate');
        if(!piece(note.id))locate.disabled=true;
        add(locate,'span',note.text||(note.kind==='reject'?'驳回':'只标位置'));
        if(!review&&piece(note.id))action(row,'复校',()=>{slip.close();choose(null);recheck(note);});
        action(row,'编辑',()=>comment(note,true));
      }
      if(state.notes.length)action(entries,'复制校对单',async()=>{
        const text=report(state.notes);
        try{await navigator.clipboard.writeText(text);info.textContent='已复制校对单，包含版号、位置和批注。';}
        catch{
          const area=add(entries,'textarea',text);area.readOnly=true;area.select();
          info.textContent='请复制选中的校对单。';
        }
      },'primary');
    }
    async function confirm(id){
      if(!await load()||$('confirm').disabled||id!==$('page').value)return;
      const ids=signed(),done=ids.includes(id),rev=revision();
      open((done?'撤回定稿':'确认定稿')+' · '+piece(id).getAttribute('aria-label'));
      add(entries,'p','仅记录这一版的审阅结果。其他版面仍需单独确认。');
      const row=add(entries,'div','','actions');
      action(row,'取消',()=>slip.close());
      action(row,done?'撤回本版定稿':'确认本版定稿',()=>{
        if(revision()!==rev){info.textContent='稿件已更改，请重新审阅。';return;}
        save(state.notes,done?ids.filter(k=>k!==id):[...ids,id]);
      },'primary');
      info.textContent='版本 '+rev.slice(0,7)+' · 定稿不会自动付印或推送。'+noteSource;
    }
    async function approval(id){
      if(!await load())return;
      const pages=[...document.querySelectorAll('#prints .piece')];
      const ids=signed(),all=pages.map(b=>b.dataset.print);
      const pending=state.notes.filter(n=>!n.resolved);
      open((returned()?'整套已驳回':'审阅记录')+' · '+revision().slice(0,7));
      if(returned())add(entries,'p','本次改版全部驳回，Hall 已恢复改版前的版本。');
      add(entries,'p','已确认 '+ids.length+' / '+all.length+' 版　·　待处理 '+pending.length+' 条');
      if(state.approved&&!ids.length&&!returned())add(entries,'p','书稿已变更，请重新确认。');
      const ledger=add(entries,'div','','ledger');
      for(const b of pages){
        const page=b.dataset.print;
        const count=pending.filter(n=>n.id===page).length;
        const row=add(ledger,'div','',page===id?'entry selected':'entry');
        action(row,b.getAttribute('aria-label'),()=>{slip.close();focus(b);},'locate');
        const label=rejected(page)?'已驳回':b.classList.contains('error')?'出样异常':count?count+' 条待处理':ids.includes(page)?'已定稿':'待确认';
        add(row,'span',label);
      }
      const row=add(entries,'div','','actions');
      if(id){
        const done=ids.includes(id);
        const one=action(row,(done?'撤回':'确认')+'第 '+(all.indexOf(id)+1)+' 版',()=>save(state.notes,done?ids.filter(k=>k!==id):[...ids,id]));
        one.disabled=returned()||!done&&(piece(id).classList.contains('error')||pending.some(n=>n.id===id||!piece(n.id)));
      }
      const done=ids.length===all.length;
      const batch=action(row,done?'撤回整套':'整套定稿',()=>save(state.notes,done?[]:all),'primary');
      batch.disabled=returned()||!done&&(pending.length>0||pages.some(b=>b.classList.contains('error')));
      if(all.some(k=>!rejected(k)))action(row,'整套驳回',()=>write(null,true));
      info.textContent='改稿后需重新确认。定稿不会自动付印或推送。'+(local?'':' 记录仅保存在当前浏览器。');
    }
    function choose(next){
      kind=next;
      document.body.classList.toggle('marking',!!kind);
      $('pencil').setAttribute('aria-pressed',!!kind);
      $('tools').hidden=!kind;
      for(const b of $('tools').children)b.setAttribute('aria-pressed',b.dataset.kind===kind);
    }
    $('pencil').onclick=()=>choose(kind?null:'circle');
    for(const b of $('tools').children)b.onclick=()=>choose(b.dataset.kind);
    $('notes').onclick=async()=>{if(await load())list();};
    $('recheck').onclick=async()=>{if(await load())list(true);};
    $('close').onclick=()=>{if(!saving)slip.close();};
    slip.oncancel=e=>{if(saving)e.preventDefault();};
    slip.onclose=draw;
    function begin(e){
      if(stroke||saving)return true;
      const index=e.target.dataset.number;
      if(index){
        const note=state.notes.find(n=>n.n===Number(index));
        if(note)comment(note,true);
        return true;
      }
      const b=e.target.closest('.piece');
      if(!kind||!b)return false;
      const n=state.notes.reduce((n,item)=>Math.max(n,item.n+1),1);
      const note={n,id:b.dataset.print,kind,points:[position(e,b)],text:'',revision:revision(),resolved:false};
      stroke={b,note,id:e.pointerId,update:layer(b,note)};
      document.querySelector('main').setPointerCapture(e.pointerId);
      return true;
    }
    function move(e){
      if(stroke?.id!==e.pointerId)return false;
      const {b,note}=stroke;
      const p=position(e,b);
      if(note.kind==='pen'&&note.points.length===4096)return true;
      if(note.kind==='pen')note.points.push(p);
      else if(note.kind==='pin')note.points[0]=p;
      else note.points[1]=p;
      stroke.update();return true;
    }
    function end(e){
      if(!move(e))return false;
      const {note,b}=stroke;
      const [x,y]=note.points[0],[u,v]=note.points.at(-1);
      if(note.kind!=='pin'&&note.points.length<=2&&Math.abs(u-x)+Math.abs(v-y)<.012){
        note.kind='pin';note.points.length=1;draw();layer(b,note);
      }
      stroke=null;comment(note);return true;
    }
    function cancel(){if(stroke){stroke=null;draw();}}
    function resolve(note){
      const updated=state.notes.map(n=>n.n===note.n?{...n,resolved:!n.resolved}:n);
      save(updated);
    }
    return {load,draw,begin,move,end,cancel,choose,approval,confirm,resolve,comment,write,layer,
      all:()=>state.notes,busy:()=>!!stroke||slip.open||saving};
  };
})();
