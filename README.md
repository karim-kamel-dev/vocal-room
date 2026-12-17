# Vocal Room

An offline vocal recorder for Android: record one take, shape it with effects, EQ, compression, room
sound and a master chain, sing over a backing track, and save the result as one WAV. No account, no
upload, no internet permission.

<img width="390" height="851" alt="Vocal Room on a phone: the recording screen with a backing track loaded and the effects panel open" src="docs/screenshots/01-recording-with-backing.png">

**Status: experimental, incomplete.** This is a trial build of a small recording studio for a phone,
not a finished app. What works, what does not, and what has not been checked on a real phone yet are
written below instead of hidden.

## What it does

- Records one dry take from the phone microphone (mono PCM) or from a local audio file, with a live
  input peak meter and a seekable waveform. The microphone is not monitored while recording.
- Effects, EQ, compression, room sound and filtered echo, applied to playback as you move them.
- A Master chain with a real rendered preview. Its changes are debounced and take time to refresh.
- Dry, Effects and Master are separate listening modes.
- Sings over a backing track and saves the voice and the backing as one mixed WAV.
- Edits a take: continue over it, cut a section and undo the cut, or delete the take.
- Saves the whole sound as named presets.
- Arabic and English interface. The sample recording is not bundled.

## What it cannot do

- No instruments and no pitch correction in this build. A selective pitch correction was built and
  tested on real singing, then left out because it did not sound natural enough.
- One take at a time, three minutes in total. Recordings are not kept across sessions.
- The backing track plays in the headphones only, so headphones are needed while recording. Wired
  headphones give the most reliable sync; Bluetooth adds latency.
- Master is a preview, not a separate export. Save mix is the only file it writes.
- Nothing is uploaded, shared or synced.

## Sing over a backing track

1. Open **Backing track** and choose a WAV, MP3, or another audio file Android WebView can decode. You can preview it on its own and set the music level.
2. Connect headphones and tap **Record**. The backing plays from the start while the mic records dry, with no mic monitoring. For the most reliable sync, use wired headphones. Bluetooth devices can introduce latency.
3. Stop, listen in Original, Effects, or Master, then tap **Save mix**. This writes one stereo WAV in Downloads with the voice and the portion of the backing you recorded over. Vocal effects and vocal mastering leave the backing untreated; there is a limiter on the final mix. The Master tab shows separate voice and mix loudness readings.

## Edit a take

- **Continue** appends to the current take, starting the backing track at the matching time. The three-minute limit covers the entire take, not each recording segment.
- **Cut a section** previews the selected range before you remove it. If a backing track is loaded, the selected voice goes quiet but the backing and timing stay in place. Without a backing track, the cut closes the gap. **Undo cut** restores the last edit.
- **Delete take** removes the current vocal only after confirmation. Loaded music and WAV files already saved to Downloads are not deleted.

## Save your sound as a preset

Open **Presets** to save the current vocal effects, master controls and backing level under a name. Tap a saved preset to load those settings, or use its rename and delete controls. Presets stay in this installation, separate from recordings and music files, and are cleared if you clear the app's storage or uninstall it.

<img width="520" height="332" alt="The presets sheet: a saved sound named Ghena Hady, with rename and delete buttons and a save button" src="docs/screenshots/02-presets.png">

## Install the Android trial

1. On Android 10 or later, download `Vocal-Room-trial.apk` from this repository's Releases page. Choose the APK asset, not the source archive.
2. Open it from Downloads. If Android asks whether the browser or Files app can install from that source, allow it for this install only. Grant Vocal Room access to the microphone when you first tap Record.
3. For your first test, turn on airplane mode, record 10 seconds, play it back, then save the WAV and open it from Downloads.

This is an unfinished experimental build. Trial 1 did not open the microphone on the first phone tested. The dry recording and Downloads save in trial 3 were verified on a real Android phone. This backing-mix trial has been tested in desktop Chromium. Recording and headphone sync with a backing on Android still need a phone check. If Record fails, send a screenshot that includes the diagnostic line at the bottom. It installs alongside skreen and updates over the previous Vocal Room trial.

## Rebuild

- Run `npm ci`, then `npm run build` to generate `build/index.html` (a self-contained page).
- Point `ANDROID_BUILD_TOOLS` at Android SDK Build Tools 34 and `ANDROID_JAR` at an Android 34 `android.jar`. Use a JDK or set `ECJ_JAR` to a compatible Eclipse Compiler for Java JAR if only a JRE is installed.
- Set `KEYSTORE_PATH`, `KEY_ALIAS`, `KEYSTORE_PASSWORD`, `KEY_PASSWORD` from locally held signing credentials. Do not commit or include them in archives. Run `native/build.sh`. Use the same signer and package for trial updates. Trial builds are cut locally with the release key and published by hand: this repository has no Actions workflow, so nothing builds or signs it automatically and there is no debug fallback. The package ID `dev.karim.vocaltrial` is distinct, Android API 29+.
- The APK contains one local page, has `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` only, and uses the WebView HTTPS asset origin with strict origin/resource checks. It grants just audio capture after the Android runtime permission. The chunked Downloads bridge follows skreen's pending-insert, write, commit pattern, with no storage permission. No Wi-Fi, cloud or network calls are needed at runtime.

## What was verified

- Chromium with mobile viewport: Arabic and English at 390 px, Arabic at 320 px; capture from a simulated mic; input meter; PCM waveform; dry/effects/master switching; exporting both a short take and a sample exactly 180 s long.
- On this desktop environment the 180-second sample took roughly 6.0 s in OfflineAudioContext plus 2.1 s to normalize and limit. Test WAV measured -16.05 LUFS and -1.07 dBTP using independent FFmpeg analysis. Performance is not a Tecno estimate.
- Android manifest, packaged page, signing and absence of Internet permission verified. Android 10 and 14 emulator startup was blocked by host CPU-core requirements, so Android mic capture, physical performance and the native Downloads write still need a real-phone check. Set airplane mode on, record 10 seconds, check the live level and playback, save WAV, and open it from Downloads. Then repeat with a 2-3 minute take.

## Licence

MIT, see [LICENSE](LICENSE). The MIT licence covers the project's own source code only. Third-party
components keep their own licences, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
