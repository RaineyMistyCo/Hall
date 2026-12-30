(() => {
  'use strict';
  Hall.defineMaterial('paper',{
    impression:'stamp',rate:.15,absorbed:'blot',
    pickup(level){
      const share=level*.55;
      return level-share<.05?level:share;
    }
  });
})();
