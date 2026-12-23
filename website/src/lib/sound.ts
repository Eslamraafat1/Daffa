"use client";
/** Sound is off until asked for. Everything is synthesised: no audio files to download. */
export const soundOn = () => { try { return localStorage.getItem("daffa-sound") === "on"; } catch { return false; } };
export const setSound = (v: boolean) => { try { localStorage.setItem("daffa-sound", v ? "on" : "off"); } catch { /* fine */ } if (v) play("tick"); };
let ac: AudioContext | undefined;
export function play(kind: "tick" | "stamp" | "print") {
  if (!soundOn()) return; ac ??= new AudioContext(); const t = ac.currentTime, len = { tick: 0.03, stamp: 0.22, print: 0.05 }[kind], b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** (kind === "stamp" ? 3 : 2);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = kind === "stamp" ? "lowpass" : "bandpass"; f.frequency.value = { tick: 2600, stamp: 220, print: 3800 }[kind]; g.gain.value = kind === "stamp" ? 0.9 : 0.12; s.connect(f).connect(g).connect(ac.destination); s.start(t);
}
