// Background music and click sounds, shared by both versions of the site.
// campfire.mp3 is "A Small Fire Will Do (Calming Loop)" by Cal McEachern, CC0:
// https://opengameart.org/content/a-small-fire-will-do-calming-loop
// The song is 64 s long. The file has an extra half second of the song at each end, so the loop has no gap.
const LENGTH = 64, EXTRA = .5, VOLUME = .55;

// Browsers only allow sound after a click, tap or key press, so call play() from one of those.
export function createPlayer(src) {
  let ac, music, loading, on = false;
  const sync = () => { if (ac) (on && !document.hidden ? ac.resume() : ac.suspend()).catch(() => {}); };
  document.addEventListener('visibilitychange', sync);

  async function load() {
    const res = await fetch(src); if (!res.ok) throw new Error(`${src}: ${res.status}`);
    const node = ac.createBufferSource();
    node.buffer = await ac.decodeAudioData(await res.arrayBuffer());
    node.loop = true; node.loopStart = EXTRA / 2; node.loopEnd = EXTRA / 2 + LENGTH;
    node.connect(music); node.start(0, EXTRA);
  }
  return {
    play() {
      on = true;
      if (!ac) { ac = new AudioContext(); music = ac.createGain(); music.gain.value = VOLUME; music.connect(ac.destination); }
      sync();
      loading ??= load().catch(e => { loading = undefined; console.warn('Music unavailable.', e); });
    },
    stop() { on = false; sync(); },
    // Fade the music out and back in, for the rhythm game
    duck(quiet) { music?.gain.setTargetAtTime(quiet ? 0 : VOLUME, ac.currentTime, .25); },
    // A short wooden tick
    click() {
      if (!on) return;
      const t = ac.currentTime;
      for (const [from, to, vol, len] of [[1500, 620, .16, .045], [320, 150, .2, .07]]) {
        const o = ac.createOscillator(), v = ac.createGain();
        o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
        v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
      }
    },
  };
}
