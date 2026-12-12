<p align="center">
  <a href="https://8sora8.com/">
    <picture>
      <source media="(max-width: 600px)" srcset="images/social-preview.jpg">
      <img src="images/cover.jpg" width="100%" alt="DJCARL · Little Universe. Get to know me through a song.">
    </picture>
  </a>
</p>

<p align="center">
  <strong><a href="https://8sora8.com/">▶ Visit 8sora8.com</a></strong> · <a href="#run-locally">Run locally</a> · <a href="../README.md" lang="zh-CN">简体中文</a>
</p>

# DJCARL · Little Universe

I'm DJCARL (李忠恕). I write code, compete in programming contests and write poetry. If you want to know what I listen to, press **▶** at the bottom of [my homepage](https://8sora8.com/).

The first track is *ENDLESS DREAM* by shiki. Click the **track title** to open the 11-song playlist. For a quieter ending, skip to Nobuyuki Tsujii playing Ravel’s *Jeux d’eau*.

> Each of the 11 rings on the cover traces the changing volume of one track.

## Listening guide

<a href="https://8sora8.com/"><img src="images/desktop.jpg" width="100%" alt="The Purple desktop theme. The player shows a live spectrum at 1:48 and a waveform preview at 3:00."></a>

The song is playing at **1:48**. Hovering over **3:00** shows the dynamics of that passage while the song keeps playing. On a phone, drag the slider to preview and release to seek.

- Pick **Pink**, **Purple** or **Cyan** at the top of the page. The playlist also has volume, mute and motion controls. The main spectrum stays visible when you turn decorative effects off.
- In the playlist, use the arrow keys to move, `Home` or `End` to jump, `Enter` to play and `Esc` to close.
- Browse the links to code, competitions and poetry. The Chinese-language prompts offer date ideas, conversation starters and challenges, each shuffled in separate rounds.

<details>
<summary><strong>On a phone</strong> · Profile, playlist and conversation prompts</summary>

<p align="center">
  <img src="images/pink.jpg" width="32%" alt="Pink theme with a night market date idea">
  <img src="images/purple.jpg" width="32%" alt="Purple theme showing all 11 tracks and playback settings">
  <img src="images/cyan.jpg" width="32%" alt="Cyan theme with a conversation prompt and live spectrum">
</p>

</details>

## How it works

The site runs on HTML, CSS and vanilla JavaScript. All runtime assets come from the same origin. Preferences stay in local storage. With JavaScript disabled, the profile, links and direct audio links remain available.

| When | What loads |
| --- | --- |
| First visit | HTML, CSS, the main script, the avatar and a single sheet of 11 icons. **5 requests, about 36.5 KiB** with Brotli and WebP. |
| Playback | The selected MP3. Once playback starts, [the visualizer](../src/spectrum.js) can use Web Audio and Canvas to draw 28 frequency bands in real time. |
| Seek preview | A [1,974-byte waveform sheet](../src/assets/waves.webp) shared by all tracks. [The media tool](../tools/prepare-media.cjs) measures 320 intervals per song ahead of time. |

The initial size comes from `page` in `dist/build-manifest.json`. It excludes headers, music, the visualizer and the preview sheet. Opening the playlist alone makes no audio request.

## Run locally

Use Node.js 20.19 or newer. Node.js 24 matches [Netlify](../netlify.toml). Source preview works without installing packages.

```sh
git clone --depth 1 https://github.com/CARL-JOSEPH-LEE/Website.git
cd Website
npm run dev
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Use HTTP or HTTPS for Web Audio visualization. The site lives in [src/](../src/), with separate folders for [audio](../src/assets/audio/) and [platform icons](../src/assets/icons/).

## Deploy

For a ready-to-deploy copy, download `*-dist.zip` from the [latest release](https://github.com/CARL-JOSEPH-LEE/Website/releases/latest). Extract it and publish the folder containing `index.html` on a static host.

To build from source and preview the result, stop the dev server first.

```sh
npm ci --omit=dev
npm run build
npm run preview
```

Netlify builds `main` and publishes `dist/`. See the [development guide in Chinese](development.md) for playlist edits, media preparation, deployment and checks.

The [MIT license](../LICENSE) covers the code. Audio, avatars and third-party icons have separate rights. Use assets you have permission to publish.
