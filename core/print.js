// The entity owns the stock and declares the placements on each face.
// Resolve the same declaration against either a live proof or published files.
(() => {
  'use strict';
  const H=window.Hall;
  const published=new Map();
  H.page=id=>{
    if(!published.has(id)){
      if(!Object.hasOwn(H.printPages||{},id))throw Error('Missing page: '+id);
      const page=new H.Page(id,H.printPages[id]);
      if(!page.file&&page.html===undefined)throw Error('Missing print: '+id);
      published.set(id,page);
    }
    return published.get(id);
  };

  H.linkAt=(links,{x,y})=>links?.find(({rect:[u,v,w,h]})=>x>=u&&x<=u+w&&y>=v&&y<=v+h);

  const papers=new Map();
  function placement(spec){
    const {page,source,target}=typeof spec==='string'?{page:spec}:spec;
    if(!page||typeof page!=='string')throw Error('Missing page ID');
    return Object.freeze({page,source:source&&Object.freeze([...source]),target:target&&Object.freeze([...target])});
  }
  class Paper {
    constructor({width,height,path,assets={},ready,stock,pattern,draw,finish,crop,straighten,pages=[]}){
      if(![width,height].every(n=>Number.isFinite(n)&&n>0)||!path||typeof draw!=='function')
        throw Error('Invalid paper');
      Object.assign(this,{width,height,path,ready,stock,pattern,draw,finish,crop,straighten});
      this.assets=Object.freeze({...assets});
      this.pages=Object.freeze(pages.map(placement));
      Object.freeze(this);
    }
    // Index the declarations for proofing without loading any desk assets.
    static define(spec){
      const paper=new Paper(spec);
      for(const {page} of paper.pages){
        if(!papers.has(page))papers.set(page,new Set());
        papers.get(page).add(paper);
      }
      return paper;
    }
    static forPage(id){return Array.from(papers.get(id)??[]);}

    blank(c){
      if(this.stock)H.stock.paint(c,this.stock,this.width,this.height);
      if(this.pattern){
        c.save();
        try{this.pattern.draw(c,this.width,this.height);}finally{c.restore();}
      }
    }

    print(resolve=H.page){
      const layers=this.pages.map(spec=>{
        const page=resolve(spec.page);
        if(page?.id!==spec.page)throw Error('Missing page: '+spec.page);
        return page.place(spec,this);
      });
      const assets={...this.assets};
      for(const {page} of layers){
        if(page.file)assets['page:'+page.id]=page.file;
      }
      // Paint back to front, hit-test front to back. Path clipping is owned by
      // the sprite (or proof) so irregular paper edges are only clipped once.
      const links=Object.freeze(layers.slice().reverse().flatMap(layer=>layer.links));
      const background=(c,art)=>{
        this.blank(c);
        c.save();
        try{this.draw(c,art,resolve);}finally{c.restore();}
      };
      const lettering=(c,ink)=>{
        for(const layer of layers)layer.draw(c,ink(layer.page.id));
      };
      const paint=(c,art,ink=id=>art['page:'+id])=>{
        background(c,art);
        lettering(c,ink);
        this.finish?.(c);
      };
      return {
        path:this.path,crop:this.crop,straighten:this.straighten,assets,background,lettering,paint,layers:Object.freeze(layers),
        description:[...new Set(layers.map(l=>l.page.description).filter(Boolean))].join(' · '),
        links,linkAt:point=>H.linkAt(links,point)
      };
    }
  }
  H.Paper=Paper;
})();
