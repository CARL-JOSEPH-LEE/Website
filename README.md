<p align="center">
  <a href="https://8sora8.com/">
    <picture>
      <source media="(max-width: 600px)" srcset="docs/images/social-preview.jpg">
      <img src="docs/images/cover.jpg" width="100%" alt="DJCARL · 李忠恕的小宇宙。认识我，从一首歌开始。">
    </picture>
  </a>
</p>

<p align="center">
  <strong><a href="https://8sora8.com/">▶ 在线体验</a></strong> · <a href="#本地运行">本地运行</a> · <a href="docs/development.md">开发指南</a> · <a href="docs/README.en.md" lang="en">English</a>
</p>

# DJCARL · 小宇宙

我是李忠恕，也叫 DJCARL。写代码、打比赛，也写诗。至于「平时听什么」，答案就在[我的主页](https://8sora8.com/)底部的私藏电台里。

从 Trance 到钢琴，我选了 11 首曲子。第一次来，按 **▶** 就能听到 shiki 的《ENDLESS DREAM》。想听钢琴，点**曲名**打开歌单，选最后一首，听辻井伸行演奏拉威尔的《水之嬉戏》。

> 封面上的 11 道星环，每一道都描出了歌单里一首曲子的音量起伏。

## 边听边逛

<a href="https://8sora8.com/"><img src="docs/images/desktop.jpg" width="100%" alt="紫夜主题的桌面主页。底部播放器正在显示实时频谱，当前播放到 1:48，鼠标悬停预览 3:00 附近的波形。"></a>

图里，歌正放到 **1:48**，鼠标已经指向 **3:00**。悬停就能预览那一段的波形，音乐照常播放。在手机上拖动进度条，松手后跳转。

- **换种颜色**　右上角可以选甜 · Pink、酷 · Purple、柔 · Cyan。歌单里可以调音量、静音或关闭氛围动效，关掉动效仍能看到主频谱。
- **找个话题**　抽一条约会灵感，或者从「你最难忘的一首歌是哪首？」聊起。「心动小游戏」里的问题和挑战各自洗牌，一轮抽完才会重复。
- **看看我在做什么**　从「我的链接」逛到 GitHub、洛谷、Kaggle 和中国诗歌网。「竞赛荣誉」里还能查看我的第一届 CACC 总决赛证书（安全赛道第十名，银奖）。

<details>
<summary><strong>手机上的三种心情</strong>　个人主页 · 私藏电台 · 心动小游戏</summary>

<p align="center">
  <img src="docs/images/pink.jpg" width="32%" alt="甜 · Pink，个人介绍和抽到的夜市散步">
  <img src="docs/images/purple.jpg" width="32%" alt="酷 · Purple，11 首歌的曲名、艺人、时长与播放设置">
  <img src="docs/images/cyan.jpg" width="32%" alt="柔 · Cyan，心动小游戏与播放中的频谱">
</p>

</details>

## 音乐什么时候加载？

主页用原生 HTML、CSS 和 JavaScript 写成，浏览器端没有第三方运行依赖。偏好[只保存在本机](docs/development.md#键盘动效与隐私)。打开主页或展开歌单，都不会下载音乐。

| 操作 | 浏览器做了什么 |
| --- | --- |
| 打开主页 | 加载 HTML、CSS、主脚本、头像和一张包含 11 个平台图标的 WebP。共 **5 个请求，约 36.5 KiB**。 |
| 开始播放 | 请求当前 MP3，按需加载[频谱模块](src/spectrum.js)。Web Audio 和 Canvas 实时绘制 **28 个频段**。 |
| 预览进度 | 11 首歌共用一张 **1,974 字节**的 [波形图](src/assets/waves.webp)。预览时才加载，无需额外解码音频。 |

数字来自 [构建脚本](tools/build.cjs) 生成的 `dist/build-manifest.json`。初始体积按 WebP 和 Brotli 计算，不含请求头、音乐、频谱模块和波形图。

<a name="development"></a>

## 本地运行

需要 Node.js 20.19 或以上版本，推荐使用与 Netlify 一致的 Node.js 24。预览源码无需安装依赖。

```sh
git clone --depth 1 https://github.com/CARL-JOSEPH-LEE/Website.git
cd Website
npm run dev
```

打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)，点播放即可体验实时频谱。网站源码在 [src/](src/)，[音乐](src/assets/audio/)和[平台图标](src/assets/icons/)分开存放。

<a name="deployment"></a>

## 部署

从 [最新 Release](https://github.com/CARL-JOSEPH-LEE/Website/releases/latest) 下载 `*-dist.zip`，解压后将含 `index.html` 的目录上传到静态主机即可。

本站由 Netlify 从 `main` 构建并发布 `dist/`。开发指南介绍了如何[替换歌单与图标](docs/development.md#更新歌单与图标)、[自行构建](docs/development.md#构建与部署)和[检查改动](docs/development.md#检查改动)。

代码采用 [MIT 许可](LICENSE)。音频、头像和第三方图标需单独确认授权，复用时请换成自己有权使用的素材。
