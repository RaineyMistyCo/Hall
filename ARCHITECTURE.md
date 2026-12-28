# Hall · RaineyMisty & Co. 的书桌

打开 [index.html](index.html) 就能使用。网站只加载本站文件。作为静态站发布时，保留目录结构，首页、样式、脚本、插画和名片文件一起提供即可。五个子站各自运行。

## 访客可以做什么

点名片可查看联系方式和保存联系人。护照通往 Profile，山城列车、雾中湖和风车岛三张明信片分别通往 Museum、World 和 Guest，车票通往 Play。地图和底部的导览都有全部入口。没有脚本时，入口和联系邮箱仍在首页。

- 拖动物件改变位置。双指、Shift 拖动、右键拖动或滚轮可旋转。Tab 选物件，方向键移动，按住 Shift 加大步长，方括号旋转，回车使用。
- 拖护照中部可以移动整本。捏住右侧边缘向左翻，沿原路拖回可取消。轻点或回车也可以翻开。左页的印章显示访客当地日期，右页通往 Profile。点左页、向右滑或按 Esc 合上。减少动态效果会跳过自动动画，手动拖动仍然跟手。
- 点印章再点纸面盖章，也可把印章直接拖到纸上。印迹会逐次变浅，点印泥盒补色。点铅笔后在纸上画线。便笺两面分别留迹。
- 把回形针拖到两张纸的重叠处，拖动其中一张可一起移动。点回形针松开。移动放大镜可以查看下方的真实画面。
- Esc 放下工具或合上纸页，Ctrl / Command + Z 撤销。导览里可整理桌面，整理动作也可以撤销。

## 改动边界

| 想改什么 | 从这里开始 | 需要保留的部分 |
| --- | --- | --- |
| 导览按钮、页面底色、工具提示 | [hall.css](hall.css) | 物件和构图 |
| 横竖屏位置、大小、叠放次序 | [layout/composition.js](layout/composition.js) | 画面素材、轮廓和操作 |
| 纸张、工具、小件的取样与轮廓 | [modules/objects/](modules/objects/) | 原稿、物件 ID 和其他类别 |
| 阴影、放大镜、印章和铅笔效果 | [modules/renderer/](modules/renderer/) | 构图、手势和印迹数据 |
| 拖放、键盘和工具切换 | [desk.js](modules/interaction/desk.js) | 物件绘制和默认位置 |
| 组合移动、横竖屏换算、存档还原 | [arrangement.js](modules/interaction/arrangement.js) | 笔迹与纸面局部坐标 |
| 护照内页、翻盖、书脊光影与手势 | [modules/passport/](modules/passport/) | 从原位置拿起，封面沿用桌面的笔迹和印章，合上后恢复原摆放 |
| 名片背面、地图、车票和明信片内页 | [modules/inspection/](modules/inspection/) | 首页画面和手势 |
| 子站网址、联系方式 | [index.html](index.html)、[inspection.js](modules/inspection/inspection.js)、[联系人](Tingxu-Chen.vcf) | 五个站点的链接从首页导览读取 |

[物件预览](previews/objects.html) 直接调用运行时的绘制代码，不加载交互，不读取访客的摆放。先在这里检查轮廓，再回到首页检查遮挡、手势和横竖屏构图。

## 素材和状态

[原图](art/original.webp) 是确认过的参考画面，也是名片、护照、印章等物件的取样来源。木桌、三张明信片、地图、手稿和信纸由内置图像生成工具按参考图补绘。其余细节由画布绘制。原始 PNG 与生成记录另存于工作区的 Hall-Artwork-v1，运行时无需访问该文件夹。

横向基准尺寸为 1672 × 941，竖向为 820 × 1500。构图按从后到前排列。添加物件时注册轮廓与绘制函数，给两种构图各设一个位置，并补充点击行为。修改 ID 或物件数量时需同步考虑旧摆放的迁移。

浏览器在 localStorage 的 rm.hall.desk.1 下保存位置、角度、层次、回形针连接点、印泥和笔迹。存档仅限当前浏览器与站点。存储被禁止时仍可操作。撤销历史只保留在本页内存中，最多 24 步。

## 绘制与发布

桌布画布负责接收输入。每件物品单独绘制一次，拖动和旋转只更新对应图层的位置和角度。只有翻面、写画、盖章和选中状态改变时才需要更新图像。放大镜独立重绘镜片区域。桌面与物件预览使用同一套轮廓和纹理。

首页的本地脚本和样式链接带有按文件内容生成的版本号。修改这些文件后运行 `node check-modules.cjs --refresh-assets`，检查一起变化的 index.html。版本号在本地写入 HTML，线上不需要构建。普通检查会报告过期的链接和未记录的模块变更。

## 检查

在 Hall 目录运行下列命令。第一条需要 Node 22 或更新版本，浏览器测试还需本地可用的 Playwright 和 Edge。缓存测试使用仓库历史中的 c33c8e3，在本机临时 HTTP 端口重现新旧资源混用。网页本身不依赖这些工具。

```sh
node check-modules.cjs
node tests/browser.cjs
node tests/cache.cjs
```

[modules.json](modules.json) 按模块记录版本和文件摘要。普通检查遇到文件变化会报告模块并返回失败。只调整界面样式并更新资源链接时可运行 `node check-modules.cjs --allow=hall.css --allow=index.html`，其他模块仍受检查。标记为 locked 的模块需同时显式指定同名的 --allow 和 --unlock。核对预览与测试后，可附加 --record 和新的 --version 更新相应基线。新建或移除模块需要单独核对清单。
