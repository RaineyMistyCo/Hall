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
  async function picture(page,proof,frame){
    if(page.responsive){
      // The foldout remains live HTML, even when the other inks are rasterized.
      const host=box(frame,'div','fold');
      const shadow=host.attachShadow({mode:'open'});
      shadow.innerHTML=proof.markup;
      box(shadow,'style','',proof.css);
      return;
    }
    const plate=Hall.print(page.id);
    const ink=await PressPrinter.raster(proof);
    const canvas=box(frame,'canvas','');
    canvas.width=ink.width;canvas.height=ink.height;
    const c=canvas.getContext('2d');
    c.scale(PressPrinter.scale,PressPrinter.scale);
    await Hall.proof(page.id,c,ink);
    ink.width=ink.height=0;
    if(plate.straighten)frame.style.rotate=plate.straighten+'deg';
  }
  async function place(button,page,book){
    const proof=PressPrinter.layout(page,book);
    const plate=Hall.print(page.id);
    const width=page.width,height=proof.previewHeight;
    const [w,h]=plate?.crop||[width,height];
    button.style.width=w+'px';button.style.height=h+'px';
    const trim=box(button,'div','trim');
    const frame=box(trim,'div','face');
    Object.assign(frame.style,{width:width+'px',height:height+'px'});
    await picture(page,proof,frame);
    for(const {rect,role} of proof.regions){
      if(!role)continue;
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
    const pages=new Map(book.pages.map(p=>[p.id,p]));
    const old=new Map([...document.querySelectorAll('.piece')].map(b=>[b.dataset.print,b]));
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
      const last=previous?.pages.find(p=>p.id===id);
      const existing=old.get(id);
      if(last&&existing&&!existing.classList.contains('error')&&book.style===previous.style&&
        book.layouts[page.layout]===previous.layouts[page.layout]&&
        JSON.stringify(book.shared)===JSON.stringify(previous.shared)&&JSON.stringify(page)===JSON.stringify(last)){
        copies.push(()=>{existing.dataset.label=label;b.replaceWith(existing);});
      }else pending.push(place(b,page,book).catch(error=>{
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
    copies.forEach(copy=>copy());
    document.getElementById('prints').replaceChildren(root);
    document.getElementById('count').textContent='PRESS PROOF　·　'+n+' 版';
    return errors;
  }
  window.PressProof=arrange;
})();
