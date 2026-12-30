// One proof run uses one revision of the manuscripts. Resolve every layer of
// a physical sheet from this run, including its neighbours on the same paper.
(() => {
  'use strict';
  const H=window.Hall;
  class ProofRun {
    constructor(book,previous,archived=false){
      this.archived=archived;
      this.previous=previous;
      this.pages=new Map(book.pages.map(p=>[p.id,p]));
      this.proofs=new Map();
      this.inks=new Map();
      this.faces=new Map();
    }
    unchanged(id){
      const {previous}=this;
      if(!previous)return false;
      const ids=new Set([id]);
      for(const paper of H.Paper.forPage(id))for(const spec of paper.pages)ids.add(spec.page);
      for(const key of ids){
        const p=this.pages.get(key),last=previous.pages.find(p=>p.id===key);
        if(!p||!last||JSON.stringify(p)!==JSON.stringify(last))return false;
      }
      return true;
    }
    proof(id){
      if(!this.proofs.has(id)){
        const manuscript=this.pages.get(id);
        if(!manuscript)throw Error('缺少版面 '+id);
        // A finished bitmap must never be re-typeset from the current copy.
        const proof=manuscript.file?
          {imprint:manuscript,previewHeight:manuscript.height,issues:[],regions:[]}:
          PressPrinter.layout(manuscript,{archived:this.archived});
        this.proofs.set(id,{...proof,page:new H.Page(id,proof.imprint)});
      }
      return this.proofs.get(id);
    }
    ink(id){
      const file=this.pages.get(id)?.file;
      if(file){
        const image=new Image();
        image.src=file;
        return image.decode().then(()=>image);
      }
      if(!this.inks.has(id))this.inks.set(id,PressPrinter.raster(this.proof(id)));
      return this.inks.get(id);
    }
    async dispose(){
      for(const result of await Promise.allSettled(this.inks.values())){
        if(result.status==='fulfilled')result.value.width=result.value.height=0;
      }
      this.inks.clear();
    }
    face(paper){
      if(!this.faces.has(paper)){
        const print=paper.print(id=>this.proof(id).page);
        this.faces.set(paper,print);
      }
      return this.faces.get(paper);
    }
    fragments(id){
      return H.Paper.forPage(id).flatMap(paper=>{
        const face=this.face(paper);
        return face.layers.filter(layer=>layer.page.id===id).map(layer=>({paper,face,layer}));
      });
    }
    static project(c,{paper,layer},split,paint){
      const [x,y,w,h]=layer.source,[u,v,a,b]=layer.target;
      c.save();
      try{
        c.beginPath();c.rect(x,y,w,h);c.clip();
        if(split)c.clearRect(x,y,w,h);
        c.translate(x,y);c.scale(w/a,h/b);c.translate(-u,-v);
        c.clip(paper.path,'evenodd');
        paint();
      }finally{c.restore();}
    }
    async draw(c,id,fragments){
      const page=this.proof(id).page;
      c.imageSmoothingQuality='high';
      if(!fragments.length){
        // An unbound manuscript is already proofable before it has a PNG or stock.
        const ink=await this.ink(id);
        c.drawImage(ink,0,0,page.width,page.height);
        return (ctx,mode)=>{
          if(!mode)return ctx.drawImage(ink,0,0,page.width,page.height);
          if(mode==='type'){
            ctx.fillStyle='#fff';ctx.fillRect(0,0,page.width,page.height);
            ctx.drawImage(ink,0,0,page.width,page.height);
          }else H.stock.paint(ctx,'plain',page.width,page.height);
        };
      }
      // Proofs and red marks stay in page space, even across a binding. Paint
      // each real face through the inverse placement, trimmed to its fragment.
      const passes=[];
      for(const fragment of fragments){
        const {paper,face}=fragment;
        const [art,,images]=await Promise.all([H.loadArt(paper.assets),paper.ready,
          Promise.all(face.layers.map(async l=>[l.page.id,await this.ink(l.page.id)]))]);
        const inks=new Map(images);
        const project=(ctx,paint)=>ProofRun.project(ctx,fragment,fragments.length>1,paint);
        const pass=(ctx,mode)=>project(ctx,()=>{
          if(!mode)return face.paint(ctx,art,key=>inks.get(key));
          if(mode==='blank')return paper.blank(ctx);
          if(mode==='base')return face.background(ctx,art);
          // The same transparent ink as the finished proof. No stock,
          // previously painted artwork, decoration or finishing pass.
          ctx.fillStyle='#fff';ctx.fillRect(0,0,paper.width,paper.height);
          face.lettering(ctx,key=>inks.get(key));
        });
        pass(c);
        passes.push(pass);
      }
      return (ctx,mode)=>passes.forEach(paint=>paint(ctx,mode));
    }
  }
  window.ProofRun=ProofRun;
})();
