# 雾岛出版社 · 作者手册

原稿写在各物品的文件里，版面用模板和 CSS 设计。在[出版社](../press/)里审阅、批注和定稿。书桌只在命令行付印后换上新印版。

## 边写边看

在 Hall 目录用 Node.js 22 或更新版本启动本机预览。

```sh
node publishing/build.cjs --preview --port 48371
```

1. 打开终端给出的预览地址。十个版面并排铺在一张未裁切的大印张上，四周带有裁切线、套准标记和彩色色条。
2. 缩放、拖动印张，对照三张明信片的字距和留白。点击「雾中湖」进入清样。
3. 在 [lake.md](../entities/postcards/pages/lake.md) 里改写这封信，在 [lake.css](../entities/postcards/pages/lake.css) 里调整这张明信片的版式。文件变化后，预览会自动刷新。
4. 对照辅助线校对印版。若有溢出，回到原稿或样式文件调整。完成后在终端按 Ctrl+C 停止预览。

`--preview` 无需密钥，原稿通过 GET 只读访问。静态站点的 `/press/` 读取上次生成的目录，其中包含 JSON 和 Markdown 原文。首页没有通往这里的入口，知道地址的人仍能访问随站部署的内容。

## 审阅一套印品

| 视图 | 用法 |
| --- | --- |
| 整张 | 看整套的比例、疏密和色调。点印品进入清样，按 Esc 收起工具或返回整张 |
| 白样 | 在整张或单件上切换，查看用纸、纹理和裁切轮廓。可放大或翻面，再点「白样」恢复印刷内容。批注和定稿记录保持不变 |
| 清样 | 用底部目录或左右键换版。名片和车票可翻面，明信片可看画面，护照可合起看封面、展开看跨页。点跨页的左右侧选择要检查的版面。清样默认收起红笔痕迹 |
| 原稿与辅助线 | 点「原稿」对读源文件、共用资料和链接。点网格看标注区域的外框、到纸边的距离和各区坐标。点某行高亮该区。1:1 表示一个纸面像素对应一个 CSS 像素 |
| 对样 | 以打开页面时书桌使用的印版为参照。并排时同步缩放和拖动，叠印时可调新样透明度，也可切换新旧或只看像素差异。原稿栏标出印版摘要和链接的改动。再次付印后刷新页面以更新参照 |
| 复校 | 选择批注，对照留批注时的稿件和当前稿。点批注文字放大标注位置，再点一次恢复。左右键换批注。核对后点「复校通过」，需要再改时可重新打开。旧样缺失时只显示当前稿并提示 |
| 定稿 | 选择单版或整套确认，也可以撤回。未处理批注和出样错误会阻止相关版面定稿。确认绑定整份书稿版本，改稿后需要重新确认。定稿记录不启动或拦截命令行付印 |

## 用红笔交代修改

选「圈选」框出要调整的区域，或用「划线」标出一句话。想画箭头时用「手绘」，想在具体位置留一句说明时用「批注」。例如在「雾中湖」的标题旁写下「标题下移 3 像素」。每条意见都有编号，改好后标为已处理，需要再改时可以重开。

红笔只留在独立校对层。它不会改动原稿、版式或印刷成品，也不会出现在访客的桌面存档里。

| 在哪里校对 | 如何让协作者看到 |
| --- | --- |
| 本机 `--preview` | 同一工作区的协作者可在 Hall 目录运行 `node publishing/build.cjs --notes`，查看编号、版面、位置和批注文字。可以直接请对方按编号修改 |
| 线上静态页 `/press/` | **笔记只保存在当前浏览器。** 点击「复制校对单」，把内容粘贴到对话里发给对方。线上标记不会自动上传，本机命令也读不到 |

本机预览唯一的写入接口是 `PUT /__press/notes`。校对单和定稿记录保存在站点目录外的 `../.hall-proof/notes.json`。首次为某版书稿留批注时，服务端在同目录留存一份以版本号命名的稿件。复校时使用当前纸张素材重新出样。静态页的批注、定稿和旧样只保存在当前浏览器，清理站点数据会清除这些记录。

## 原稿和版式

| 想改什么 | 文件 |
| --- | --- |
| 明信片上的信 | [雾中湖原稿](../entities/postcards/pages/lake.md)等 Markdown 文件 |
| 名片、护照、导览、车票上的资料 | 各物品 `pages/` 下的 JSON 原稿 |
| 仅这一版的样式 | 原稿旁边的 CSS 文件 |
| 一批信纸的共同版式 | [letter.css](../entities/postcards/pages/layouts/letter.css) |
| 标题、正文和链接的结构 | 每件物品自己的模板，如 [letter.cjs](../entities/postcards/pages/layouts/letter.cjs) 和 [contacts.cjs](../entities/card/pages/layouts/contacts.cjs) |
| 共用的个人资料和基础样式 | [identity.json](shared/identity.json)、[style.css](shared/style.css) |

