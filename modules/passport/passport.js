(() => {
  'use strict';
  const H=window.Hall;
  const unit=n=>H.clamp(n,0,1);
  const smooth=n=>n*n*(3-2*n);

  H.openPassport=({desk,viewer,open,href})=>{
    const now=new Date();
    const date=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(now);
    open('passport',`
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
      </div>`,desk.find('passport'));
    const book=viewer.querySelector('.pass-book');
    const leaf=book.querySelector('.pass-leaf');
    const coverWidth=leaf.querySelector('canvas').width/2;
    const lining=book.querySelector('.pass-lining');
    const record=book.querySelector('.pass-record');
    const events=new AbortController();
    const options={signal:events.signal};
    let frame,drag,width,height,span,progress=0;
    const hinge=.32;

    function measure(){
      width=viewer.clientWidth;
      height=viewer.clientHeight;
      span=book.offsetWidth/2;
      paint(progress);
    }
    // The preview straightens the original illustration. Undo that angle at the desk.
    // The first part of the motion lifts the whole book, then only the cover hinges.
    function paint(p){
      progress=p;
      const lift=smooth(unit(p/hinge));
      const turn=unit((p-hinge)/(1-hinge));
      const item=desk.find('passport');
      const scale=desk.layout.scale;
      const rotation=item.angle-item.straighten*Math.PI/180;
      const angle=Math.atan2(Math.sin(rotation),Math.cos(rotation));
      const startWidth=coverWidth*scale*item.size;
      const x=(item.x*scale-width/2-span/2)*(1-lift);
      const y=(item.y*scale-height/2)*(1-lift);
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
      events.abort();
      delete viewer.dataset.fold;
      viewer.style.removeProperty('--lift');
      desk.lift(null);
    }
    function settle(target){
      cancelAnimationFrame(frame);
      drag=null;
      const from=progress;
      const duration=desk.reduced.matches?0:Math.abs(target-from)*(target?830:680);
      const start=performance.now();
      viewer.dataset.fold=target?'opening':'closing';
      function step(time){
        const t=duration?unit((time-start)/duration):1;
        paint(from+(target-from)*smooth(t));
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
    // The desk opens on pointerup. A touch browser can then synthesize a click
    // on the newly exposed backdrop or link, without a press inside this dialog.
    let pressedHere=false;
    viewer.addEventListener('pointerdown',()=>{pressedHere=true;},{...options,capture:true});
    viewer.addEventListener('click',e=>{
      if(!pressedHere && e.detail){
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },{...options,capture:true});
    lining.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || drag || progress<.68 || viewer.dataset.fold==='closing')return;
      cancelAnimationFrame(frame);
      drag={id:e.pointerId,x:e.clientX};
      book.setPointerCapture(e.pointerId);
    });
    book.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)<5 && !drag.moved)return;
      drag.moved=true;
      viewer.dataset.fold='dragging';
      if(desk.reduced.matches)return;
      // Convert the projected position of the outer edge to its hinge angle.
      const turn=Math.acos(2*unit(dx/(2*span))-1)/Math.PI;
      paint(hinge+(1-hinge)*turn);
    });
    book.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      settle(!drag.moved || e.clientX-drag.x>span*.52 ? 0 : 1);
    });
    book.addEventListener('lostpointercapture',e=>{
      if(drag?.id===e.pointerId)settle(1);
    });
    lining.addEventListener('click',e=>{ if(!e.detail)close(); });
    viewer.addEventListener('close',()=>{ if(!viewer.open)release(); },options);
    window.addEventListener('resize',measure,options);
    desk.lift('passport');
    measure();
    settle(1);
    return close;
  };
})();
