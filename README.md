# Pocket

Six sample-based drum voices, two pattern banks and a one-bar loop. Space plays or pauses. Drag to paint, Shift-click to accent. Click a voice to audition it. Switching presets replaces both banks. Undo restores them.

![Pocket](screenshot.png)

## Build

Use Node 22 and LUNA Builder SDK 3.1.3.93. The npm file dependency assumes a checkout in ~/.2code/projects and the SDK in ~/Library/Application Support/LUNA Builder SDK. Adjust the relative path for other layouts.

```sh
npm install
npm run web
python3 ../pocket-web/serve.py --port 8836
```

Open in desktop Chrome. The included Python server sets the isolation headers for WASM. Run `npx ua-builder install` for desktop development or `npm run pack` for a local installer.

## Signal path

Web Audio previews a circular buffer at 44.1 kHz. The WAV uses the same mix and drive. MIDI exports channel 10 note events at 480 PPQ with timing and velocity changes. Printing creates a new LUNA session at the loop tempo. Separate tracks omit the nonlinear bus processing and use fixed headroom. The browser can download the saved session ZIP.

## Spark

The desktop check observes authorized, installed plug-ins. This does not establish subscription billing status. The web preference is self-reported. The monthly cart uses the Golden Ears and Vocal Doctor partner campaign with subId1=com.cp.pocket. Confirm production attribution with the partner before distribution.

## Samples

The four kits in bank.js contain 44.1 kHz mono 16-bit PCM one-shots, trimmed, gain-balanced and layered from the [Clipabay Free Drum Kit](https://clipabay.com/free-drum-kit) by Black Ribbon Studios and [TR-808 recordings](https://github.com/tidalcycles/sounds-tr808-fischer) by Michael Fischer. Both collections are CC0. Licence files are in licenses/. Pocket glue is a native parallel compressor on the mixed output only.

## Universe sites

The latest release includes Pocket.lunaaddon. Serve the extracted files under /sites/com.cp.pocket/ with COOP same-origin and COEP require-corp. Hosted HTTPS pages discover major version 1 from /apps/luna/wasm/latest.json and fall back to 1_0_0_17. Desktop, local and ejected pages retain SDK selection. Run npm test for routing tests.

Before releasing, use a clean Chrome profile with LUNA closed and the raw release files behind the staging origin. Verify both discovery and an unavailable latest.json, check that playback moves the output meter, and print separate tracks. Confirm the archive contains the session. Check the live URL again after deployment.
