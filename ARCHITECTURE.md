# Hall · RaineyMisty & Co. 的书桌

直接打开 [index.html](index.html) 即可使用。静态部署保留目录结构即可，无需构建或服务器接口。首页上的五个子站各自运行。禁用 JavaScript 后仍可通过导览访问各站和联系邮箱。

## 边界

每件物品在本页只注册一次。桌面和抽屉分别持有自己那一部分实例。阅读时，查看器借用同一个物品根节点和画布，合上再归还。只有缩略图会单独绘制。

| 要改的内容 | 从这里开始 | 保持独立的部分 |
| --- | --- | --- |
| 物品注册、属性绑定、局部纸面 | [core/entity.js](core/entity.js) | 不管理输入或容器 |
| 初始摆放 | [layout/composition.js](layout/composition.js) | 不决定物品能力 |
| 拖放、双指、键盘、遮挡、组合移动 | [desktop/](desktop/) | 不按具体物品 ID 分支 |
| 平面投影、印记、笔迹、擦除、旋转、收纳 | [properties/](properties/) | 不引用具体物品或容器 |
| 护照翻盖与内页 | [entities/passport/](entities/passport/) | 复用纸面属性，独立处理书脊和动画 |
| 手稿跨页、便笺翻面、明信片去向 | [entities/](entities/) 中各自的目录 | 不读写浏览器存档，不直接调用桌面 |
| 抽屉分组、浏览和取放 | [inventory/](inventory/) | 只用图标、名称和分组，不去重实体 |
| 撤销、旧存档、横竖屏换算 | [core/history.js](core/history.js) | 恢复状态时保留物品实例 |
| 容器之间的转移、导览、启动 | [app.js](app.js) | 通过公开操作连接各部分 |
| 子站地址和名片 | [index.html](index.html)、[名片](entities/card/card.js)、[联系人](Tingxu-Chen.vcf) | 各物品从导览获取子站地址 |

[独立预览](previews/objects.html) 不加载桌面、抽屉、布局或访客存档。可检查 18 件物品的轮廓，并直接翻阅护照和手稿。

## 添加一件物品

在 `entities/` 下写自己的脚本，使用 `Hall.shapes.piece` 或 `cut` 注册。两者都通过 `Hall.entity` 包装。下面是一张最小的纸。

```js
Hall.shapes.piece('memo','信纸',250,160,Hall.shapes.deckle(250,160),c=>{
  c.fillStyle='#faeac9';
  c.fillRect(0,0,250,160);
},{
  properties:Hall.sheet
});
```

把脚本按现有顺序加进首页和预览页。提供横竖构图坐标即可默认摆在桌上。没有坐标的可收纳物品默认进入抽屉。每件物品必须保留自己的稳定 ID。同一系列可共用 `group`，在 [groups.js](inventory/groups.js) 选择 `collection` 展开挑选，或用 `stack` 每次取出一件。独立物品省略分组。

- `Hall.portable` 包含移动、旋转、收纳。`Hall.paper` 包含盖章、书写、擦除。`Hall.sheet` 合并两组能力并绑定 `flat`。护照和手稿只组合前两组。只给某一页绑定属性时使用 `Hall.page(owner,key,properties)`。
- [flat](properties/flat.js) 按物品的外轮廓投影，分别定义平放和拿起时的高度、模糊和颜色。不能写字的薄片也能用 `properties:{...Hall.portable,flat:true}`。单件物品可用 `flat:{rest:{height:0.7},raised:{blur:16}}` 微调。桌面统一决定光照方向，旋转时只更新投影位置。翻面、盖章和书写不改变轮廓。
- `interact(point,ctx)` 接收物品局部坐标。返回的操作可包含 `tap`、`doubleTap`、`hold`、`drag`、`grab`、`drop`。悬停时也会查询，副作用写在操作回调中。拖动开始时自定义 `drag.start` 返回 false 即交还默认移动。手势期间保持最初的目标。
- 默认拖放用物品中心取样。`probe` 可指定一个局部接触点或一组接触点，可选的 `radius` 以物品局部尺寸计。接触点带有 `points` 时，沿这些局部坐标取样，任一点命中就纳入该接触点的候选，仍按桌面层次排序。`x,y` 保留为参考中心。点击时可用 `ctx.probe(shape)` 获取和拖放相同的接触结果。
- 拖动组合时，抓取点跟随被按下的物品，预览和放下由组合锚点（`bundle` 最后一项）处理。取样排除同组成员。`ctx.join(others)` 合并新旧成员，保留桌面叠放顺序，锚点置顶，返回锚点以外的总件数。移动和加入新成员共用一次撤销。
- 回形针沿两端的内圈金属丝分别取样，外圈擦边不会夹住。每端从上往下选取露出边缘的 `flat` 物品，遇到遮挡只停止这一端。两端的结果合为一组，同一件只计一次。银杏叶绑定 `flat`，保留轻转，不绑定书写和盖章。
- 物品可用 `compose(peers)` 按组合成员的真实轮廓生成局部图像和投影参数。组合或布局变化时重新合成，移动、旋转时复用。桌面和放大镜共用合成结果。拿起组合时，所有成员围绕同一个抓取点缩放。
- 需要保存的物品数据放在 `item.state`，用 `ctx.edit(fn)` 记录可撤销的变化。自定义外观变化后调用 `item.invalidate()`。连续输入在开始时调用 `ctx.remember()`，结束时调用 `ctx.save()`。移动只更新合成图层，铅笔增量追加笔迹。
- 桌面移动时用 `desk.redraw(members)` 指定变化的物品，重排或整体变化时用 `desk.redraw()`。增减或重排物品要替换 `desk.items` 数组，这样渲染器只在顺序变化时重建图层索引。放大镜用 `underlay.covers` 筛选取样对象，进入或离开镜片的物品都会触发更新。
- 滚轮旋转时保持物品和同组成员原有的叠放顺序，连续旋转同一物品时即时更新角度，停下 250 毫秒后合并写入一次。切换编辑目标或离开页面会提前保存。双指旋转结束后，剩下一指继续拖动即可执行放下操作。
- 保留旧键 `rm.hall.desk.1`。存档记录顺序、相对坐标、旋转、收纳位置、夹点、两面印迹和各自的状态。加载时跳过已移除的 ID，新增物品按默认位置加入。撤销历史只在内存中，最多 24 步。存储被禁止时仍可操作。

