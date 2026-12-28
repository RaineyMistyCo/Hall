// A reading view supplies paper-sized coordinates. Tools and receivers are
// exactly the same ones used on a desk, including ink consumption and erasing.
(() => {
  'use strict';
  const H=window.Hall;
  H.pageTools=({root,viewer,signal},ctx,areas)=>{
    const preview=H.toolCursor(viewer,signal);
    const bar=document.createElement('div');
    bar.className='paper-tools';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','内页工具');
    root.append(bar);
    let active,stroke;
    const options={signal};
    const targets=areas.map(({node,surface,w,h,refresh})=>{
      const canvas=refresh?node:document.createElement('canvas');
      if(!refresh){
        canvas.className='ink-layer';
        canvas.width=w*2;canvas.height=h*2;
        canvas.setAttribute('aria-hidden','true');
        node.append(canvas);
        refresh=()=>{
          const c=canvas.getContext('2d');
          c.setTransform(2,0,0,2,0,0);
          c.clearRect(0,0,w,h);
          H.drawMarks(c,surface());
        };
        refresh();
        signal.addEventListener('abort',()=>canvas.remove());
      }
      const hit=point=>({surface:surface(),point,angle:0,scale:1});
      function point(e){
        const r=canvas.getBoundingClientRect();
        return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height};
      }
      function aim(e){
        if(!active?.held || e.pointerType==='touch')return;
        const box=viewer.getBoundingClientRect(),scale=canvas.getBoundingClientRect().width/w;
        preview(active,{x:e.clientX-box.left+viewer.scrollLeft,y:e.clientY-box.top+viewer.scrollTop,printed:e.type==='pointerdown'},
          scale);
      }
      canvas.addEventListener('pointerleave',()=>preview(),options);
      canvas.addEventListener('wheel',e=>{
        if(!active?.rotate || e.ctrlKey || e.metaKey || !e.deltaY)return;
        e.preventDefault();
        ctx.coalesce(active.owner,250,()=>active.rotate(H.wheelAngle(e)));
        aim(e);
      },{signal,passive:false});
      canvas.addEventListener('pointerdown',e=>{
        if(!active || !e.isPrimary || e.button!==0)return;
        e.stopPropagation();
        if(!active.accepts(hit()))return;
        if(active.blocked?.(hit())){
          buttons.get(active).textContent='请回桌面蘸印泥';
          return;
        }
        canvas.setPointerCapture(e.pointerId);
        ctx.remember();
        const move=active.apply(hit(point(e)),ctx);
        stroke={id:e.pointerId,move};
        refresh();
        if(active.blocked?.(hit()))buttons.get(active).textContent='请回桌面蘸印泥';
        aim(e);
      },options);
      canvas.addEventListener('pointermove',e=>{
        aim(e);
        if(stroke?.id!==e.pointerId || !stroke.move)return;
        stroke.move(point(e));refresh(true);
      },options);
      const end=e=>{
        if(stroke?.id!==e.pointerId)return;
        stroke=null;
        ctx.save();
      };
      for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end,options);
      canvas.addEventListener('click',e=>{if(active)e.stopImmediatePropagation();},{signal,capture:true});
      return {canvas,hit};
    });
    const buttons=new Map();
    function choose(tool){
      preview();
      active=tool;
      for(const [t,button] of buttons)button.setAttribute('aria-pressed',t===active);
      for(const {canvas,hit} of targets)canvas.classList.toggle('using',!!active?.accepts(hit()));
    }
    for(const tool of ctx.tools()){
      if(!targets.some(t=>tool.accepts(t.hit())))continue;
      const button=document.createElement('button');
      button.textContent=tool.name;
      button.onclick=()=>choose(active===tool?null:tool);
      buttons.set(tool,button);
      bar.append(button);
    }
    choose(null);
    signal.addEventListener('abort',()=>{
      if(stroke)ctx.save();
      choose(null);bar.remove();
    });
    return bar;
  };
})();
