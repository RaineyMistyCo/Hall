(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  cut('card','名片 · 联系方式',462,274,652,384,
    'M484 282 Q484 275 491 275 L1104 295 Q1113 295 1112 303 L1103 649 Q1103 657 1095 656 L470 637 Q462 637 463 629 Z',
    {
      properties:H.sheet,straighten:-1.8,crop:[644,370],detail:1.65,priority:1,shortcut:'contact',
      interact(p,ctx){return {tap:()=>ctx.show('calling',`
        <div class="card-back">
          <div class="kicker">RaineyMisty &amp; Co.</div>
          <h2 id="title">Tingxu Chen</h2>
          <a class="email" href="mailto:tic128@pitt.edu">tic128@pitt.edu</a>
          <div class="contact-row">
            <a href="https://github.com/RaineyMisty">GitHub</a>
            <a href="https://www.linkedin.com/in/tingxu-chen-cs/">LinkedIn</a>
            <a href="Tingxu-Chen.vcf" download>保存联系人</a>
          </div>
        </div> `)};}
    });
})();
