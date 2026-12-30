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
  async function picture(page,proof,frame,run,fragments){
    if(!fragments.length)frame.style.background=Hall.stock.background('plain');
    if(page.responsive){
      // The foldout remains live HTML, even when the other inks are rasterized.
      const host=box(frame,'div','fold');
      const shadow=host.attachShadow({mode:'open'});
      shadow.innerHTML=proof.markup;
      box(shadow,'style','',proof.css);
      return;
    }
    const canvas=box(frame,'canvas','');
    canvas.width=page.width*PressPrinter.scale;canvas.height=page.height*PressPrinter.scale;
    const c=canvas.getContext('2d');
    c.scale(PressPrinter.scale,PressPrinter.scale);
    await run.draw(c,page.id,fragments);
  }
  async function place(button,page,run){
    const proof=run.proof(page.id);
    button.proof=proof;
    const fragments=run.fragments(page.id);
    const width=page.width,height=proof.previewHeight;
    const types=fragments.length?fragments.map(f=>f.paper.stock||'plain'):['plain'];
    button.dataset.stock=[...new Set(types)].map(Hall.stock.name).join(' / ');
    // White proof uses the same inverse placements and trim, without any
    // illustration, plate, finishing, reader mark or dependency on the PNG.
    button.showBlank=()=>{
      if(!fragments.length||frame.querySelector('.bare'))return;
      const canvas=box(frame,'canvas','bare');
      canvas.width=width*2;canvas.height=height*2;
      const c=canvas.getContext('2d');c.scale(2,2);
      fragments.forEach((fragment,i)=>{
        const {paper}=fragment;
        ProofRun.project(c,fragment,fragments.length>1,()=>Hall.stock.paint(c,types[i],paper.width,paper.height));
      });
    };
    const paper=fragments.length===1&&fragments[0].paper;
    const trimToStock=paper&&paper.width===width&&paper.height===height&&
      fragments[0].layer.target[2]===width&&fragments[0].layer.target[3]===height;
    const [w,h]=(trimToStock&&paper.crop)||[width,height];
    button.style.width=w+'px';button.style.height=h+'px';
    const trim=box(button,'div','trim');
    const frame=box(trim,'div','face');
    Object.assign(frame.style,{width:width+'px',height:height+'px'});
    if(trimToStock&&paper.straighten)frame.style.rotate=paper.straighten+'deg';
    await picture(page,proof,frame,run,fragments);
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
    [['card.front'],['card.back']],
    [['passport.visas','passport.identity'],['guide.inside']],
    [['postcards.train.back','postcards.lake.back'],['postcards.mill.back',['ticket.front','ticket.back']]]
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
    try{await Promise.all(pending);}finally{await run.dispose();}
    copies.forEach(copy=>copy());
    document.getElementById('prints').replaceChildren(root);
    document.getElementById('count').textContent='PRESS PROOF　·　'+n+' 版';
    return errors;
  }
  window.PressProof=arrange;
  window.PressSample=async(pages,id)=>{
    const run=new ProofRun({pages});
    const sample=document.createElement('div');
    sample.className='sample';
    try{
      const page=run.pages.get(id);
      if(!page)throw Error('没有对应的旧版');
      await place(sample,page,run);
      return sample;
    }finally{await run.dispose();}
  };
})();
