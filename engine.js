const PocketEngine = (() => {
  const root = "/apps/luna/wasm/";
  const pinned = "1_0_0_17";

  function engineChoice(loc, { hasEngineMeta = false } = {}) {
    const params = new URLSearchParams(loc.search);
    const host = loc.hostname.toLowerCase();
    if (
      params.has("port") ||
      params.has("engine") ||
      hasEngineMeta ||
      loc.protocol !== "https:" ||
      !host ||
      ["localhost", "127.0.0.1", "[::1]"].includes(host) ||
      host.endsWith(".local")
    )
      return null;
    return { engine: "wasm" };
  }

  async function latestEngineUrl(fetchJson) {
    try {
      const doc = await fetchJson(root + "latest.json");
      const v = doc?.latest?.["1"];
      if (typeof v === "string" && /^1_\d+_\d+_\d+$/.test(v))
        return root + v + "/";
    } catch {
      // Discovery can be unavailable while the versioned engine is still cached.
    }
    return root + pinned + "/";
  }

  async function connect(sdk, loc, hasEngineMeta, request = fetch) {
    const choice = engineChoice(loc, { hasEngineMeta });
    if (!choice) return sdk.connect();
    const engineUrl = await latestEngineUrl(async (url) => {
      const response = await request(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok)
        throw new Error("Engine discovery failed: " + response.status);
      return response.json();
    });
    return sdk.connect({ ...choice, engineUrl });
  }
  return { engineChoice, latestEngineUrl, connect };
})();
if (typeof module !== "undefined") module.exports = PocketEngine;
