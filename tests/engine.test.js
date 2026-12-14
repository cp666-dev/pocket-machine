const { test } = require("node:test");
const assert = require("node:assert/strict");
const { connect } = require("../engine");
const host =
  "https://universe-sites.stage.uaudio.com/sites/com.cp.pocket/index.html";
const sdk = { connect: (...args) => args };
for (const url of [
  host + "?port=",
  host + "?engine=luna",
  "http://example.org",
  "https://localhost:5000",
  "https://127.0.0.1",
  "https://[::1]",
  "https://dev.local",
  "file:///index.html",
  "luna://app/",
])
  test("SDK default " + url, async () => {
    assert.deepEqual(await connect(sdk, new URL(url), false, null), []);
  });
test("ejected page keeps SDK default", async () =>
  assert.deepEqual(await connect(sdk, new URL(host), true, null), []));
test("hosted page selects newest major 1", async () => {
  let path;
  const args = await connect(
    sdk,
    new URL(host + "?mix=a"),
    false,
    async (url) => {
      path = url;
      return {
        ok: true,
        json: () => ({ latest: { 1: "1_0_12_23", 2: "2_0_0_0" } }),
      };
    },
  );
  assert.equal(path, "/apps/luna/wasm/latest.json");
  assert.deepEqual(args, [
    { engine: "wasm", engineUrl: "/apps/luna/wasm/1_0_12_23/" },
  ]);
});
for (const [name, request] of Object.entries({
  offline: async () => {
    throw Error();
  },
  http: async () => ({ ok: false }),
  malformed: async () => ({
    ok: true,
    json: () => ({ latest: { 1: "../x" } }),
  }),
  missing: async () => ({ ok: true, json: () => ({}) }),
}))
  test("pinned fallback " + name, async () => {
    assert.deepEqual(await connect(sdk, new URL(host), false, request), [
      { engine: "wasm", engineUrl: "/apps/luna/wasm/1_0_0_17/" },
    ]);
  });
