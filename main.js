const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog"),
  article = document.querySelector("article");
const grooves = [
  [
    "Velvet Steps",
    "LO-FI HIP HOP",
    94,
    0,
    38,
    "X..x..x.X.x...x. ....X......xX... ....x.......x... X.x.X.xxX.x.X.xx ..x.......x..... ...x.....x....x.",
  ],
  [
    "After Hours",
    "DEEP HOUSE",
    124,
    2,
    21,
    "X...X...X...X... ....x.......x..x ....X.......X... x.xx..x.x.xx..x. ..X...X...X...X. ...x.....x...x..",
  ],
  [
    "Side Street",
    "UK GARAGE",
    132,
    2,
    52,
    "X......x..X...x. ....X.......X... ....x......xx... x.xX..x.x.xX..xx ..x......x...... .x....x....x..x.",
  ],
  [
    "Heat Wave",
    "AFROBEAT",
    106,
    3,
    24,
    "X..x..X...X..x.. ...x...X....x... ....X.......X... X.xxX.xxX.xxX.xx ......x.......x. .x...X..x..X..x.",
  ],
  [
    "Late Checkout",
    "NEO SOUL",
    78,
    1,
    61,
    "X.....x..x.X.... ....X..x....X..x ............x... X.xx..x.X.xx..x. ....x.........x. ..x.....x..x....",
  ],
  [
    "Tunnel Vision",
    "TECHNO",
    138,
    2,
    5,
    "X...X...X...X... ....X.......X... ...........x..x. xXxxxXxxxXxxxXxx ..x...x...x...x. x..x..x..x..x..x",
  ],
];
function make(id) {
  let [, , bpm, kit, swing, seq] = grooves[id],
    a = seq.split(" ").map((s) => Array.from(s, (c) => ".xX".indexOf(c))),
    b = structuredClone(a);
  b[1].splice(12, 4, 2, 1, 1, 2);
  b[0][14] = 1;
  return {
    id,
    bpm,
    kit,
    swing,
    feel: 18,
    tone: 50,
    drive: 22,
    bank: 0,
    banks: [a, b],
    mute: [],
    solo: [],
  };
}
let state = make(0),
  historyList = [],
  timer;
try {
  state = JSON.parse(localStorage.pocket1) || state;
} catch {}
const pattern = () => state.banks[state.bank],
  audible = (r) =>
    !state.mute[r] && (!state.solo.some(Boolean) || state.solo[r]);
function save() {
  historyList.push(structuredClone(state));
  if (historyList.length > 80) historyList.shift();
}
function toast(t) {
  clearTimeout(timer);
  document.querySelector("output").hidden = false;
  document.querySelector("output").textContent = t;
  timer = setTimeout(
    () => (document.querySelector("output").hidden = true),
    2600,
  );
}
function button(label, fn, parent = article) {
  const el = document.createElement("button");
  el.textContent = label;
  el.onclick = fn;
  parent.append(el);
  return el;
}
function modal(title, body = "") {
  document.querySelector("h2").textContent = title;
  article.textContent = body;
  dialog.showModal();
}
$("close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog && e.offsetX < 0) dialog.close();
};
$("help").onclick = () =>
  modal(
    "Playing Pocket",
    "Click a pad to add or erase a hit. Shift-click or right-click for an accent. Drag across pads to paint. Click an instrument to audition it. M mutes and S solos. Compare A and B live, or copy your groove across before trying Variation. Space toggles playback. Undo recovers edits, even after switching presets. Your last pair of patterns saves locally.",
  );
const grid = $("grid"),
  pads = [],
  rows = [],
  nums = [];
