# 小宇宙更新记录

[在线体验](https://8sora8.com/) · [开发指南](docs/development.md) · [下载最新部署包](https://github.com/CARL-JOSEPH-LEE/Website/releases/latest)

日期按北京时间记录。

## [v1.3.0](https://github.com/CARL-JOSEPH-LEE/Website/releases/tag/v1.3.0) · 2026-12-13

### 私藏电台

- 支持分享[一首歌](https://8sora8.com/#track=9)或[具体时间点](https://8sora8.com/#track=9&t=108)。链接使用固定曲号，调整歌单顺序后仍指向原曲。收到链接的人点播放后才请求音乐。
- 在本机记住播放进度和模式。普通入口可以续听，带曲号的链接优先按链接打开。兼容 v1.2.0 保存的曲目。
- 新增单曲循环和随机播放。随机模式每轮听完再洗牌，支持返回上一首。
- 用同一条 Canvas 路径绘制 28 根频谱柱的颜色、高光和纹理，减少每帧的绘制调用。

### 主页与交互

- 加入随主题变色的 CSS 星球，重排个人介绍、竞赛证书和 11 个外链。手机播放器的进度条横跨底部，长曲名独立换行。
- 从个人介绍、曲名或宽屏歌单按钮进入电台。关闭后键盘焦点回到原入口。
- 抽到的灵感和开场白保留在页面上，可再次复制。减少小屏幕和低性能设备上的装饰动效。

### 构建与发布

- 按屏幕像素密度选择一张图标合图。首屏维持 **5 个请求**，1× 约 **33.4 KiB**，高分屏约 **37.4 KiB**。上版两者均为 **36.5 KiB**。均按 Brotli 与 WebP 计算，不含 HTTP 头和按需加载的音乐、频谱、波形。
- 构建清单增加版本号和高分屏体积。新增 `npm run release:pack`，根据本次构建清单生成部署 ZIP 与 SHA-256 校验文件。
- 更新中英文 README、开发指南和四张浏览器截图。原有 11 首音乐、公开 MP3 地址和外链保留。

[对比 v1.2.0 与 v1.3.0](https://github.com/CARL-JOSEPH-LEE/Website/compare/v1.2.0...v1.3.0)

## [v1.2.0](https://github.com/CARL-JOSEPH-LEE/Website/releases/tag/v1.2.0) · 2026-12-12

- 歌单显示曲目时长，进度条支持悬停与拖动预览。11 首歌共用一张 1,974 字节的波形图。
- 平台图标合并为无损 WebP。新增中国诗歌网、Kaggle、WorldQuant BRAIN 和第一届 CACC 总决赛证书入口。
- 网站源码集中到 `src/`，保留原有 MP3 地址。新增英文 README、开发指南和歌单星环封面。

[对比 v1.1.0 与 v1.2.0](https://github.com/CARL-JOSEPH-LEE/Website/compare/v1.1.0...v1.2.0) · [查看 v1.1.0 的性能与兼容性改进](https://github.com/CARL-JOSEPH-LEE/Website/releases/tag/v1.1.0)
