// Hall Press · a629ee9a7610f67a · c6cc081fc943132a
Hall.publisher = "RaineyMisty & Co.";
Hall.printPages = {
  "card.front": {
    "width": 652,
    "height": 384,
    "links": [],
    "description": "RaineyMisty & Co. · Tingxu Chen",
    "data": {},
    "file": "publishing/prints/card.front.fd006419abac980c.png"
  },
  "card.back": {
    "width": 652,
    "height": 384,
    "links": [
      {
        "rect": [
          194.09,
          185.91,
          262.15,
          65.15
        ],
        "label": "tic128@pitt.edu",
        "href": "mailto:tic128@pitt.edu"
      },
      {
        "rect": [
          59.7,
          258.21,
          139.8,
          50.33
        ],
        "label": "GitHub",
        "href": "https://github.com/RaineyMisty"
      },
      {
        "rect": [
          221.41,
          263.3,
          159.23,
          50.94
        ],
        "label": "LinkedIn",
        "href": "https://www.linkedin.com/in/tingxu-chen-cs/"
      },
      {
        "rect": [
          402.54,
          268.99,
          183.64,
          51.7
        ],
        "label": "保存联系人",
        "href": "Tingxu-Chen.vcf",
        "download": true
      }
    ],
    "description": "Tingxu Chen · tic128@pitt.edu · GitHub · LinkedIn · 保存联系人",
    "data": {
      "name": "Tingxu Chen",
      "company": "RaineyMisty & Co.",
      "links": [
        {
          "label": "tic128@pitt.edu",
          "href": "mailto:tic128@pitt.edu"
        },
        {
          "label": "GitHub",
          "href": "https://github.com/RaineyMisty"
        },
        {
          "label": "LinkedIn",
          "href": "https://www.linkedin.com/in/tingxu-chen-cs/"
        },
        {
          "label": "保存联系人",
          "href": "Tingxu-Chen.vcf",
          "download": true
        }
      ]
    },
    "file": "publishing/prints/card.back.a4b346aa57e79210.png"
  },
  "guide.inside": {
    "width": 688,
    "height": 534,
    "links": [
      {
        "rect": [
          377,
          59,
          279,
          55
        ],
        "label": "Profile个人档案护照 ↗",
        "to": "profile"
      },
      {
        "rect": [
          377,
          114,
          279,
          55
        ],
        "label": "Museum私人馆藏山城列车 ↗",
        "to": "museum"
      },
      {
        "rect": [
          377,
          169,
          279,
          55
        ],
        "label": "World万象之书雾中湖 ↗",
        "to": "world"
      },
      {
        "rect": [
          377,
          224,
          279,
          55
        ],
        "label": "Guest风车岛风车明信片 ↗",
        "to": "guest"
      },
      {
        "rect": [
          377,
          279,
          279,
          55
        ],
        "label": "Play游戏室车票 ↗",
        "to": "play"
      },
      {
        "rect": [
          377,
          334,
          279,
          55
        ],
        "label": "Contact写一封信名片 ↗",
        "to": "contact"
      }
    ],
    "description": "书桌导览",
    "data": {
      "title": "书桌导览"
    },
    "html": "<article class=\"itinerary\">\n      <section><small data-role=\"series\">RAINEYMISTY &amp; CO.</small>\n        <h2 data-role=\"title\" id=\"title\">书桌导览</h2>\n        <div data-role=\"body\"><p>初次来访，可以先翻开护照。想保存联系方式，就把名片翻过来。</p><p>拖动物件，给自己腾块空地。双指可以转动物件，鼠标滚轮也可以。</p><p>拿起铅笔，在纸上写几笔。点空桌面放下。收拾好以后，打开抽屉就能保存布局。</p></div>\n        <i data-role=\"signature\">请随意翻阅。</i>\n      </section>\n      <nav aria-label=\"群岛索引\"><small data-role=\"subtitle\">ISLAND INDEX</small><a data-role=\"link\" data-site=\"profile\">\n      <em>Profile</em><span>个人档案</span><small>护照 ↗</small></a><a data-role=\"link\" data-site=\"museum\">\n      <em>Museum</em><span>私人馆藏</span><small>山城列车 ↗</small></a><a data-role=\"link\" data-site=\"world\">\n      <em>World</em><span>万象之书</span><small>雾中湖 ↗</small></a><a data-role=\"link\" data-site=\"guest\">\n      <em>Guest</em><span>风车岛</span><small>风车明信片 ↗</small></a><a data-role=\"link\" data-site=\"play\">\n      <em>Play</em><span>游戏室</span><small>车票 ↗</small></a><a data-role=\"link\" data-site=\"contact\">\n      <em>Contact</em><span>写一封信</span><small>名片 ↗</small></a></nav>\n    </article>",
    "css": "/* All measurements on a printed plate are local paper pixels. */\n.plate {\n  --serif: Georgia, \"Songti SC\", SimSun, \"Noto Serif CJK SC\", serif;\n  --song: \"Songti SC\", SimSun, \"Noto Serif CJK SC\", serif;\n  --mono: \"Courier New\", monospace;\n  --ink: #3c261b;\n  --accent: #84321e;\n  font-family: var(--serif);\n  color: var(--ink);\n}\n.plate *, .plate *::before, .plate *::after { box-sizing: border-box; }\n.plate article { margin: 0; padding: 0; position: relative; }\n.plate article:not(.itinerary) { width: 100%; height: 100%; }\n.plate h2, .plate p { margin: 0; }\n.plate a { text-decoration: none; color: inherit; }\n.plate .ruled { display: flex; align-items: center; justify-content: center; gap: 20px; }\n.plate .ruled::before, .plate .ruled::after {\n  content: \"\"; height: 1px; width: var(--ruler); background: currentColor;\n}\n.plate article.calling, .plate article.contacts {\n  /* Inset the plane far enough to turn the type with the cut of the card. */\n  position: absolute; inset: 14px 12px; width: auto; height: auto;\n  text-align: center;\n  transform: rotate(1.8deg);\n}\n.plate .calling > *, .plate .contacts > * { position: absolute; left: 28px; right: 28px; white-space: pre; }\n.plate .identity, .plate .visas { --green: #375e58; color: #173937; }\n.plate .express, .plate .fare { text-align: center; }\n.plate .identity > *, .plate .visas > *, .plate .express > *, .plate .fare > * { white-space: pre; }\n\n.plate .itinerary {\n  display: grid; grid-template-columns: 1fr 1fr; color: #28473e;\n  background: repeating-linear-gradient(117deg,#82531906 0 1px,transparent 1px 4px);\n  overflow-wrap: anywhere;\n}\n.plate .itinerary section, .plate .itinerary nav {\n  min-width: 0; padding: 40px clamp(22px,4vw,32px) 32px;\n}\n.plate .itinerary section { box-shadow: inset -18px 0 22px -22px #63330897; }\n.plate .itinerary nav { border-left: 1px solid #9f734660; box-shadow: inset 8px 0 15px -12px #fff; }\n.plate .itinerary small { font: 12px Georgia,serif; letter-spacing: .13em; color: var(--accent); }\n.plate .itinerary h2 { margin: 10px 0 16px; font-size: 32px; font-weight: normal; letter-spacing: .12em; }\n.plate .itinerary p { margin: 14px 0; line-height: 1.8; font-size: 15.4px; }\n.plate .itinerary i { color: var(--accent); }\n.plate .itinerary a {\n  display: grid; grid-template-columns: 1fr auto; align-items: baseline; column-gap: 8px;\n  padding: 8px 0; border-bottom: 1px dotted #895b33a1;\n}\n.plate .itinerary a em { font-size: 20px; }\n.plate .itinerary a span { grid-column: 1; font-size: 13.4px; }\n.plate .itinerary a small { grid-area: 1/2/3/3; align-self: center; letter-spacing: .03em; }\n@media (max-width: 570px) {\n  .plate .itinerary { grid-template-columns: 1fr; }\n  .plate .itinerary section { padding: 26px 22px 19px; box-shadow: inset 0 -16px 20px -22px #63330897; }\n  .plate .itinerary nav { border-left: 0; border-top: 1px solid #9f734660; padding-top: 21px; }\n}\n\n.plate .itinerary { --accent: #8a432e; }\n"
  },
  "passport.identity": {
    "width": 305,
    "height": 405,
    "links": [
      {
        "rect": [
          140,
          262,
          151,
          59
        ],
        "label": "翻阅个人档案 · Profile",
        "to": "profile"
      }
    ],
    "description": "护 照 · RM 00001 · Chen · Tingxu · Rainey Misty · 翻阅个人档案 · Profile",
    "data": {
      "heading": "护 照",
      "series": "PASSPORT",
      "number": "RM 00001",
      "surnameLabel": "姓 / Surname",
      "givenLabel": "名 / Given names",
      "aliasLabel": "创作名 / Alias",
      "signatureLabel": "持照人签名 / Signature",
      "profile": {
        "label": "翻阅个人档案 · Profile",
        "title": "个人档案",
        "text": "Profile  ↗"
      },
      "lines": [
        "P<RM<CHEN<<TINGXU<<<<<<<",
        "RM00001<<RAINEY<MISTY<<<"
      ],
      "given": "Tingxu",
      "surname": "Chen",
      "alias": "Rainey Misty"
    },
    "file": "publishing/prints/passport.identity.4651c6a5333e5b10.png"
  },
  "passport.visas": {
    "width": 305,
    "height": 405,
    "links": [],
    "description": "签 注    VISAS · 01",
    "data": {},
    "file": "publishing/prints/passport.visas.94de47bfa7db39e2.png"
  },
  "postcards.train.back": {
    "width": 266,
    "height": 343,
    "links": [
      {
        "rect": [
          9,
          272,
          156.75,
          51
        ],
        "label": "进入馆藏",
        "to": "museum"
      }
    ],
    "description": "山城来信 · Museum · 铁轨越过山谷，\n沿途的作品都收在馆里。 · 进入馆藏",
    "data": {
      "name": "山城列车",
      "site": "Museum",
      "ink": "#903920",
      "title": "山城来信",
      "go": "进入馆藏"
    },
    "file": "publishing/prints/postcards.train.back.62fc8ede98b02c73.png"
  },
  "postcards.lake.back": {
    "width": 266,
    "height": 343,
    "links": [
      {
        "rect": [
          9,
          272,
          203.66,
          51
        ],
        "label": "翻开万象之书",
        "to": "world"
      }
    ],
    "description": "雾中的湖 · World · 翻开《万象之书》，\n从王都西门外\n走进这个世界。 · 翻开万象之书",
    "data": {
      "name": "雾中湖",
      "site": "World",
      "ink": "#25556a",
      "title": "雾中的湖",
      "go": "翻开万象之书"
    },
    "file": "publishing/prints/postcards.lake.back.8db48020c9394b25.png"
  },
  "postcards.mill.back": {
    "width": 266,
    "height": 343,
    "links": [
      {
        "rect": [
          9,
          272,
          109.86,
          51
        ],
        "label": "登岛",
        "to": "guest"
      }
    ],
    "description": "风车岛 · Guest · 沿着小路走过桥，\n去看看海上的风车。 · 登岛",
    "data": {
      "name": "风车岛",
      "site": "Guest",
      "ink": "#385c40",
      "title": "风车岛",
      "go": "登岛"
    },
    "file": "publishing/prints/postcards.mill.back.8244d64e1acd56ac.png"
  },
  "ticket.front": {
    "width": 206,
    "height": 108,
    "links": [],
    "description": "PLAY EXPRESS · ONE WAY   ·   001",
    "data": {},
    "file": "publishing/prints/ticket.front.43de51d634d00a94.png"
  },
  "ticket.back": {
    "width": 206,
    "height": 108,
    "links": [
      {
        "rect": [
          9,
          59,
          152,
          40
        ],
        "label": "前往游戏室",
        "to": "play"
      }
    ],
    "description": "RaineyMisty & Co. Railway · Hall → Play · 单程 · No. 001",
    "data": {},
    "file": "publishing/prints/ticket.back.ec54d2f5fe9be433.png"
  }
};