grid.innerHTML = "<small>VOICE</small>";
for (let i = 0; i < 16; i++) {
  const el = document.createElement("span");
  nums.push(el);
  grid.append(el);
  el.className = "num " + (i % 4 ? "" : "beat");
  el.textContent = String(i + 1).padStart(2, "0");
}
let paint = null;
function hit(el, v) {
  const { r, i } = el.dataset;
  pattern()[r][i] = v;
  update();
}
window.onpointerup = window.onpointercancel = () => (paint = null);
grid.onpointermove = (e) => {
  if (paint === null) return;
  let el = document.elementFromPoint(e.clientX, e.clientY);
  if (el?.matches(".pad") && pattern()[el.dataset.r][el.dataset.i] !== paint)
    hit(el, paint);
};
names.forEach((name, r) => {
  let row = document.createElement("div");
  rows.push(row);
  row.className = "row";
  row.style.setProperty("--c", colors[r]);
  grid.append(row);
  button(name, () => sound(samples[r]).start(), row).className = "name";
  for (let k of ["mute", "solo"])
    button(
      k[0].toUpperCase(),
      () => {
        save();
        state[k][r] = !state[k][r];
        update();
      },
      row,
    ).title = k + " " + name;
  for (let i = 0; i < 16; i++) {
    const pad = button(
      "",
      (e) => {
        if (!e.detail) {
          save();
          hit(pad, pattern()[r][i] ? 0 : 1);
        }
      },
      grid,
    );
    pad.dataset.r = r;
    pad.dataset.i = i;
    pad.className = "pad " + (i % 4 ? "" : "beat");
    pad.style.setProperty("--c", colors[r]);
    pads.push(pad);
    pad.oncontextmenu = (e) => e.preventDefault();
    pad.onpointerdown = (e) => {
      e.preventDefault();
      save();
      let old = pattern()[r][i];
      paint = e.shiftKey || e.button === 2 ? (old === 2 ? 1 : 2) : old ? 0 : 1;
      hit(pad, paint);
      if (!source && paint) sound(samples[r]).start();
    };
  }
});
const controls = ["swing", "feel", "tone", "drive"];
for (let key of controls) {
  let label = document.createElement("label");
  label.className = "dial";
  label.innerHTML =
    "<div class=knob></div><div>" +
    key +
    "<strong></strong></div><input type=range id=" +
    key +
    " aria-label=" +
    key +
    ">";
  document
    .querySelector("footer")
    .insertBefore(label, document.querySelector("footer .space"));
  $(key).onpointerdown = save;
  $(key).onkeydown = save;
  $(key).oninput = (e) => {
    state[key] = +e.target.value;
    update();
  };
}
let kitButton = button(
  "",
  () => {
    modal("Drum kit");
    kits.forEach((name, i) =>
      button(name, () => {
        save();
        state.kit = i;
        update();
        dialog.close();
      }),
    );
  },
  $("kit"),
);
function update() {
  $("glue").textContent = "Pocket glue · " + (state.glue ? "On" : "Off");
  $("glue").setAttribute("aria-pressed", !!state.glue);
  refresh();
  try {
    localStorage.pocket1 = JSON.stringify(state);
  } catch {}
  $("undo").disabled = !historyList.length;
  $("bpm").value = state.bpm;
  $("genre").textContent = "0" + (state.id + 1) + " / " + grooves[state.id][1];
  $("preset").textContent = grooves[state.id][0] + " ⌄";
  kitButton.textContent = kits[state.kit] + "　⌄";
  $("a").classList.toggle("sel", !state.bank);
  $("b").classList.toggle("sel", !!state.bank);
  $("copy").textContent = state.bank ? "B → A" : "A → B";
  controls.forEach((k) => {
    let el = $(k);
    el.value = state[k];
    el.parentNode.style.setProperty("--angle", state[k] * 2.7 + "deg");
    el.previousSibling.querySelector("strong").textContent = state[k] + "%";
  });
  rows.forEach((row, r) =>
    ["mute", "solo"].forEach((k, i) =>
      row.children[i + 1].classList.toggle("active", !!state[k][r]),
    ),
  );
  pads.forEach((el, n) => {
    let r = n >> 4,
      i = n % 16,
      v = pattern()[r][i];
    el.classList.toggle("on", !!v);
    el.classList.toggle("accent", v === 2);
    el.classList.toggle("dim", !audible(r));
    el.ariaLabel = names[r] + " " + (i + 1) + " " + ["off", "hit", "accent"][v];
  });
  draw(true);
}
function load(id) {
  save();
  state = make((id + grooves.length) % grooves.length);
  update();
  dialog.close();
}
$("preset").onclick = () => {
  modal("Grooves");
  grooves.forEach(([name, , tempo], i) =>
    button(name + "  ·  " + tempo + " BPM", () => load(i)),
  );
};
$("prev").onclick = () => load(state.id - 1);
$("next").onclick = () => load(state.id + 1);
$("undo").onclick = () => {
  if (historyList.length) {
    state = historyList.pop();
    update();
  }
};
$("clear").onclick = () => {
  save();
  pattern().forEach((row) => row.fill(0));
  update();
};
$("vary").onclick = () => {
  save();
  for (let r = 0; r < 6; r++) {
    let i = 1 + Math.floor(Math.random() * 15);
    if (r < 2 && i % 4 === 0) i++;
    let row = pattern()[r];
    row[i] = row[i] ? 0 : 1;
  }
  update();
};
$("copy").onclick = () => {
  save();
  state.banks[1 - state.bank] = structuredClone(pattern());
  toast("Copied " + $("copy").textContent);
  update();
};
for (let id of ["a", "b"])
  $(id).onclick = () => {
    state.bank = +(id === "b");
    update();
  };
