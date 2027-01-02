<p align="center">
  <a href="https://8sora8.com/">
    <picture>
      <source media="(max-width: 600px)" srcset="images/social-preview.jpg">
      <img src="images/cover.jpg" width="100%" alt="DJCARL · Little Universe. Get to know me through a song.">
    </picture>
  </a>
</p>

<p align="center">
  <strong><a href="https://8sora8.com/">▶ Visit 8sora8.com</a></strong> · <a href="#run-locally">Run locally</a> · <a href="https://github.com/CARL-JOSEPH-LEE/Website/releases/latest">Download the site</a> · <a href="../README.md" lang="zh-CN">简体中文</a>
</p>

# DJCARL · Little Universe

I’m DJCARL (李忠恕). I write code, compete in programming contests and write poetry. At the bottom of [my homepage](https://8sora8.com/) there’s a little radio with 11 tracks I’ve picked.

If you only have a minute, try [*Healing Dream* by Sunday Club at **1:48**](https://8sora8.com/#track=9&t=108). Press **▶** when you’re ready. For the full playlist, start with [*ENDLESS DREAM* by shiki](https://8sora8.com/#track=1) and finish with [Nobuyuki Tsujii playing Ravel’s *Jeux d’eau*](https://8sora8.com/#track=11).

> Each of the 11 rings on the cover traces the changing volume of one track.

## Share a moment in a song

<a href="https://8sora8.com/#track=9&amp;t=155"><img src="images/desktop.jpg" width="100%" alt="The Purple desktop theme. Healing Dream is playing at 2:35, with a waveform preview at 9:47."></a>

In the screenshot, the song is playing at **2:35**. Hovering over **9:47** shows the waveform there while the song keeps playing. On a phone, drag to preview and release to seek.

- **Share a track or a timestamp.** Tap the track title to open the playlist. Choose **复制歌曲链接** to share the whole song or **复制 2:35** to share [the moment shown above](https://8sora8.com/#track=9&t=155). The listener presses play to start.
- **Pick up where you left off.** Open [the homepage](https://8sora8.com/) again in the same browser to resume. A shared link takes precedence over the saved position.
- **Choose a playback mode.** Switch between repeat all, repeat one and shuffle. Shuffle plays each track once per round. Previous takes you back through the tracks you heard.

<details>
<summary><strong>On a phone</strong> · Profile, playlist and conversation prompts</summary>

<p align="center">
  <img src="images/pink.jpg" width="32%" alt="Pink theme with a ringed planet and a coffee date suggestion">
  <img src="images/purple.jpg" width="32%" alt="Purple playlist with shuffle, a share button for 1:48 and volume controls">
  <img src="images/cyan.jpg" width="32%" alt="Cyan theme with personal links, a conversation prompt and live spectrum">
</p>

</details>

## While you listen

- Pick **Pink**, **Purple** or **Cyan** at the top. The playlist has volume, mute and motion controls. Turning off decorative effects keeps the main spectrum visible.
- Use the arrow keys in the track list, `Home` or `End` to jump, `Enter` to play and `Esc` to close.
- Explore my code, competitions and poetry. Visit my [ORCID profile](https://orcid.org/0009-0000-8241-0182) or find my papers on [aiXiv](https://aixiv.online/user/ZhongshuLi), OpenAlex, [Semantic Scholar](https://www.semanticscholar.org/author/Zhongshu-Li/2606379765) and Hexagon. [Delphi.science](https://delphi.science/authors/zhongshu-li) also lists AI citations. The Chinese prompts include date ideas, conversation starters and challenges you can copy.

## What loads when

The site uses HTML, CSS and vanilla JavaScript. Preferences and playback position stay in your browser. Opening a shared link or browsing the playlist makes no audio request. With JavaScript disabled, the profile, personal links and direct audio links remain available.

| Action | Resources |
| --- | --- |
| Open the page | HTML, CSS, the main script, the avatar and one sheet of 17 icons. **5 requests**, about **35.9 KiB** at 1× or **41.5 KiB** on higher-density screens. |
| Press play | The selected MP3. Where Web Audio is available, the [visualizer](../src/spectrum.js) draws 28 frequency bands in real time. |
| Preview a passage | A [1,974-byte waveform sheet](../src/assets/waves.webp) shared by all tracks. The [media tool](../tools/prepare-media.cjs) measures 320 intervals per song ahead of time. |

The initial sizes come from `page` in the [live build manifest](https://8sora8.com/build-manifest.json) and assume Brotli and WebP. They exclude HTTP headers and the on-demand resources in the last two rows.

## Run locally

Use Node.js 20.19 or newer. Node.js 24 matches [Netlify](../netlify.toml). Source preview works without installing packages.

```sh
git clone --depth 1 https://github.com/CARL-JOSEPH-LEE/Website.git
cd Website
npm run dev
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Use HTTP or HTTPS for Web Audio visualization. The site lives in [src/](../src/), with separate folders for [audio](../src/assets/audio/) and [platform icons](../src/assets/icons/).

## Deploy

Download `*-dist.zip` and `SHA256SUMS.txt` from the [latest release](https://github.com/CARL-JOSEPH-LEE/Website/releases/latest). Verify the SHA-256 checksum, extract the archive and publish the folder containing `index.html` on a static host.

To build from source and preview the result, stop the dev server first.

```sh
npm ci --omit=dev
npm run build
npm run preview
```

Netlify builds `main` and publishes `dist/`. To make a deployment archive locally, run `npm ci` with development dependencies and then `npm run release:pack`. The ZIP and checksum will be in `release/`. See the [development guide in Chinese](development.md) for playlist edits, media preparation and checks.

The [MIT license](../LICENSE) covers the code. Audio, avatars and third-party icons have separate rights. Use assets you have permission to publish.
