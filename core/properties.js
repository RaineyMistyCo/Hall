(() => {
  'use strict';
  const portable={movable:true,rotatable:true,storable:true};
  const paper={stampable:true,writable:true,erasable:true};
  Hall.portable=portable;
  Hall.paper=paper;
  Hall.sheet={...portable,...paper,flat:true,absorbent:true};
})();
