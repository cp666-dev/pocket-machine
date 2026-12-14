const rate = 44100,
  names = ["Kick", "Snare", "Clap", "Hi-hat", "Open hat", "Perc"],
  colors = ["#ff724d", "#ffa75b", "#f5d56f", "#81dcb8", "#72bef5", "#b29af3"],
  kits = ["Break Room", "Fischer 808", "Club Press", "Palm Springs"];
function sampleVoice(row, kit, tone) {
  const raw = drumBank[kit][row],
    speed = 2 ** ((tone - 50) / 190);
  return Float32Array.from(
    { length: Math.floor((raw.length - 1) / speed) },
    (_, i) => {
      const pos = i * speed,
        n = Math.floor(pos);
      return (raw[n] + (raw[n + 1] - raw[n]) * (pos - n)) / 32768;
    },
  );
}
function events() {
  let list = [];
  for (let r = 0; r < 6; r++)
    if (audible(r))
      pattern()[r].forEach((v, i) => {
        if (!v) return;
        const jitter = Math.sin(i * 17 + r * 5) * state.feel * 0.00014;
        list.push({
          r,
          time: Math.max(
            0,
            ((i + ((i % 2) * state.swing) / 150) * 15) / state.bpm + jitter,
          ),
          gain:
            (v === 2 ? 1 : 0.71) *
            (1 - state.feel * 0.002 * (1 + Math.sin(i * 9 + r))),
        });
      });
  return list.sort((a, b) => a.time - b.time);
}
function render(voice) {
  let mix = new Float32Array(Math.round((rate * 240) / state.bpm));
  const hits = events();
  for (let { r, time, gain } of hits) {
    if (voice !== undefined && voice !== r) continue;
    let start = Math.round(time * rate);
    let end = samples[r].length;
    if (r === 4) {
      for (const hat of hits.filter((h) => h.r === 3)) {
        let distance =
          (Math.round(hat.time * rate) - start + mix.length) % mix.length;
        if (distance > rate * 0.03) end = Math.min(end, distance + 280);
      }
    }
    for (let i = 0; i < end; i++)
      mix[(start + i) % mix.length] +=
        samples[r][i] * gain * Math.min(1, (end - i) / 280);
  }
  if (voice === undefined && state.glue) {
    // Warm up the detector for one cycle so the release crosses the loop boundary.
    let env = 0;
    for (let i = 0; i < mix.length * 2; i++) {
      const n = i % mix.length,
        x = mix[n];
      env += (Math.abs(x) - env) * (Math.abs(x) > env ? 0.004 : 0.00022);
      if (i >= mix.length)
        mix[n] = x * (0.38 + 0.95 * Math.min(1, (0.113 / env) ** 0.72));
    }
  }
  return mix.map((x) =>
    voice !== undefined
      ? x * 0.62
      : Math.tanh(x * (1.05 + state.drive * 0.015)) * 0.91,
  );
}
function wav(voice) {
  let data = render(voice),
    buf = new ArrayBuffer(44 + 2 * data.length),
    view = new DataView(buf);
  function write(offset, str) {
    [...str].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt()));
  }
  write(0, "RIFF");
  write(8, "WAVEfmt ");
  write(36, "data");
  for (let [i, v] of [
    [4, buf.byteLength - 8],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, buf.byteLength - 44],
  ])
    view.setUint32(i, v, true);
  for (let [i, v] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    view.setUint16(i, v, true);
  data.forEach((v, i) =>
    view.setInt16(44 + 2 * i, Math.round(v * 32767), true),
  );
  return new Blob([buf], { type: "audio/wav" });
}
function midi() {
  const tempo = Math.round(60000000 / state.bpm),
    bytes = [0, 255, 81, 3, tempo >> 16, tempo >> 8, tempo];
  let tick = 0;
  function advance(next) {
    let d = next - tick;
    if (d >= 128) bytes.push(128 | (d >> 7));
    bytes.push(d & 127);
    tick = next;
  }
  events()
    .flatMap(({ r, time, gain }) => {
      let start = Math.round(time * state.bpm * 8);
      return [
        [start, r, Math.round(gain * 125)],
        [start + 36, r, 0],
      ];
    })
    .sort((a, b) => a[0] - b[0])
    .forEach(([at, r, v]) => {
      advance(at);
      bytes.push(153, [36, 38, 39, 42, 46, 50][r], v);
    });
  advance(1920);
  bytes.push(255, 47, 0);
  return new Blob(
    [
      new Uint8Array([
        77,
        84,
        104,
        100,
        0,
        0,
        0,
        6,
        0,
        0,
        0,
        1,
        1,
        224,
        77,
        84,
        114,
        107,
        0,
        0,
        bytes.length >> 8,
        bytes.length,
        ...bytes,
      ]),
    ],
    { type: "audio/midi" },
  );
}
let ctx,
  source,
  origin,
  paused = 0,
  samples = [],
  stamp = "";
function refresh() {
  const key = state.kit + "/" + state.tone;
  if (stamp !== key) {
    samples = names.map((_, i) => sampleVoice(i, state.kit, state.tone));
    stamp = key;
  }
  if (source) start();
}
function position() {
  return source
    ? ((((ctx.currentTime - origin) / source.buffer.duration) % 1) + 1) % 1
    : paused;
}
let analyser, waveform;
function meterPeak() {
  if (!analyser) return 0;
  analyser.getFloatTimeDomainData(waveform);
  let peak = 0;
  for (const value of waveform) peak = Math.max(peak, Math.abs(value));
  return peak;
}
function sound(data) {
  ctx ??= new AudioContext();
  ctx.resume();
  if (!analyser) {
    analyser = ctx.createAnalyser();
    waveform = new Float32Array(analyser.fftSize);
    analyser.connect(ctx.destination);
  }
  const node = ctx.createBufferSource();
  node.buffer = ctx.createBuffer(1, data.length, rate);
  node.buffer.copyToChannel(data, 0);
  node.connect(analyser);
  return node;
}
function start() {
  const node = sound(render());
  node.loop = true;
  const pos = position(),
    now = ctx.currentTime;
  node.disconnect();
  node.level = ctx.createGain();
  node.connect(node.level).connect(analyser);
  if (source) {
    fadeOut();
    node.level.gain.setValueAtTime(0, now);
    node.level.gain.linearRampToValueAtTime(1, now + 0.008);
  }
  source = node;
  origin = now - pos * node.buffer.duration;
  node.start(0, pos * node.buffer.duration);
  $("play").textContent = "Ⅱ";
  $("play").ariaLabel = "Pause";
}
function fadeOut() {
  const level = source.level.gain,
    now = ctx.currentTime;
  level.cancelScheduledValues(now);
  level.setValueAtTime(level.value, now);
  level.linearRampToValueAtTime(0, now + 0.008);
  source.stop(now + 0.009);
}
function stop(reset = true) {
  paused = reset ? 0 : position();
  if (source) fadeOut();
  source = null;
  $("play").textContent = "▶";
  $("play").ariaLabel = "Play";
}
