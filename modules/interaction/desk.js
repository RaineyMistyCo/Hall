// The only mutable document is this visitor's arrangement, stored locally.
(() => {
  'use strict';
  const H=window.Hall;
  const storageKey='rm.hall.desk.1';
  const ids=Object.keys(H.objects);
  const el=id=>document.getElementById(id);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);

  H.createDesk=(canvas,renderer)=>{
    const desk={items:[],reduced:matchMedia('(prefers-reduced-motion: reduce)'),tool:null};
    const {request,contains}=renderer;
    const redraw=()=>request(desk);

    const history=[];
    let gesture, timer, tipTimer, twisting, writing, wheelTurn;
    const touches=new Map();
    const {find,snapshot,restore,move,turn,raise}=H.arrangement(desk);
    const top=(p,filter=()=>true,extra=0)=>desk.items.findLast(i=>filter(i)&&contains(i,p,extra));
    const point=e=>({x:e.clientX/desk.layout.scale,y:e.clientY/desk.layout.scale});
    function say(message) {
      clearTimeout(timer);
      el('notice').textContent=message;
      timer=setTimeout(()=>{el('notice').textContent='';},2450);
    }
    function remember(){
      wheelTurn=null;
      history.push(snapshot());
      while(history.length>24 || (history.length>1 && history.reduce((n,s)=>n+s.length,0)>4500000))history.shift();
    }
    function updateUndo(){
      el('undo').disabled=el('undo-mark').disabled=!history.length;
    }
    function save(){
      updateUndo();
      try { localStorage.setItem(storageKey,snapshot()); }
      catch { say('无法保存到浏览器，本次仍可继续摆放'); }
    }
    function hydrate(data) {
      wheelTurn=null;
      restore(data);
      desk.grab=desk.focus=desk.pointer=desk.target=null;
      gesture=writing=twisting=null;
      touches.clear();
      redraw();
    }
    function resize() {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w<1||h<1)return;
      const next=H.composition(w,h);
      const previous=desk.layout;
      let saved;
      try { saved=JSON.parse(previous?snapshot():localStorage.getItem(storageKey)); } catch {}
      desk.layout=next;
      renderer.resize(w,h);
      try { hydrate(saved); } catch { hydrate(); }
      updateUndo();
    }
    function undo(){
      if(!history.length)return;
      if(desk.tool==='lens')tool(null);
      hydrate(JSON.parse(history.pop())); save(); say('已撤销');
    }
    function reset(){
      tool(null);remember();hydrate();save();say('桌面已整理 · 可撤销');
    }
    function tool(id){
      desk.tool=id;desk.pointer=desk.target=null;
      canvas.className=id||'';
      el('tools').hidden=!id;
      el('usage').textContent={
        stamp:'点纸面盖章',pencil:'在纸上写画',lens:'移动观察 · 点按放下'
      }[id] || '';
      if(id) {
        el('notice').textContent='';
        if(id==='lens'){remember();raise(find(id));updateUndo();}
      }
      hideTip();redraw();
    }
    function refill(){desk.ink=1;tool('stamp');say('已蘸上朱砂印泥');save();}
    function stamp(item,p) {
      const local=H.localPoint(item,p);
      item.marks.push({back:!!item.reverse,...local,size:(desk.layout.portrait ? .8 : 1)/item.size,angle:find('stamp').angle-item.angle-.22,
        ink:Math.max(.32,desk.ink)});
      desk.ink=Math.max(.32,desk.ink-.085);
      if(desk.ink===.32)say('印迹变浅了，点印泥盒补色');
      if(!desk.reduced.matches) canvas.animate([{filter:'brightness(.97)'},{filter:'none'}],{duration:145});
    }
    function use(item) {
      if(item.id==='pad'){remember();refill();return;}
      if(item.id==='lens'||item.tool){tool(item.id);return;}
      if(item.id==='clip'){
        if(desk.bundle.length){ remember();desk.bundle=[];say('已松开回形针');save(); }
        else say('拖到两张纸的重叠处，可以夹住它们');
        return;
      }
      if(item.id==='note'){
        remember();
        item.reverse=!item.reverse;
        raise(item);save();redraw();
        say(item.reverse?'便笺背面 · 可以用铅笔写字':'便笺正面');return;
      }
      if(['leaf','gear','copper','penny'].includes(item.id)){
        remember();raise(item);
        turn(item,item.id==='gear'?Math.PI*.54:item.id==='leaf' ? .38 : Math.PI);
        save();redraw();return;
      }
      desk.inspect(item);
    }
    function hover(e,p) {
      if (e.pointerType==='touch')return;
      const i=top(p);
      const edge=i?.id==='passport' && H.passportEdge(i,p,desk.layout.scale);
      canvas.style.cursor=desk.tool?'crosshair':edge?'w-resize':i?'grab':'default';
      const label=el('hover');
      const hint=edge?'向左翻开护照':i?.name;
      if(label.dataset.item===hint)return;
      hideTip();
      if(!i || desk.tool)return;
      label.dataset.item=hint;
      tipTimer=setTimeout(()=>{
        label.textContent=hint;
        label.hidden=false;
        label.style.left=H.clamp(e.clientX+15,6,innerWidth-label.offsetWidth-8)+'px';
        label.style.top=H.clamp(e.clientY+21,6,innerHeight-label.offsetHeight-6)+'px';
      },550);
    }
    function hideTip() {
      clearTimeout(tipTimer);
      el('hover').hidden=true;delete el('hover').dataset.item;
    }
    function brush(p,start=false) {
      const i=writing.item;
      if(top(p)!==i) {writing.line=null;return;}
      const q=H.localPoint(i,p);
      if(start||!writing.line){
        writing.line={points:[],width:(desk.layout.portrait?3.6:2.5)/i.size,back:!!i.reverse};
        i.marks.push(writing.line);
      }
      const arr=writing.line.points;
      if(!arr.length || Math.hypot(q.x-arr.at(-2),q.y-arr.at(-1))>1.4)
        arr.push(Math.round(q.x*10)/10,Math.round(q.y*10)/10);
    }
    function look(p) {
      const lens=find('lens'),center=H.globalPoint(lens,lens.lens);
      move(lens,lens.x+p.x-center.x,lens.y+p.y-center.y);
    }
    function down(e) {
      if(e.button!==0 && e.button!==2)return;
      hideTip();desk.focus=null;
      const p=point(e);
      canvas.setPointerCapture(e.pointerId);
      if(gesture && e.pointerType==='touch' && !twisting) {
        if(!gesture.started)begin();
        const first=touches.get(gesture.id);
        if(!first)return;
        touches.set(e.pointerId,p);
        gesture.twisted=true;
        twisting={id:e.pointerId,last:angle(first,p)};return;
      }
      if(!e.isPrimary || gesture || writing)return;
      if(desk.tool) {
        if(desk.tool==='lens'){look(p);tool(null);save();return;}
        const hit=top(p);
        if(hit?.id===desk.tool){ tool(null);return; }
        if(hit?.id==='pad'&&desk.tool==='stamp'){remember();refill();return;}
        if(!hit?.paper){ say('请在纸张、护照或手稿上使用');return; }
        const i=hit;
        remember();
        if(desk.tool==='stamp'){stamp(i,p);save();}
        else {writing={id:e.pointerId,item:i};brush(p,true);}
        desk.pointer=null;redraw();return;
      }
      const item=top(p) || (e.pointerType==='touch' && top(p,()=>true,8/desk.layout.scale));
      if(!item)return;
      touches.set(e.pointerId,p);
      gesture={id:e.pointerId,item,p,dx:p.x-item.x,dy:p.y-item.y,
        edge:item.id==='passport' && H.passportEdge(item,p,desk.layout.scale),
        rotation:e.shiftKey||e.button===2,last:angle(item,p)};
    }
    function begin(){
      remember();
      const item=gesture.item;
      if(item.id==='clip')desk.bundle=[];
      gesture.started=true;desk.grab=item;
      raise(item);canvas.style.cursor='grabbing';redraw();
    }
    function motion(e) {
      const p=point(e);
      if(writing){
        if(writing.id===e.pointerId){brush(p);redraw();}
        return;
      }
      if(!gesture) {
        if(desk.tool) {
          if(desk.tool==='lens')look(p);
          else desk.pointer=p;
          redraw();
        }
        hover(e,p);return;
      }
      if(!touches.has(e.pointerId))return;
      touches.set(e.pointerId,p);
      const {item}=gesture;
      if(twisting){
        const now=angle(touches.get(gesture.id),touches.get(twisting.id));
        turn(item,now-twisting.last);twisting.last=now;redraw();return;
      }
      if(!gesture.started) {
        const threshold=e.pointerType==='touch'?10:4;
        if(distance(p,gesture.p)*desk.layout.scale<threshold)return;
        if(!gesture.rotation && gesture.edge && gesture.edge.opening(p)){
          const edge=gesture.edge;
          gesture=null;
          touches.clear();
          canvas.style.cursor='';
          desk.inspect(item,{edge,event:e});
          return;
        }
      }
      if(!gesture.started)begin();
      if(gesture.rotation){
        const a=angle(item,p);turn(item,a-gesture.last);gesture.last=a;
      }else move(item,p.x-gesture.dx,p.y-gesture.dy);
      if(item.id==='stamp')desk.target=top(item,i=>i.id==='pad'||i.paper);
      redraw();
    }
    function end(e,cancel=false) {
      if(writing?.id===e.pointerId) {
        writing=null;save();redraw();return;
      }
      if(!gesture || !touches.has(e.pointerId))return;
      touches.delete(e.pointerId);
      if(twisting){
        // The other finger keeps its current grip instead of snapping back.
        const id=touches.keys().next().value;
        const p=touches.get(id);
        if(p && !cancel){
          gesture.id=id;
          gesture.dx=p.x-gesture.item.x;
          gesture.dy=p.y-gesture.item.y;
          twisting=null;
          return;
        }
      }
      const {item,started}=gesture;
      const rotation=gesture.rotation||gesture.twisted;
      gesture=twisting=desk.grab=desk.target=null;
      touches.clear();canvas.style.cursor='';redraw();
      if(!started) { if(!cancel&&!rotation)use(item); return; }
      if(!cancel && !rotation && item.id==='clip') {
        const papers=desk.items.filter(i=>i.paper&&contains(i,item)).slice(-2);
        if(papers.length===2) {
          desk.bundle=[...papers.map(i=>i.id),'clip'];raise(item);say('夹好了 · 点回形针松开');
        }else say('把回形针放在两张纸重叠的地方');
      }
      if(!cancel && !rotation && item.id==='stamp') {
        const target=top(item,i=>i.id==='pad'||i.paper);
        if(target?.id==='pad')refill();
        else if(target) {
          stamp(target,item);say('已盖章 · 移开印章查看');
        }
      }
      save();
    }
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointermove',motion);
    canvas.addEventListener('pointerup',e=>end(e));
    canvas.addEventListener('pointercancel',e=>end(e,true));
    canvas.addEventListener('lostpointercapture',e=>end(e,true));
    canvas.addEventListener('pointerleave',()=>{hideTip();desk.pointer=null;redraw();});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||gesture||writing||desk.tool||!e.deltaY)return;
      const item=top(point(e));
      if(!item)return;
      e.preventDefault();
      // A trackpad gesture produces many small wheel events. Undo it in one step.
      if(wheelTurn?.item!==item || e.timeStamp-wheelTurn.time>250){
        remember();
        raise(item);
      }
      wheelTurn={item,time:e.timeStamp};
      const pixels=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1);
      turn(item,H.clamp(pixels*.0009,-.15,.15));save();redraw();
    },{passive:false});
    for(const id of ['card','map','passport',...ids.filter(id=>!['card','map','passport'].includes(id))]) {
      const button=document.createElement('button');
      button.dataset.id=id;
      button.textContent=H.objects[id].name;
      button.onfocus=()=>{desk.focus=find(id);redraw();};
      button.onblur=()=>{desk.focus=null;redraw();};
      button.onclick=()=>{
        const i=find(id);
        if(desk.tool==='stamp'&&i.paper){remember();raise(i);stamp(i,i);save();redraw();}
        else use(i);
      };
      button.onkeydown=e=>{
        const key=e.key;
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','[',']'].includes(key))return;
        e.preventDefault();
        const i=find(id),d=e.shiftKey?60:15;
        remember();raise(i);
        if(key==='['||key===']')turn(i,key==='['?-.1:.1);
        else move(i,i.x+d*((key==='ArrowRight')-(key==='ArrowLeft')),i.y+d*((key==='ArrowDown')-(key==='ArrowUp')));
        save();redraw();
      };
      el('objects').append(button);
    }
    document.addEventListener('keydown',e=>{
      if(el('viewer').open||gesture||writing)return;
      if(e.key==='Escape'){tool(null);save();}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}
    });
    el('put-down').onclick=()=>{tool(null);save();};
    el('undo-mark').onclick=undo;
    window.addEventListener('resize',resize);
    resize();
    function lift(id) {
      desk.lifted=id;
      redraw();
    }
    return Object.assign(desk,{find,undo,reset,say,lift,toolOff:()=>tool(null),preview:renderer.preview});
  };
})();
