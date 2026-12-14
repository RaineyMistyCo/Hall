# Hall 代码结构

Hall 保持 Ethereal 横向卷轴、现有内容和生成图片。窄屏使用原生纵向滚动。本站仍是可直接部署的静态 HTML/CSS/JavaScript，不需要安装依赖、构建工具或后端。

## 内容与模板的边界

- `index.html` 是所有栏目正文、链接和可访问性标签的唯一来源，不由 JavaScript 生成。
- `assets/css/vendor/ethereal.css` 保留模板视觉基础与原署名。迁移时仅调整了资源相对路径，并把图标的导入移到统一入口。不在此文件追加业务补丁。
- `assets/css/fontawesome-all.min.css` 与 `assets/webfonts/` 仅提供图标；`images/` 保存页面图片和纹理。
- HTML 中保留 `panel`、`color*`、`image filtered`、`button` 等模板视觉类。旧 `span-*`、`medium`、`joined`、`spotlight`、`banner` 布局辅助类已解除，尺寸由新的布局契约控制。

## 样式职责

`assets/css/hall.css` 是唯一入口，通过原生 CSS `@import` 与 `@layer` 按固定次序加载；文件本身不存放面板补丁。

| 文件 | 职责 |
| --- | --- |
| `tokens.css` | 字体、页面边距、面板高度、公共间距、断点下的全局变量 |
| `base.css` | 页面基础排版与浏览器默认行为 |
| `layout.css` | 横向轨道、纵向切换、面板容器及三种内容槽位 |
| `components.css` | 顶部导航、底部目录、按钮组及公共文字组件 |
| `panels/hero.css` | 第一屏主视觉 |
| `panels/introduction.css` | 第二屏个人介绍，包括此前的超框修正 |
| `panels/study.css` | 学习方向 |
| `panels/interests.css` | 兴趣网格 |
| `panels/portfolio.css` | 六件课程作品入口 |
| `panels/museum.css` | Museum 面板及分馆链接，包括此前的超框修正 |
| `panels/profile.css` | Profile 面板 |
| `panels/contact.css` | Contact 两栏、fieldset 内的表单网格与紧凑布局 |
| `accessibility.css` | 键盘焦点、跳转链接、减少动态效果 |

层级次序为 `vendor → tokens → base → layout → components → panels → accessibility`。应用样式不依赖追加 `!important` 或不断加长选择器。每个面板文件只选择自己的 `.hall-panel--名称` 子树，移动端和低高度规则与该面板放在一起。

面板通过 `--panel-width`、`--copy-width`、`--intro-width`、`--copy-inline`、`--copy-block`、`--copy-bottom` 配置尺寸。统一槽位为 `.panel-copy`（照片上的文字）、`.panel-intro`（分栏介绍）、`.panel-inner`（分栏内容），`.panel-photo` 只负责图片。

桌面端页面高度沿 html、body、视口容器使用 100% 传递，轨道高度不超过扣除外边距后的可用空间，避免视口单位与横向滚动条共同引起额外的整页上下滚动。根元素负责横向滚动；内容较长的面板保留内部纵向滚动。窄屏恢复自动高度与原生纵向浏览。

CSS 以轨道上的 `--hall-axis: x/y` 暴露当前方向；JavaScript 读取此值和计算后的页面边距，不再维护第二套断点或写入内联布局尺寸。

## JavaScript 职责

使用按顺序 `defer` 加载的原生脚本模块，只有 `window.RaineyHall` 一个应用命名空间。没有 jQuery、模板 main.js 或重复的锚点处理器。这里不用 ES module import，因此直接打开本地 `index.html` 也不依赖模块跨源加载。

| 文件 | 职责 |
| --- | --- |
| `core.js` | 功能注册、共享 DOM 上下文、帧调度与初始化隔离 |
| `scroll.js` | 唯一的滚动写入接口：定位、相对滚动、取消动画 |
| `features/navigation.js` | 锚点点击、地址片段与焦点管理 |
| `features/input.js` | 滚轮、键盘；保留面板内部的原生纵向滚动 |
| `features/drag.js` | 鼠标拖动、惯性与取消；触摸使用原生滚动 |
| `features/active-section.js` | 读取面板可见面积并更新目录高亮，不写滚动位置 |
| `features/forms.js` | 联系表单校验与 mailto 邮件草稿，不负责发送 |
| `app.js` | 仅启动应用 |

导航、滚轮和拖动都通过共享滚动接口操作页面；显式导航取消惯性，避免两套动画争抢位置。功能初始化按模块隔离，表单或高亮模块失败不会隐藏正文。

脚本使用 `data-hall-viewport`、`data-hall-track`、`data-hall-panel`、`data-hall-navigation`、`data-hall-contact-form` 作为行为钩子，不把 CSS 的视觉类当作功能接口。样式或文案改动不需要修改脚本选择器。

## 修改位置

- 改文案或目的地：编辑 `index.html` 对应区块，保持既有锚点 ID。
- 改某屏宽度、字号、内部布局：只编辑对应 `panels/*.css`。
- 改公共轨道或响应式方向：编辑 `layout.css`；公共数值在 `tokens.css`。
- 改滚动方式：编辑 `scroll.js` 或相应输入模块，不在面板 CSS/HTML 中添加事件处理器。
- 加新面板：在 HTML 中增加 section、独立面板 CSS 及入口导入；需要目录项时增加对应锚点。行为钩子使高亮模块自动发现新面板。

## 发布与缓存

部署整个 Hall 目录。不要只上传 `index.html` 或单个 CSS 文件。CSS/JS 引用统一使用 `hall-height-1` 版本标记；以后发布修改时，需同步更新 HTML 脚本、CSS 入口及其导入资源的版本。无运行时资源生成步骤。

保留 `LICENSE.txt` 与模板署名；生成图片和提示词见 `ASSETS.md`。联系面板提供邮箱、GitHub、LinkedIn。表单通过 mailto 打开访客的邮件应用，填入姓名、回复邮箱和留言，由访客确认后发送；未启用 JavaScript 时使用原生 mailto 表单。没有发送服务，也不显示发送成功状态。本轮按要求不执行测试、不创建备份，也不发布或操作 Cloudflare。
