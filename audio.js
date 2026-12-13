const rate = 44100,
  names = ["Kick", "Snare", "Clap", "Hi-hat", "Open hat", "Perc"],
  colors = ["#ff724d", "#ffa75b", "#f5d56f", "#81dcb8", "#72bef5", "#b29af3"],
  kits = ["Analog 80", "Dusty Tape", "Club 909", "Glass FM"];
const sin = (x) => Math.sin(2 * Math.PI * x);
function synth(row, kit, tone) {
  let seed = 883,
    low = 0,
    last = 0;
  const data = new Float32Array(rate * 0.8),
    pitch = [1, 0.84, 1.13, 1.42][kit] * 2 ** ((tone - 50) / 180);
  for (let i = 0; i < data.length; i++) {
    const t = (i / rate) * pitch,
      n = (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
    low += 0.37 * (n - low);
    const high = n - last;
    last = n;
    const env = (s) => Math.exp(-t / s),
      bell = (f, m) => sin(f * t + m * (1 - env(0.023)));
    let x = [
      0.74 * bell(49, 2.6) * env(0.17) + 0.23 * n * env(0.003),
      (0.44 * bell(181, 0.85) + 0.17 * sin(334 * t)) * env(0.064) +
        0.52 * (n - low) * env(0.092),
      0.42 *
        (n - low) *
        (env(0.12) + 1.5 * Math.exp(-(t % 0.012) / 0.004) * (t < 0.036)),
      0.22 * high * env(0.032),
      0.17 * (high + 0.3 * sin(6211 * t) * sin(4353 * t)) * env(0.15),
      0.45 * bell(407, 1.1) * env(0.067) +
        0.21 * sin(628 * t) * env(0.041) +
        0.19 * n * env(0.007),
    ][row];
    if (kit === 3)
      x += 0.16 * sin(330 * t + sin(576 * t) * env(0.1)) * env(0.15);
    data[i] =
      Math.tanh(x * [1, 1.7, 1.35, 1][kit]) *
      Math.min(1, i / 14, (data.length - i) / 600);
  }
  return data;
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
  for (let { r, time, gain } of events()) {
    if (voice !== undefined && voice !== r) continue;
    let start = Math.round(time * rate);
    samples[r].forEach((x, i) => (mix[(start + i) % mix.length] += x * gain));
  }
  return mix.map((x) =>
    voice !== undefined
      ? x * 0.62
      : Math.tanh(x * (0.96 + state.drive * 0.032)) * 0.91,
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
    samples = names.map((_, i) => synth(i, state.kit, state.tone));
    stamp = key;
  }
  if (source) start();
}
function position() {
  return source
    ? ((((ctx.currentTime - origin) / source.buffer.duration) % 1) + 1) % 1
    : paused;
}
function sound(data) {
  ctx ??= new AudioContext();
  ctx.resume();
  const node = ctx.createBufferSource();
  node.buffer = ctx.createBuffer(1, data.length, rate);
  node.buffer.copyToChannel(data, 0);
  node.connect(ctx.destination);
  return node;
}
function start() {
  const node = sound(render());
  node.loop = true;
  const pos = position(),
    now = ctx.currentTime;
  node.disconnect();
  node.level = ctx.createGain();
  node.connect(node.level).connect(ctx.destination);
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