$("play").onclick = () => (source ? stop(false) : start());
$("stop").onclick = () => stop();
function tempo(v) {
  save();
  state.bpm = Math.min(200, Math.max(50, Math.round(v)));
  update();
}
$("bpm").onchange = (e) => tempo(+e.target.value);
let taps = [];
$("tap").onclick = () => {
  let t = performance.now();
  if (t - taps.at(-1) > 1600) taps = [];
  taps.push(t);
  taps = taps.slice(-5);
  if (taps.length > 1) tempo((60000 * (taps.length - 1)) / (t - taps[0]));
  else toast("Keep tapping…");
};
window.onkeydown = (e) => {
  if (dialog.open || e.target.matches("input")) return;
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) $("play").click();
  }
  if ((e.metaKey || e.ctrlKey) && e.key === "z") $("undo").click();
};
const canvas = document.querySelector("canvas"),
  g = canvas.getContext("2d");
canvas.width = 900;
canvas.height = 200;
let lastStep = -2;
function draw(force) {
  const step = source ? Math.floor(position() * 16) : -1;
  if (step !== lastStep || force) {
    lastStep = step;
    [...nums, ...pads].forEach((el, n) =>
      el.classList.toggle("live", n % 16 === step),
    );
    g.clearRect(0, 0, 900, 200);
    for (let j = 0; j < 24; j++) {
      g.beginPath();
      for (let x = 0; x <= 900; x += 3) {
        const u = x / 900,
          t = u * 16,
          energy = pattern().reduce(
            (a, row, r) => a + (audible(r) ? row[Math.floor(t) % 16] : 0),
            0,
          );
        const y =
          88 +
          j * 4.3 -
          (42 + energy * 7) *
            Math.sin(Math.PI * u) ** 2 *
            (1 +
              0.6 * Math.sin(19 * u + j * 0.14) +
              0.25 * Math.sin(46 * u - j * 0.1)) *
            (1 - j / 30);
        g.lineTo(x, y);
      }
      g.strokeStyle =
        "hsl(" + (32 - j * 1.15) + " 100% " + (72 - j * 1.25) + "%)";
      g.lineWidth = 2;
      g.stroke();
    }
    if (step >= 0) {
      g.fillStyle = "#fff";
      g.fillRect((step / 16) * 900, 0, 3, 200);
    }
  }
}
function frame() {
  const meter = $("level");
  meter.value = Math.max(meterPeak(), meter.value * 0.9);
  draw();
  requestAnimationFrame(frame);
}
update();
frame();
const offer = new URL("https://universalaudio.pxf.io/c/6580323/3133407/39245");
offer.searchParams.set("u", "https://www.uaudio.com/cart?item=39735974068313");
offer.searchParams.set("subId1", "com.cp.pocket");
let luna,
  processor,
  licensed = false,
  printing = false;
