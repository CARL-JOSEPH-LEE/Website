<h1 align="center">DJCARL · 小宇宙</h1>

<p align="center">好玩 · 好看 · 好听 · 会一点浪漫</p>
<p align="center">原生前端个人主页，把自我介绍做成一次有配色、有节拍的见面。</p>
<p align="center"><a href="https://8sora8.com/">在线体验</a> · <a href="#development">本地开发</a> · <a href="#deployment">自动部署</a> · <a href="https://github.com/CARL-JOSEPH-LEE/Website/releases">版本记录</a> · <a href="LICENSE">代码许可</a></p>

<p align="center"><a href="https://8sora8.com/"><img src="assets/share-card.jpg" width="960" alt="DJCARL 小宇宙：认识我，不需要很久" /></a></p>

<h2>一页介绍，也是一间私藏电台</h2>

<ul>
  <li>粉甜 Pink、紫夜 Purple、蓝绿 Cyan 三套心情主题会记住上次的选择。切换时背景交叠淡出，头像光环轻轻转动，一圈细光移到新选中的主题。</li>
  <li>Web Audio 实时分析音乐，Canvas 呈现 28 个对数频段、峰值拖影、霓虹曲线、节拍弧线与粒子。宽屏播放时，两点微光会随节拍沿实时波形向外移动。</li>
  <li>点播放器的曲名展开 11 首私藏，查看曲名、艺人、时长和当前进度。方向键跟随实际列数移动，Home 和 End 跳到首尾，Enter 播放，Tab 跳到设置，Esc 返回。支持静音、音量百分比、自动下一首和系统媒体按键。</li>
  <li>鼠标悬停或手指拖动时，播放器上方会显示目标时间与那一段的音量起伏。进度条底色显示当前播放位置所在的连续缓冲区。切歌时上一首的频谱短暂收落，下一首随音乐起拍。</li>
  <li>持续氛围：飘落爱心、旋转光环和鼠标轻微倾斜，滚动时继续呈现；暂停音乐时频谱定格。</li>
  <li>竞赛荣誉卡记录第一届 CACC 总决赛安全赛道第十名、银奖，提供官方证书直达链接。</li>
  <li>约会灵感、聊天开场白、问题与挑战各自洗牌，每一轮抽完再开始下一轮。两轮交界也不会连续出现相同内容。支持复制开场白和小游戏结果。</li>
</ul>

<h2>实现与隐私</h2>

<p>HTML、CSS、JavaScript 原生实现，无框架、无后端、无第三方浏览器运行依赖。页面脚本、样式、图片和音频均从本站加载，不依赖外部字体或脚本 CDN。</p>

<p>曲目资料随 HTML 一起到达。歌单按钮和键盘操作在第一次展开时初始化。访客点播放后才请求原始 MP3，开始播放时再加载独立缓存的频谱模块。禁用 JavaScript 时，仍可查看资料、访问外链，或通过页尾的「私藏电台」直接打开音乐文件。</p>

<p>频谱用最近的频段变化和低频强度判断重拍，并根据采样间隔和音量调整显示，实际音量不受影响。宽屏波形和微光复用频谱的采样与刷新循环。暂停时频谱定格，切到后台时停止绘制。静音或音量归零后，待余辉消退就停止取样，恢复音量时继续。</p>

<p>进度预览使用本地预先计算的音量包络。11 首音乐各取 320 个等长区间，计算均方根并按每首的第 98 百分位归一化。预览时才会请求这张约 2 KiB 的 WebP 遮罩，浏览器无需为预览额外请求或解码音乐。实际跳转以浏览器的原生音频时间轴为准。</p>

<p>点击曲名可开关氛围动效。关闭后保留主频谱。省流量模式、配置较低的设备和偏好减少动态效果的访客会看到更稀疏的落心。系统设置为减少动态效果时，关闭背景渐变过渡、结果星芒、播放器倾斜和宽屏波形。</p>

<p>项目代码不接入分析埋点或上传接口。主题、上次曲目、音量、静音和动效偏好保存在本机 localStorage；禁用存储仍可使用。音量与动效开关在歌单面板中，关闭装饰动效会保留音乐频谱。</p>

<h2 id="development">本地开发</h2>

<p>要求 Node.js 20.19 或更新版本，推荐使用与 Netlify 一致的 Node.js 24。在项目目录启动开发预览，无需先安装依赖：</p>

<pre><code>npm run dev</code></pre>

<p>访问 <a href="http://127.0.0.1:4173/">http://127.0.0.1:4173/</a>。实时频谱请通过 HTTP 或 HTTPS 使用；直接打开 index.html 时，播放器使用原生音频路径。</p>

<p>安装构建依赖，生成并预览发布目录：</p>

<pre><code>npm ci --omit=dev
npm run build
npm run preview</code></pre>

<p><a href="https://esbuild.github.io/">esbuild</a> 只在构建时参与脚本压缩、语法转换与样式压缩，不进入网页运行时。dist 为生成目录，不要手工修改。</p>

<details>
<summary>需要验证改动时</summary>

<p>基础检查覆盖构建、歌单、分享信息、首屏资源体积、缓存规则、压缩和音频分段请求。浏览器检查覆盖主题、播放器状态、滚动时持续动效、手机尺寸和兼容回退。</p>

