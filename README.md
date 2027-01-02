<p align="center">
  <a href="https://8sora8.com/">
    <picture>
      <source media="(max-width: 600px)" srcset="docs/images/social-preview.jpg">
      <img src="docs/images/cover.jpg" width="100%" alt="DJCARL · 李忠恕的小宇宙。认识我，从一首歌开始。">
    </picture>
  </a>
</p>

<p align="center">
  <strong><a href="https://8sora8.com/">▶ 在线体验</a></strong> · <a href="#本地运行">本地运行</a> · <a href="docs/development.md">开发指南</a> · <a href="https://github.com/CARL-JOSEPH-LEE/Website/releases/latest">下载部署包</a> · <a href="docs/README.en.md" lang="en">English</a>
</p>

# DJCARL · 小宇宙

我是李忠恕，也叫 DJCARL。我写代码、打比赛，也写诗。这是我的[个人主页](https://8sora8.com/)，底部有一台收着 11 首歌的私藏电台。

如果只听一小段，试试 [Sunday Club 的《Healing Dream》，从 **1:48** 听起](https://8sora8.com/#track=9&t=108)。打开后，点底部的 **▶** 就行。想从头逛完整张歌单，可以从 [shiki 的《ENDLESS DREAM》](https://8sora8.com/#track=1) 出发，最后听[辻井伸行弹拉威尔的《水之嬉戏》](https://8sora8.com/#track=11)。

> 封面上的 11 道星环，每一道都描出了歌单里一首曲子的音量起伏。

## 把喜欢的那一秒发给朋友

<a href="https://8sora8.com/#track=9&amp;t=155"><img src="docs/images/desktop.jpg" width="100%" alt="酷 · Purple 桌面主页。播放器正放到 Healing Dream 的 2:35，鼠标悬停预览 9:47 附近的波形。"></a>

截图里，音乐播到 **2:35**，鼠标停在 **9:47**。悬停可以先看看那一段的波形，手机上拖动预览、松手跳转。

- **分享**　点曲名打开歌单。「复制歌曲链接」让朋友从头听，「复制 2:35」把朋友带到[截图里的那一秒](https://8sora8.com/#track=9&t=155)。两种链接都等对方按下播放。
- **续听**　下次用同一浏览器打开[主页](https://8sora8.com/)，电台会记得上次听到哪里。打开朋友发来的链接时，优先使用链接里的曲目和时间。
- **换个顺序**　在列表循环、单曲循环和随机播放间切换。随机模式每轮听完再洗牌，按「上一首」能回到刚才那首歌。

<details>
<summary><strong>手机上的三种心情</strong>　个人主页 · 私藏电台 · 心动小游戏</summary>

<p align="center">
  <img src="docs/images/pink.jpg" width="32%" alt="甜 · Pink，个人简介、星球和咖啡馆约会灵感">
  <img src="docs/images/purple.jpg" width="32%" alt="酷 · Purple，歌单、随机播放、复制 1:48 链接和音量设置">
  <img src="docs/images/cyan.jpg" width="32%" alt="柔 · Cyan，个人链接、心动小游戏和实时频谱">
</p>

</details>

## 边听边逛

- 从「我的链接」找到我的 GitHub、洛谷、Kaggle 和中国诗歌网。我的学术档案在 [ORCID](https://orcid.org/0009-0000-8241-0182)，论文可以在 [aiXiv](https://aixiv.online/user/ZhongshuLi)、OpenAlex、[Semantic Scholar](https://www.semanticscholar.org/author/Zhongshu-Li/2606379765) 和 Hexagon 上找到。[Delphi.science](https://delphi.science/authors/zhongshu-li) 还列出了 AI 引用。「竞赛荣誉」里有我的第一届 CACC 总决赛证书，安全赛道第十名、银奖。
- 抽个约会灵感，或从「你最难忘的一首歌是哪首？」聊起。开场白、问题和挑战都可以复制。
- 在页面顶部切换 Pink、Purple、Cyan，星球和播放器也会跟着换色。歌单里可以调音量、静音或关闭氛围动效，关掉装饰后仍能看到主频谱。

## 音乐什么时候加载？

主页用原生 HTML、CSS 和 JavaScript 写成。播放位置和偏好[只保存在本机](docs/development.md#键盘动效与隐私)。打开主页、分享链接或歌单，都不会下载音乐。

| 操作 | 浏览器加载的内容 |
| --- | --- |
| 初次打开 | HTML、CSS、主脚本、头像和一张含 17 个平台图标的合图。共 **5 个请求**，普通屏约 **35.9 KiB**，高分屏约 **41.5 KiB**。 |
| 开始播放 | 当前 MP3。支持 Web Audio 时，按需加载[频谱模块](src/spectrum.js)，实时绘制 28 个频段。 |
| 预览进度 | 11 首歌共用一张 **1,974 字节**的[波形图](src/assets/waves.webp)，无需额外解码音频。 |

体积取自[线上构建清单](https://8sora8.com/build-manifest.json)，按 Brotli 和 WebP 计算，未计入请求头和后两行的按需资源。详见[计算方法](docs/development.md#读取构建体积)和[更新记录](CHANGELOG.md)。

<a name="development"></a>

## 本地运行

需要 Node.js 20.19 或以上版本，推荐使用与 Netlify 一致的 Node.js 24。预览源码无需安装依赖。

```sh
git clone --depth 1 https://github.com/CARL-JOSEPH-LEE/Website.git
cd Website
npm run dev
```

打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)，点击播放即可体验实时频谱。网站源码在 [src/](src/)，[音乐](src/assets/audio/)和[平台图标](src/assets/icons/)分开存放。

<a name="deployment"></a>

## 部署

从 [最新 Release](https://github.com/CARL-JOSEPH-LEE/Website/releases/latest) 下载 `*-dist.zip` 和 `SHA256SUMS.txt`，核对 SHA-256 后解压，将含 `index.html` 的目录上传到静态主机。

本站由 Netlify 从 `main` 构建并发布 `dist/`。开发指南介绍了如何[替换歌单与图标](docs/development.md#更新歌单与图标)、[自行构建](docs/development.md#构建与部署)和[生成部署包](docs/development.md#生成部署包)。

代码采用 [MIT 许可](LICENSE)。音频、头像和第三方图标需单独确认授权，复用时请换成自己有权使用的素材。
