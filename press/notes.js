// Disposable overlay on the imposed sheet. Coordinates belong to the trimmed
// piece, not to the browser, so a mark survives zoom, reflow and reprinting.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const endpoint='/__press/notes',key='hall.proof.notes.1';
  const kinds={circle:'圈选',underline:'划线',pen:'手绘',pin:'批注'};
  const piece=id=>[...document.querySelectorAll('.piece')].find(b=>b.dataset.print===id);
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
    const w=b.offsetWidth,h=b.offsetHeight;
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
        '\n'+(note.text||'（只标位置）');
    }).join('\n\n');
  }

  window.ProofNotes=({local,focus,revision})=>{
    let state={version:'0',notes:[]},kind=null,stroke,saving=false;
    const slip=$('slip'),entries=$('entries'),info=$('info');
    const noteSource=local?'校对单单独保存在本机项目旁，供联调查阅。':'仅存在当前浏览器。复制校对单发给对方即可分享。';
    function draw(){
      document.querySelectorAll('.piece .mark').forEach(el=>el.remove());
      let count=0;
      for(const note of state.notes){
        if(note.resolved)continue;
        count++;
        const b=piece(note.id);
        if(b)layer(b,note);
      }
      const sup=$('notes').querySelector('sup');
      sup.hidden=!count;sup.textContent=count;
    }
    async function load(){
      try{
        if(local){
          const r=await fetch(endpoint,{cache:'no-store'});
          if(!r.ok)throw Error('校对单暂时无法读取');
          state=await r.json();
        }else state=JSON.parse(localStorage.getItem(key)||'null')||state;
        draw();
      }catch(error){
        $('notice').hidden=false;$('notice').textContent=error.message;
      }
    }
    async function save(notes){
      if(saving)return;
      saving=true;info.textContent='正在记录…';
      try{
        let next={...state,notes};
        if(local){
          const r=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
          const result=await r.json();
          if(r.status===409){
            state={version:result.version,notes:result.notes};
            draw();
            throw Error('另一个窗口已更新校对单。请复制当前批注，关闭后重新核对。');
          }
          if(!r.ok)throw Error(result.error||'写入失败');
          next=result;
        }else localStorage.setItem(key,JSON.stringify(next));
        state=next;slip.close();draw();
      }catch(error){
        info.textContent='没有保存。'+error.message;
        if(local&&error.message.startsWith('另一个窗口'))entries.querySelectorAll('button').forEach(b=>b.disabled=true);
      }finally{saving=false;}
    }
    function open(title){
      $('heading').textContent=title;entries.replaceChildren();info.textContent=noteSource;
      if(!slip.open)slip.showModal();
    }
    function comment(note,existing=false){
      open(title(note));
      const text=add(entries,'textarea','');
      text.setAttribute('aria-label','校对批注');
      text.rows=3;text.maxLength=500;text.value=note.text;
      text.placeholder='写一句批注，也可以只留红笔标记';
      const row=add(entries,'div','','actions');
      const others=state.notes.filter(n=>n.n!==note.n);
      if(existing){
        action(row,'移除',()=>save(others));
        action(row,note.resolved?'重新打开':'已处理',()=>commit(!note.resolved));
      }else action(row,'取消',()=>slip.close());
      function commit(resolved){
        const updated={...note,text:text.value.trim(),resolved};
        save([...others,updated].sort((a,b)=>a.n-b.n));
      }
      action(row,existing?'保存批注':'留在校样上',()=>commit(note.resolved),'primary');
      text.focus();
    }
    function list(){
      open('校对单');
      if(!state.notes.length)add(entries,'p','点红笔，圈出需要调整的地方。');
      for(const note of state.notes){
        const row=add(entries,'div','',note.resolved?'entry done':'entry');
        const label=title(note)+(note.resolved?'　已处理':note.revision===revision()?'':'　旧样');
        const locate=action(row,label,()=>{
          slip.close();choose(null);
          focus(piece(note.id),true);
        },'locate');
        if(!piece(note.id))locate.disabled=true;
        add(locate,'span',note.text||'只标位置');
        action(row,'查看',()=>comment(note,true));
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
    function choose(next){
      kind=next;
      document.body.classList.toggle('marking',!!kind);
      $('pencil').setAttribute('aria-pressed',!!kind);
      $('tools').hidden=!kind;
      for(const b of $('tools').children)b.setAttribute('aria-pressed',b.dataset.kind===kind);
    }
    $('pencil').onclick=()=>choose(kind?null:'circle');
    for(const b of $('tools').children)b.onclick=()=>choose(b.dataset.kind);
    $('notes').onclick=async()=>{if(local)await load();list();};
    $('close').onclick=()=>{if(!saving)slip.close();};
    slip.oncancel=e=>{if(saving)e.preventDefault();};
    slip.onclose=draw;
    function begin(e){
      if(stroke||saving)return true;
      const index=e.target.dataset.number;
      if(index){
        comment(state.notes.find(n=>n.n===Number(index)),true);
        return true;
      }
      const b=e.target.closest('.piece');
      if(!kind||!b)return false;
      const n=state.notes.reduce((n,item)=>Math.max(n,item.n+1),1);
      const note={n,id:b.dataset.print,kind,points:[position(e,b)],text:'',revision:revision(),resolved:false};
      stroke={b,note,id:e.pointerId,update:layer(b,note)};
      $('sheet').parentElement.setPointerCapture(e.pointerId);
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
    return {load,draw,begin,move,end,cancel,busy:()=>!!stroke||slip.open||saving};
  };
})();