<pre><code>npm ci
npm test
npx playwright install chromium
npm run test:browser</code></pre>

<p>npm run check 会连续运行基础与浏览器检查。各项检查使用独立的临时构建目录，结束后自动关闭预览服务并清理音频副本。浏览器检查通过后会将报告保存到 test-results/browser.json。只做基础检查时，运行 npm test 即可。</p>
</details>

<h2 id="deployment">GitHub → Netlify → 8sora8.com</h2>

<p>当前 Netlify 项目已连接本仓库 main 分支，推送提交后自动构建并发布到 <a href="https://8sora8.com/">8sora8.com</a>。仓库中的 <a href="netlify.toml">netlify.toml</a> 固定构建命令、发布目录和 Node 版本；无需提交 dist。</p>

<pre><code>构建命令  node tools/build.cjs
发布目录  dist
构建环境  Node.js 24 / NODE_ENV=production</code></pre>

<p>构建生成资源内容哈希、Brotli/gzip 副本、build-manifest.json 和 Netlify _headers。HTML 重新验证，哈希资源长期缓存，MP3 保留可更新的有界缓存；CSP、nosniff 与 Referrer-Policy 提供轻量防护。Netlify 负责线上压缩协商与音频分段传输。</p>

<p>发布时，11 个链接图标共用一张无损 WebP 图，按原始尺寸和位置裁切。标签页图标小于等于 512 字节时嵌入 HTML。支持 WebP 和 Brotli 的浏览器只需请求 HTML、CSS、主脚本、头像和链接图标这 5 份资源。</p>

<p>build-manifest.json 的 transfers 记录各文本资源的压缩前后字节数。page 统计主页请求数和内容字节数，包含标签页图标，不含请求头、PNG 备用图标、分享卡片、音乐、频谱模块及按需加载的预览遮罩。遮罩体积单列在 waveformBytes。重复构建会按块比较 MP3，同时计算文件摘要，仅重写有变化的音频。</p>

<h2>换成你的故事</h2>

<table>
  <tr><th>位置</th><th>内容</th></tr>
  <tr><td>index.html</td><td>姓名、介绍、兴趣、社交入口、分享信息和 #musicLibrary 歌单</td></tr>
  <tr><td>styles.css</td><td>三套主题变量、响应式布局、动效与兼容样式</td></tr>
  <tr><td>app.js</td><td>互动文案、偏好保存、播放器、歌单和键盘操作</td></tr>
  <tr><td>spectrum.js</td><td>按需加载的频谱绘制、节拍响应及 Canvas 的柱条回退</td></tr>
  <tr><td>assets/</td><td>头像、图标、favicon、分享卡片及生成的 channels.webp 与 waves.webp</td></tr>
  <tr><td>1.mp3 … 11.mp3</td><td>原始音频文件，使用正整数文件名。播放顺序按 #musicLibrary 中的链接排列</td></tr>
  <tr><td>tools/、tests/</td><td>构建与本地预览工具、基础与浏览器检查</td></tr>
  <tr><td>netlify.toml、robots.txt、sitemap.xml</td><td>托管配置、爬虫规则与站点地图</td></tr>
</table>

<p>编辑歌单时，在 index.html 的 #musicLibrary 里填写曲名、data-artist 和 href。播放器、预览服务器和构建都读取这份歌单。若更换第一首歌，同步更新 #trackName 的首屏文字。更改数量时同步更新测试中的预期曲目数。</p>

<p>替换音乐或平台图标后，在装有 FFmpeg、ffprobe 和 ImageMagick 7 的本地环境执行 <code>npm run prepare:media</code>，一并提交 index.html、tools/media.json 和两张生成的 WebP 图。图标使用边长不超过 64 像素的偶数正方形。生成器会逐像素校验可见颜色与透明度。此步骤只在更新素材时需要，日常开发和 Netlify 构建均无需安装这些工具。</p>

<p>发布构建按文件名与 SHA-256 摘要核对每一行。文件已替换而预览未更新时，新图标会按原文件加载，对应曲目暂时只显示实时进度与时间。调整链接或曲目顺序不会使图标与波形错位。</p>

<p>修改内联脚本、结构化数据或内联样式后，运行 <code>npm run sync:csp</code> 更新源码里的校验值。发布构建也会自动按最终内容重新生成校验值。</p>

<p>换域名时同步 index.html 中的 canonical、分享与结构化数据，以及 robots.txt、sitemap.xml 和 tools/build.cjs 的站点地址。仓库根目录的历史 JPG/PNG 不参与发布，线上使用 assets 中被引用的资源。</p>

<h2>兼容与许可</h2>

<p>以现代 Chrome、Edge、Firefox、Safari 为主要目标，保留旧版 MediaQueryList、Flex gap、CSS 色彩和布局回退。歌单弹窗兼容缺少原生 dialog 的环境，复制支持 Clipboard API、传统选区和手动复制路径；音频分析不可用时保留原生播放。设备不支持网页音量控制时提示使用设备音量键。</p>

<p>代码沿用仓库已有的 <a href="LICENSE">MIT License</a>。音频、头像及第三方平台图标的来源和授权需单独确认，代码许可不代表这些素材的授权证明；复用时请使用自己有权使用的素材。</p>