## 印章

[雨云印章](entities/stamp/stamp.js) 将 [圆柱木柄本体](entities/stamp/round-wood.js) 和 [雨云图案](entities/stamp/rain-cloud.js) 交给 [共用的盖章逻辑](entities/stamp/press.js)。印章位置、角度与余墨属于各自的实体。第二枚章可以沿用同一个本体。

```js
const star = Hall.stampDesign('star-v1', c => {
  c.lineWidth = 4;
  c.stroke(new Path2D('M0 -45 L11 -14 L44 -14 L18 6 L28 38 L0 19 L-28 38 L-18 6 L-44 -14 L-11 -14 Z'));
});
Hall.createStamp({id:'star-seal',name:'星形印章',body:Hall.roundWood,design:star});
```

- 图案函数只画几何线条，原点在印面中心，直径为 107 个局部单位。本体负责俯视木刻、侧视橡皮浮雕及其镜像。刻面与底盘平行。底盘、球柄纹理和刻纹转动，球柄高光、暗面、投影按桌面光照方向绘制。抽屉缩略图以自身角度计算光照。
- 纸面的 `marks` 记录图案 ID、纸面局部坐标、角度、尺寸、浓度和正反面。替换图案时注册新 ID，保留旧图案供旧印迹重绘。没有图案 ID 的旧印迹沿用雨云。新图案的脚本要在实体装配脚本之前载入，首页和独立预览都要登记。
- 默认每次落印消耗 0.085，剩余浓度低于 0.12 时归零。空印不写入纸面，也不会占一次点击撤销。印泥盒补满当前使用的章。桌面、护照和手稿共用这份余墨。
- [工具预览](core/tool-cursor.js) 把印迹预览和侧面贴图放在两个独立的画布上。侧面图优先显示在右上方，靠近屏幕边缘时换侧。两层都不接收输入。点击或拖动落印时，实际印迹中心与预览中心重合。

## 访客操作

- 点击名片查看联系方式。护照通往 Profile，山城列车、雾中湖和风车岛分别通往 Museum、World 和 Guest，车票通往 Play。地图与底部导览也保留各站入口。
- 拖动摆放，双指、Shift 拖动、右键拖动或滚轮旋转。Tab 选择，方向键移动，Shift 加大步长，方括号旋转，回车使用。
- 拖到背包图标或打开的抽屉内收起。抽屉的「桌面」页签也可点选收纳。点图标放回，或直接拖出摆放。收藏组可以展开、挑选、查看带印记的缩略图。I 开关抽屉，S 收纳当前键盘选中的物品。
- 护照右缘左拖翻开，中途可以拖回。点左页、向右滑或按 Esc 合上。印章可用于左右两页，铅笔与橡皮用于左页。手稿可以用按钮或左右键翻页，缩回桌面后保留当前页。阅读时只能使用仍在桌上的工具，重复点工具可放下。
- 点印章再点纸面，或拖印章到纸面。印迹逐次变浅，点印泥补色。点铅笔后可以写画或切换橡皮擦除一整条笔迹。便笺两面分别留迹。拖动放大镜查看下层内容。
- 把回形针内圈搭在纸边或银杏叶上，看到件数后松手。两端可以各夹一叠。拖动回形针或任一件，让内圈搭上新物品，松手时加入提示的件数。途中经过的物品不会加入。点回形针松开，再点一次按当前位置重新夹取。
- Esc 放下工具或取消拖动。Ctrl / Command + Z 撤销。导览里的「整理桌面」会恢复初始摆放和内容，可以撤销。

## 验证与发布

保留 [参考画面](art/original.webp) 和各张贴图。完整原稿在工作区的 Hall-Artwork-v1。横向基准为 1672 × 941，竖向为 820 × 1500。造型、绘制、构图和物品 ID 的变动需要分别核对。

修改 JS 或 CSS 后运行 `node check-modules.cjs --refresh-assets`，核对首页与预览页的内容版本号。发布时一同上传 HTML、脚本、样式、插画、联系人文件。

在 Hall 目录运行以下检查。需要 Node 22 或更新版本，浏览器测试需要 Playwright 和 Edge。缓存测试在本地 HTTP 端口读取 Git 历史 c33c8e3，重现旧资源缓存。

```sh
node check-modules.cjs
node tests/boundaries.cjs
node tests/browser.cjs
node tests/clip.cjs
node tests/gestures.cjs
node tests/inventory.cjs
node tests/stamp.cjs
node tests/cache.cjs
```

[modules.json](modules.json) 按实体目录和功能文件记录版本与摘要。普通检查遇到变化会报告模块并退出失败。只核对指定改动时可以使用 `--allow=模块名`，locked 项还需对应的 `--unlock=模块名`。完成预览和测试后，附加 `--record --version=新版本号` 更新受影响模块的基线。新增或移除模块需要单独核对清单。
