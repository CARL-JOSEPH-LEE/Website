// Pure listening rules. The same classic script works from file:// and in the
// development server. Production bundles it into app.js before minification.
const createStation = (tracks, storage, random = Math.random) => {
  const ids = tracks.map(track => track.src.split("/").pop().slice(0, -4));
  const count = ids.length;
  const modes = ["list", "one", "shuffle"];
  const modeKey = "playMode";
  let mode = storage.getItem(modeKey);
  if (!modes.includes(mode)) mode = "list";

  // Positions in the UI start at one. Bookmarks and shared fragments use the
  // stable MP3 basename, so moving a song in the catalogue cannot retarget it.
  const position = (number, seconds) => {
    const duration = tracks[number - 1].seconds;
    return Number.isSafeInteger(seconds) && seconds > 0 && seconds < duration ? seconds : 0;
  };
  const parse = hash => {
    const fields = /^#track=([1-9]\d*)(?:&t=(\d+))?$/.exec(hash);
    if (!fields) return null;
    const number = ids.indexOf(fields[1]) + 1;
    return number ? { number, seconds: position(number, Number(fields[2])) } : null;
  };
  const fragment = (number, time = 0) => {
    const seconds = position(number, Math.floor(time));
    return "#track=" + ids[number - 1] + (seconds ? "&t=" + seconds : "");
  };
  const restore = hash => {
    const explicit = parse(hash);
    if (explicit) return explicit;
    const saved = parse(storage.getItem("radioBookmark"));
    if (saved) return saved;
    const number = Number(storage.getItem("trackIndex"));
    return { number: Number.isInteger(number) && number >= 1 && number <= count ? number : 1, seconds: 0 };
  };
  let previousBookmark, previousNumber;
  const remember = (number, time) => {
    // Do not resume into the final few seconds of a track.
    const seconds = time >= 5 && time < tracks[number - 1].seconds - 5 ? Math.floor(time) : 0;
    const bookmark = fragment(number, seconds);
    if (bookmark !== previousBookmark) {
      storage.setItem("radioBookmark", bookmark);
      previousBookmark = bookmark;
    }
    if (number !== previousNumber) {
      storage.setItem("trackIndex", String(number)); // compatible with v1.2
      previousNumber = number;
    }
  };

  // Keep the previous and following shuffled rounds for reversible navigation.
  // Each full round includes every song once, with no repeat across a boundary.
  let history = [], cursor = 0;
  const round = (neighbour, include = true) => {
    const songs = ids.map((_, i) => i + 1).filter(number => include || number !== neighbour);
    for (let i = songs.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const song = songs[i];
      songs[i] = songs[j];
      songs[j] = song;
    }
    if (songs[0] === neighbour && songs.length > 1) {
      const j = 1 + Math.floor(random() * (songs.length - 1));
      songs[0] = songs[j];
      songs[j] = neighbour;
    }
    return songs;
  };
  const reset = () => { history = []; cursor = 0; };
  const cycle = () => {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length];
    storage.setItem(modeKey, mode);
    reset();
    return mode;
  };
  const step = (current, direction, ended = false) => {
    if (count === 1 || (ended && mode === "one")) return current;
    if (mode !== "shuffle") return (current - 1 + count + direction) % count + 1;
    if (history[cursor] !== current) {
      history = [current, ...round(current, false)];
      cursor = 0;
    }
    cursor += direction;
    if (cursor === history.length) {
      history.push(...round(current));
      if (history.length > count * 3) { history.splice(0, count); cursor -= count; }
    } else if (cursor < 0) {
      history.unshift(...round(current).reverse());
      if (history.length > count * 3) history.length = count * 3;
      cursor += count;
    }
    return history[cursor];
  };
  return { restore, parse, fragment, remember, mode: () => mode, cycle, step, reset };
};

if (typeof module !== "undefined") module.exports = { createStation };
