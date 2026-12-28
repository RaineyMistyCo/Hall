(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  const unit=n=>H.clamp(n,0,1);
  const smooth=n=>n*n*(3-2*n);

  const item=cut('passport','护照 · Profile',33,51,376,450,
    'M35 130 Q32 116 50 111 L307 53 Q324 49 328 68 L407 408 Q409 417 404 422 L403 435 Q401 443 392 445 L124 499 Q109 503 109 486 Z',
    {
      properties:{...H.portable,...H.paper},straighten:12,crop:[305,405],priority:3,
      interact(point,ctx){
        const edge=edgeAt(point,ctx.origin());
        return {
          tap:()=>open(ctx),
          hint:edge && '向左翻开护照',cursor:edge && 'w-resize',
          drag:edge && {
            start(q,event){
              if(!edge.opening(q))return false;
              open(ctx,{edge,event});
              return true;
            }
          }
        };
      }
    });
  const inside=H.page(item,'lining',H.paper);
  const identity=H.page(item,'identity',{stampable:true});
  function edgeAt(p,{scale,angle}){
    const r=item.straighten*Math.PI/180;
    const across=(dx,dy)=>dx*Math.cos(r)-dy*Math.sin(r);
    const width=item.crop[0];
    const offset=across(p.x-item.w/2,p.y-item.h/2);
    if(width/2-offset>Math.min(width*.24,Math.max(width*.16,26/scale)))return null;
    const grip=(width/2+offset)*scale;
    let start;
    return {
      grip,
      opening(q){
        const x=p.x-q.x,y=p.y-q.y;
        start=across(x,y)*scale;
        return start>Math.abs(x*Math.sin(r)+y*Math.cos(r))*scale;
      },
      travel(e){
        this.first??={x:e.clientX,y:e.clientY};
        return start+(this.first.x-e.clientX)*Math.cos(angle-r)+(this.first.y-e.clientY)*Math.sin(angle-r);
      }
    };
  }

  function open(ctx,gesture){
    const href=ctx.link('profile');
    const now=new Date();
    const date=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(now);
    const view=ctx.show('passport',`
      <div class="pass-book">
        <article class="pass-record">
          <div class="pass-head"><span>护照</span><span>Passport</span></div>
          <h2 id="title">Profile</h2>
          <dl>
            <dt>姓名 · Name</dt><dd>Tingxu Chen</dd>
            <dt>创作名 · Alias</dt><dd>Rainey Misty</dd>
          </dl>
          <a class="go" href="${href}">翻阅个人档案</a>
          <span class="pass-number" aria-hidden="true">— &nbsp; 01 &nbsp; —</span>
        </article>
        <div class="pass-leaf">
          <figure aria-hidden="true"></figure>
          <button type="button" class="pass-lining" aria-label="合上护照">
            <span class="pass-brand">RaineyMisty &amp; Co.</span>
            <span class="pass-mountain"></span>
            <span class="pass-entry" aria-hidden="true">
              <img src="art/mark.svg" width="50" height="50" alt="">
              <span>Hall · Entry<time>${date}</time></span>
            </span>
            <span class="pass-fold">合上护照 &nbsp;→</span>
          </button>
        </div>
      </div>`);
    const {viewer,signal}=view;
    const book=view.root.querySelector('.pass-book');
    book.querySelector('time').textContent=date;
    const leaf=book.querySelector('.pass-leaf');
    const coverWidth=leaf.querySelector('canvas').width/2;
    const lining=book.querySelector('.pass-lining');
    const record=book.querySelector('.pass-record');
    const options={signal};
    H.pageTools(view,ctx,[
      {node:lining,surface:()=>inside,w:305,h:405},
      {node:record,surface:()=>identity,w:305,h:405}
    ]);
    let frame,drag,width,height,span,lift=0,turn=0;
    const turnAt=x=>Math.acos(1-2*unit(x/2))/Math.PI;

    function measure(){
      width=viewer.clientWidth;
      height=viewer.clientHeight;
      span=book.offsetWidth/2;
      paint(lift,turn);
    }
    // The preview straightens the original illustration. Undo that angle at the desk.
    // The cover can turn on the desk before the book moves into reading position.
    function paint(heightFraction,angleFraction){
      lift=heightFraction;
      turn=angleFraction;
      const origin=ctx.origin();
      const rotation=origin.angle-item.straighten*Math.PI/180;
      const angle=Math.atan2(Math.sin(rotation),Math.cos(rotation));
      const startWidth=coverWidth*origin.scale;
      const x=(origin.x-width/2-span/2)*(1-lift);
      const y=(origin.y-height/2)*(1-lift);
      book.style.transform=`translate(${x}px,${y}px) rotate(${angle*(1-lift)}rad) scale(${1+(startWidth/span-1)*(1-lift)})`;
      leaf.style.transform=`rotateY(${-180*turn}deg)`;
      viewer.style.setProperty('--lift',lift);
      book.style.setProperty('--shade', Math.sin(turn*Math.PI));
      // Leave the visible stack of paper on the desk side of the hinge.
      leaf.style.setProperty('--page-edge',unit(turn*8));
      record.style.visibility=turn===0?'hidden':'visible';
      record.inert=turn<.52;
      lining.tabIndex=turn<.52?-1:0;
    }
    function release(){
      cancelAnimationFrame(frame);
      delete viewer.dataset.fold;
      viewer.style.removeProperty('--lift');
    }
    function settle(target){
      cancelAnimationFrame(frame);
      drag=null;
      const startLift=lift,startTurn=turn;
      const distance=Math.max(Math.abs(target-startLift),Math.abs(target-startTurn));
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sqrt(distance)*(target?490:340);
      const start=performance.now();
      viewer.dataset.fold=target?'opening':'closing';
      function step(time){
        const t=duration?unit((time-start)/duration):1;
        const rise=target?1-(1-t)**3:smooth(unit((t-.14)/.86));
        const flip=target?smooth(t):smooth(unit(t/.9));
        paint(startLift+(target-startLift)*rise,startTurn+(target-startTurn)*flip);
        if(t<1)frame=requestAnimationFrame(step);
        else if(target)viewer.dataset.fold='open';
        else {
          release();
          requestAnimationFrame(()=>viewer.close());
        }
      }
      step(start);
    }
    function close(){
      if(viewer.dataset.fold!=='closing')settle(0);
    }
    function begin(e,edge){
      cancelAnimationFrame(frame);
      drag={id:e.pointerId,x:e.clientX,edge,from:turn,at:e.timeStamp,record:record.contains(e.target),
        grip:edge?edge.grip:H.clamp(width/2-e.clientX,span*.65,span)};
      book.setPointerCapture(e.pointerId);
    }
    function follow(e){
      if(drag?.id!==e.pointerId)return;
      const {edge,grip,x,from}=drag;
      const travel=edge?edge.travel(e):e.clientX-x;
      if(!edge && Math.abs(travel)<(e.pointerType==='touch'?9:4) && !drag.moved)return;
      drag.moved=true;
      drag.travel=travel;
      viewer.dataset.fold='dragging';
      // Keep the grabbed point under the pointer. Reversing direction unwinds the same turn.
      const offset=(edge?1:-1)*travel/grip;
      paint(lift,turnAt(1-Math.cos(from*Math.PI)+offset));
    }
    function finish(e){
      if(drag?.id!==e.pointerId)return;
      follow(e);
      const {travel=0,grip,at,edge,moved}=drag;
      const swipe=travel>grip*.32 && travel/Math.max(1,e.timeStamp-at)>.6;
      const commit=(!moved && !drag.record) || travel>grip*.55 || swipe;
      settle(edge?Number(commit):Number(!commit));
    }
    function cancel(e){
      if(drag?.id===e.pointerId)settle(drag.edge?0:1);
    }
    book.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || drag || turn<.52 || viewer.dataset.fold==='closing')return;
      if(e.target.closest('a,.ink-layer'))return;
      // A tap on the right page keeps it open. A swipe across either page closes it.
      begin(e);
    },options);
    book.addEventListener('pointermove',follow,options);
    book.addEventListener('pointerup',finish,options);
    book.addEventListener('pointercancel',cancel,options);
    book.addEventListener('lostpointercapture',cancel,options);
    lining.addEventListener('click',e=>{ if(!e.detail)close(); },options);
    signal.addEventListener('abort',release);
    window.addEventListener('resize',measure,options);
    view.onClose(close);
    measure();
    if(gesture){
      begin(gesture.event,gesture.edge);
      follow(gesture.event);
    } else settle(1);
  }
})();
