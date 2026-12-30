// Typesetting and read-only proof boundaries, without a DOM or print run.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
require('../publishing/typeset.js');
const {compose,readLetter}=PressTypeset;

const page=id=>({id,source:id+'.md',style:id+'.css',width:266,height:343,
  layout:'letter',site:'World',content:'原稿 '+id,css:''});
const book={
  pages:[page('east'),page('west')],
  style:'.plate p { color: tan; }',layouts:{letter:'.plate p { color: navy; }'}
};
const [east,west]=book.pages;
const previous=compose(west,book);
east.content='# 渡口\r\n夜色\r\n将至\\\r\n风起  \r\n潮生\r\n\r\n*落款*\r\n\r\n[往下读](world)';
assert.deepEqual(readLetter(east),{
  title:'渡口',body:['夜色 将至\n风起\n潮生','*落款*'],go:'往下读',target:'world'
});
assert.deepEqual(readLetter(west),{title:'',body:[west.content],go:'',target:''});
assert.equal(compose(east,book).css,previous.css);
const typeset=compose(east,book).html;
assert.match(typeset,/渡口/);
assert.match(typeset,/data-to="world"/);
assert.ok(!typeset.includes(west.content));
east.css='.plate p { color: teal; }';
assert.deepEqual(compose(west,book),previous);
book.layouts.letter='.plate p { color: brown; }';
const shared=[book.style,book.layouts.letter].join('\n');
assert.equal(compose(east,book).css,shared+'\n'+east.css);
assert.equal(compose(west,book).css,shared);
assert.equal(compose(east,book).html,typeset);
assert.equal(compose(west,book).html,previous.html);

const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
for(const file of ['press/index.html','press/studio.js','press/preview.js']){
  const source=read(file);
  assert.doesNotMatch(source,/<\s*(?:input|textarea)\b|["'\x60](?:input|textarea)["'\x60]|\bcontenteditable\b/i,file+' has editable fields');
  assert.doesNotMatch(source,/\b(?:localStorage|PressSave|POST)\b/i,file+' can persist edits');
}

const home=read('index.html');
assert.match(home,/src=["']publishing\/imprints\.js/);
assert.doesNotMatch(home,/(?:src|href|action)=["'][^"']*\bpress(?:\/|["'?#])|publishing\/(?:catalog|typeset|printer)\.js/i);
console.log('Studio OK: letter fields, layout precedence, read-only proofs and desk isolation.');