品牌名也会传到导览封面、手稿页眉、地图背面和印泥盒。名片正面留空的主标题、副标题分别沿用品牌名和姓名。护照机读区保留手写的两行印字。改姓名时可在资料页单独调整。

明信片首行用 `# 雾中的湖` 这样的格式写标题，正文空行分段。行末加反斜杠 `\` 或两个空格可以保留诗句换行。最后一段可单独写 `[翻开万象之书](world)`。站点代号沿用首页导航，也可以填写 HTTPS 或邮件链接。

样式依次加载全书基础样式、物品的 `layouts/base.css`（可选）、版式 CSS 和单页 CSS。比如把 [lake.css](../entities/postcards/pages/lake.css) 写成下面这样，只有「雾中湖」的页眉和链接会用湖蓝色，正文行距会收紧到 29 像素。横线会跟随行距一起移动。

```css
.plate .letter {
  --accent: #25556a;
  --leading: 29px;
}
```

排版尺寸用纸面像素表示，无需乘以印刷倍率。样式须自包含，不引用外部文件。

## 印刷与发布

| 命令 | 用途 |
| --- | --- |
| `node publishing/build.cjs --browser` | 打开终端给出的带临时密钥的完整网址，使用本机浏览器完成一次印刷。请勿转发此链接 |
| `node publishing/build.cjs` | 用 Playwright 与 Chromium 或 Edge 自动印刷 |
| `node publishing/build.cjs --watch` | 持续监测文件变化，每次改动后自动重新印刷并写入成品 |
| `node publishing/build.cjs --bundle-only` | 仅更新静态预览用的 `catalog.js`，桌面仍使用上次的印刷成品 |
| `node publishing/build.cjs --check` | 检查源稿、目录、印版、联系人和首页邮件入口是否一致 |
| `node check-modules.cjs` | 检查整个项目的模块基线和资源版本 |

固定纸面生成三倍尺寸的透明 PNG 和链接坐标，导览内页保留自适应 HTML。印刷会更新 `catalog.js`、`imprints.js`、`prints/`、联系人文件、首页标题与邮件入口及相关网页的资源版本。勿手改成品。桌面的访客笔迹仍按纸面坐标保存，文字重排后可能与原笔迹错开。

付印后打开[书桌](../index.html)或[物件预览](../previews/objects.html)检查翻面和点击，在书桌上用放大镜复核细节。印刷命令不会执行 Git 操作。发布前查看差异，一并提交确认过的源稿、版式、成品与网页，再按 Hall 的部署流程推送。部署后的静态首页无需运行本机服务。

## 增加版面

在所属物品的 `pages/index.json` 中参照[明信片](../entities/postcards/pages/index.json)声明稳定 ID、标题、尺寸、版式及源文件。改文稿只需编辑 Markdown 或 JSON。改结构时，直接在该物品的 `pages/layouts/` 中写 HTML 模板和 CSS。

- `layout: "letter"` 默认使用 `letter.cjs` 和 `letter.css`。模板接收本页原稿、共享资料和[文字工具](typeset.js)，可自由组织标题、正文、落款、装饰和链接。用 `data-role` 标注校对区域，用 `data-fit` 检查文字溢出。普通文字应经过 `escape` 或 `inline` 转义，链接用 `anchor` 生成。
- 只想把雾中湖改排成诗，可以在 `lake.css` 覆盖样式。若需要整套新样式，可以为这一版指定 `"template": "letter", "layout": "poem"`，再添加 `layouts/poem.css`。要改 HTML 结构，再提供 `poem.cjs` 并移除 `template` 字段。明信片模板返回的 `data` 需保留物品用到的 `name`、`site`、`ink`。
- 同名模板和样式优先从当前物品目录读取。确实需要跨物品复用的文件可放在 `publishing/layouts/`。清单与模板放在独立的 `layouts` 基线中，普通原稿和 CSS 修改只需重新付印。

## 把版面放上纸面

只有改变物品承载版面的方式时才需要改物品的 `paper.js`。普通整面直接写 `pages: ["card.front"]`。下面的例子把一张 610 × 405 的插画跨印在两个纸面上，右页还叠印一个独立题签。

```js
const left = Hall.Paper.define({
  ...stock, width: 305, height: 405,
  pages: [{ page: "spread", source: [0, 0, 305, 405] }]
})
const right = Hall.Paper.define({
  ...stock, width: 305, height: 405,
  pages: [
    { page: "spread", source: [305, 0, 305, 405] },
    { page: "caption", target: [5, 20, 50, 40] }
  ]
})
```

这里的 `stock` 是物品的纸面配置。用 `stock: 'plain'` 选择普通纸，`stock: 'card'` 选择厚卡纸。物品提供轮廓 `path`，在 `draw` 中画装饰或插图，底纹由共用材质生成。两个矩形都按左、上、宽、高填写。省略 `source` 取整版，省略 `target` 就从纸面左上角按原尺寸印。物品分别调用 `left.print()` 和 `right.print()` 取得两面成品。图像和链接共享同一组裁切与缩放规则。[独立测试](../tests/pages.cjs)包含一条横跨装订线的链接。
