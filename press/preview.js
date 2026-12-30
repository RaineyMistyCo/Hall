// One continuous sheet. The proof borrows the real paper but never mounts
// a desk, an inventory, an interaction or a visitor's saved marks.
(() => {
  'use strict';
  function box(parent,tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    parent.append(el);
    return el;
  }
  function fold(frame,proof,mode){
    frame.style.background=mode==='type'?'white':Hall.stock.background('plain');
    frame.classList.toggle('fold-paper',mode==='base'||!mode);
    if(!mode||mode==='type'){
      const host=box(frame,'div','fold');
      const shadow=host.attachShadow({mode:'open'});
      shadow.innerHTML=proof.markup;
      box(shadow,'style','',proof.css);
    }
  }
  function surface(canvas,width,height,scale){
    canvas.width=width*scale;canvas.height=height*scale;
    const c=canvas.getContext('2d');
    c.scale(scale,scale);
    c.imageSmoothingQuality='high';
    return c;
  }
  async function place(button,page,run){
    const proof=run.proof(page.id);
    button.proof=proof;
    const fragments=run.fragments(page.id);
    const width=page.width,height=proof.previewHeight;
    const types=fragments.length?fragments.map(f=>f.paper.stock||'plain'):['plain'];
    button.dataset.stock=[...new Set(types)].map(Hall.stock.name).join(' / ');
    const patterns=fragments.map(f=>f.paper.pattern?.name).filter(Boolean);
    if(patterns.length)button.dataset.pattern=[...new Set(patterns)].join(' / ');
    const paper=fragments.length===1&&fragments[0].paper;
    const trimToStock=paper&&paper.width===width&&paper.height===height&&
      fragments[0].layer.target[2]===width&&fragments[0].layer.target[3]===height;
    const [w,h]=(trimToStock&&paper.crop)||[width,height];
    button.style.width=w+'px';button.style.height=h+'px';
    const trim=box(button,'div','trim');
    const frame=box(trim,'div','face');
    Object.assign(frame.style,{width:width+'px',height:height+'px'});
    if(trimToStock&&paper.straighten)frame.style.rotate=paper.straighten+'deg';
    let separate,active='';
    // Avoid keeping three large book spreads and both charts at print
    // resolution on the overview. Reading and comparison always use the plate.
    const scale=!run.archived&&width>700?1:PressPrinter.scale;
    if(page.responsive)fold(frame,proof,'');
    else{
      if(!fragments.length)frame.style.background=Hall.stock.background('plain');
      separate=await run.draw(surface(box(frame,'canvas','finished'),width,height,scale),page.id,fragments);
      if(scale!==PressPrinter.scale)button.detail=canvas=>{
        separate(surface(canvas,width,height,PressPrinter.scale),active);
      };
    }
    // Mount only the requested proof. Keep the complete face off the sheet
    // until the reader returns, and reuse its exact trim and page transform.
    button.showLayer=mode=>{
      if(mode===active)return;
      active=mode;
      if(!mode){trim.replaceChildren(frame);return;}
      const isolated=frame.cloneNode(false);
      if(page.responsive)fold(isolated,proof,mode);
      else{
        isolated.style.background='';
        separate(surface(box(isolated,'canvas',mode==='blank'?'bare':mode),width,height,scale),mode);
      }
      trim.replaceChildren(isolated);
    };
    const regions=fragments.length?fragments.flatMap(({layer})=>proof.regions.map(({rect,role})=>
      ({rect:layer.clip(rect),role}))):proof.regions;
    for(const {rect,role} of regions){
      if(!rect||!role)continue;
      const [x,y,w,h]=rect;
      const tag=box(frame,'i',role==='link'?'area link':'area');
      Object.assign(tag.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    }
    if(proof.issues.length)throw Error(proof.issues.join(' · '));
  }
  // Imposition is code too. New or unassigned pieces stay on the sheet.
  const columns=[
    [['card.front'],['card.back'],['passport.visas','passport.identity'],['guide.cover']],
    [['guide.inside'],['postcards.train.back','postcards.lake.back'],['postcards.mill.back',['ticket.front','ticket.back']],['note.front','note.back']],
    [['map.front'],['map.back'],['ink.label']],
    [['book.bird'],['book.lines'],['book.grid']]
  ];
  async function arrange(book,previous){
    const root=document.createDocumentFragment(),pending=[],errors=[];
    const run=new ProofRun(book,previous);
    const pages=new Map(run.pages);
    const old=new Map([...document.querySelectorAll('#prints .piece')].map(b=>[b.dataset.print,b]));
    const copies=[];
    let n=0;
    function mount(parent,id){
      if(Array.isArray(id)){
        const stack=box(parent,'div','stack');
        id.forEach(k=>mount(stack,k));
        return;
      }
      const page=pages.get(id);
      if(!page)return;
      pages.delete(id);
      const b=box(parent,'button','piece');
      b.dataset.print=id;
      b.setAttribute('aria-label',page.title);
      b.title=page.title;
      const label=String(++n).padStart(2,'0')+'　'+page.title;
      b.dataset.label=label;
      const existing=old.get(id);
      if(existing&&!page.responsive&&!existing.classList.contains('error')&&run.unchanged(id)){
        copies.push(()=>{existing.dataset.label=label;b.replaceWith(existing);});
      }else pending.push(place(b,page,run).catch(error=>{
        b.classList.add('error');b.title=page.title+' · '+error.message;
        if(!b.children.length){
          b.style.width=page.width+'px';b.style.height=page.height+'px';
          b.textContent=page.title;
        }
        errors.push(b.title);
      }));
    }
    for(const column of columns){
      const strip=box(root,'div','column');
      for(const row of column){
        const line=box(strip,'div','line');
        row.forEach(id=>mount(line,id));
      }
    }
    if(pages.size){
      const rest=box(root,'div','extras');
      for(const id of pages.keys())mount(rest,id);
    }
    await Promise.all(pending);
    // The individual proofs now own their original transparent ink until
    // replaced. Drop the run's cache without clearing those live canvases.
    run.inks.clear();
    copies.forEach(copy=>copy());
    document.getElementById('prints').replaceChildren(root);
    document.getElementById('count').textContent='PRESS PROOF　·　'+n+' 版';
    return errors;
  }
  window.PressProof=arrange;
  window.PressSample=async(pages,id)=>{
    const run=new ProofRun({pages},null,true);
    const sample=document.createElement('div');
    sample.className='sample';
    try{
      const page=run.pages.get(id);
      if(!page)throw Error('没有对应的旧版');
      // These pieces predate editable plates. Use the whole archived face
      // without applying any of today's paper, artwork or type to it.
      if(page.snapshot){
        const face=box(sample,'img','trim');
        face.alt=page.description;
        face.src=page.snapshot;
        face.width=page.width;face.height=page.height;
        await face.decode().catch(()=>{throw Error('旧书桌样张未载入');});
        sample.style.width=page.width+'px';sample.style.height=page.height+'px';
        sample.proof={imprint:page};
        return sample;
      }
      await place(sample,page,run);
      return sample;
    }finally{await run.dispose();}
  };
})();