function rack() {
  const member =
    licensed || (luna?.engine !== "luna" && localStorage.pocketMember);
  $("terms").hidden = !!member;
  $("subscribe").textContent = member
    ? "Mix with UAD →"
    : "Subscribe to Spark ↗";
  document.querySelector(".pitch b").textContent = member
    ? "Your UAD drum bus"
    : "Punchier drums with UAD Spark";
  $("subscribe").onclick = member
    ? spark
    : () => {
        openCart();
        modal(
          "Spark Monthly",
          "If the UA cart didn’t open, copy this partner link into your browser.",
        );
        button("Copy link", async () => {
          try {
            await navigator.clipboard.writeText(offer.href);
            dialog.close();
            toast("Link copied");
          } catch {
            article.textContent = offer.href;
          }
        });
      };
}
$("glue").title =
  "Compare Pocket’s own parallel compression. This is not a UAD plug-in.";
$("glue").onclick = () => {
  save();
  state.glue = !state.glue;
  update();
  if (!source) start();
  toast(
    state.glue
      ? "Pocket compression on · UAD plug-ins run in desktop LUNA"
      : "Pocket compression off",
  );
};
rack();
function check() {
  const ids = [
    "uaudio_ua_1176ln_rev_e",
    "uaudio_neve_1073",
    "uaudio_pultec_eqp-1a",
    "uaudio_ssl_e_channel_strip",
    "uaudio_teletronix_la-2a_silver",
    "uaudio_teletronix_la-2a_gray",
    "uaudio_manley_voxbox",
    "uaudio_a_type_multiband",
    "uaudio_pure_plate",
    "uaudio_emt_140",
    "uaudio_lexicon_224",
  ];
  const found = ids.filter((id) => {
    const p = luna.plugins.byId(id);
    return p?.installed?.value !== false && p?.authorized?.value === true;
  });
  licensed = !!found.length;
  rack();
  processor = found.find((id) => ids.slice(0, 4).includes(id));
  $("spark").textContent = licensed ? "✦  UAD ready" : "✦  UAD Spark";
}
async function connect() {
  try {
    luna = await PocketEngine.connect(
      Luna,
      location,
      !!document.querySelector('meta[name="luna-engine"]'),
    );
    $("status").textContent =
      luna.engine === "luna" ? "LUNA connected" : "LUNA WASM connected";
    if (luna.engine === "luna") {
      await luna.plugins.watch({ recursive: true }).ready;
      check();
      luna.plugins.onAnyChange(check, { props: ["authorized", "installed"] });
    }
  } catch (e) {
    console.error(e);
    $("status").textContent = luna
      ? "Plug-in check unavailable"
      : "Local audio only";
  }
}
connect();
function spark() {
  rack();
  const web = luna?.engine !== "luna";
  if (licensed || (web && localStorage.pocketMember)) {
    modal(
      "Mix your drums",
      processor
        ? "Print with " +
            luna.plugins.byId(processor).name.value +
            " inserted on the new track. Adjust the plug-in in LUNA."
        : "Open your beat in desktop LUNA. Try an 1176 on the drum bus with a slow attack and fast release to bring out the kick.",
    );
    if (processor) button("Print with UAD", () => printLoop(processor));
    if (web)
      button("Reset Spark preference", () => {
        localStorage.removeItem("pocketMember");
        spark();
      });
    return;
  }
  modal(
    "Give the drums punch",
    "Try the UAD 1176 on your drum bus in desktop LUNA. A slow attack lets the hit through, and a fast release brings up the room between hits. Spark includes the 1176 and more UAD plug-ins. Subscribe opens Spark Monthly in your UA cart via a tracked partner link.",
  );
  button("Subscribe to UAD Spark ↗", openCart).className = "primary";
  button("Copy link", async (e) => {
    try {
      await navigator.clipboard.writeText(offer.href);
      e.target.textContent = "Link copied";
    } catch {
      const el = document.createElement("textarea");
      el.value = offer.href;
      article.append(el);
      el.select();
    }
  });
  if (web)
    button("I have Spark", () => {
      localStorage.pocketMember = "yes";
      spark();
    });
}
$("spark").onclick = spark;
function title() {
  return (
    grooves[state.id][0] +
    " " +
    (state.bank ? "B" : "A") +
    " " +
    state.bpm +
    " BPM"
  );
}
function download(blob, ext) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = title() + ext;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function printLoop(plugin, stems = false) {
  if (printing) return;
  if (!events().length) {
    modal("Silent pattern", "Add a hit or unmute a voice before printing.");
    return;
  }
  printing = true;
  stop();
  modal("Printing…", "Opening a new Pocket session in LUNA.");
  const bpm = state.bpm,
    name = title(),
    bytes = wav();
  const tracks = stems
    ? [...new Set(events().map((e) => e.r))]
        .sort()
        .map((r) => ({ name: names[r], bytes: wav(r) }))
    : [{ name, bytes }];
  try {
    await luna.sessions.ready();
    const session = await luna.sessions.create({
      name: "Pocket " + name + " " + Date.now().toString().slice(-6),
    });
    await session.ready();
    const musical = session.musical;
    await musical.ready();
    const row = musical.tempoMap.items[0];
    await row.load();
    await row.tempo.set(bpm);
    for (const { name, bytes } of tracks) {
      const [track] = await session.newTrack({
        name,
        trackType: "audio",
        stemFormat: "mono",
      });
      await track.loadStrip();
      const file = await session.uploadFile({ bytes, name: name + ".wav" });
      await session.insertClip({
        trackUid: track.id,
        sourceUid: file.id,
        startTick: 0,
        stopTick: Luna.TICKS_PER_BEAT * 4,
        sourceStopNs: file.length.value,
      });
      if (plugin && luna.engine === "luna") await track.insert(plugin);
    }
    await session.save({ label: "Pocket loop" });
    modal(
      "Loop printed",
      name +
        " saved in " +
        session.name.value +
        " · " +
        tracks.length +
        " track" +
        (tracks.length > 1 ? "s" : ""),
    );
    if (luna.engine === "wasm") {
      const zip = await luna.zipSession(session);
      button("Download LUNA session (.zip)", () => zip.save()).className =
        "primary";
    }
    if (!licensed && !localStorage.pocketMember)
      button("Mix with UAD Spark", spark);
  } catch (e) {
    console.error(e);
    modal("Print interrupted", e.message + " · You can still export the WAV.");
    button("Save WAV", () => download(bytes, ".wav"));
  } finally {
    printing = false;
  }
}
$("out").onclick = () => {
  modal("Export loop", title() + " · 1 bar · 4/4");
  button("Download WAV  ·  44.1 kHz", () => download(wav(), ".wav")).className =
    "primary";
  button("Download MIDI  ·  GM drums", () => download(midi(), ".mid"));
  if (luna) {
    button("Print to new LUNA session", () => printLoop());
    button("Print separate tracks · pre-drive", () => printLoop(null, true));
    article.append(
      luna.engine === "wasm"
        ? "Download the printed session as a ZIP for desktop LUNA."
        : "Printing opens a new session. Save any open work first.",
    );
  }
  button(licensed ? "UAD processing" : "Mix with UAD Spark", spark);
};

async function openCart() {
  try {
    if (luna?.engine === "luna" && (await luna.gui.available()))
      await luna.gui.openUrl(offer.href);
    else window.open(offer.href, "_blank", "noopener");
  } catch {
    toast("Use Copy link to open in your browser");
  }
}
