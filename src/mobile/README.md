# VeriTalk mobile app

React Native app built with Expo and TypeScript. The home screen shows whether the server is reachable. The text input screen sends a dialogue to the server and opens the result: the report, or at the level *high* the safe-response screen first. The other screens are placeholders.

## Run on an Android phone

You need Node.js 24 and the Expo Go app from Google Play. The phone and the computer must be on the same Wi-Fi network.

```bash
cd src/mobile
npm install
npm start
```

Scan the QR code with Expo Go.

## Test APK from CI

The [Android APK](../../.github/workflows/android.yml) workflow runs only when a tag is pushed, with any name, because the build is slow. It does not run on pushes to branches, on pull requests or by hand. To get an APK, push a tag, for example `git tag v0.1.0 && git push origin v0.1.0`. When the run finishes, the APK is attached to the GitHub Release for the tag and can also be downloaded as `veritalk-android-apk` under Artifacts of the run.

The APK has native code only for arm64-v8a and armeabi-v7a, so it runs on Android phones but not on an x86 emulator. To build the same APK locally after `npx expo prebuild --platform android`, run `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a` in `android`.

The APK is signed with the public debug key, so it is for testing only. It runs without the Expo dev server, so the app cannot take the server address from it. The address has to be set in `EXPO_PUBLIC_API_URL` when the APK is built and must use HTTPS. The workflow does not set it yet, so the APK shows that the server cannot be reached.

## Connect to the server

By default the app calls port 8000 on the computer that runs `npm start`. The server must listen on all network interfaces, for example `fastapi run --port 8000`, and the firewall must allow the connection.

To use another address, copy `.env.example` to `.env.local`, set `EXPO_PUBLIC_API_URL` and restart `npm start`.

The app calls `GET /health` and expects status 200 with this body:

```json
{ "status": "ok" }
```

To analyse a text, the app calls `POST /analyze` with `{"text": "..."}`. The answer is described in the [server README](../server/README.md#api). The app needs at least two lines of dialogue. If the server cannot be reached, fails or sends an answer the app does not understand, the app shows an error with the emergency numbers and no level.

The result is kept in memory until the app closes. It contains the level and the lines with the supporting phrases, not the full text.

Expo Go allows plain HTTP during development. A release build needs HTTPS.

## Checks

```bash
npm run typecheck
npm test
npx expo-doctor
```

## Structure

| Folder | Contents |
| --- | --- |
| `src/app` | Screens. Each file is a route (Expo Router) |
| `src/components` | Shared interface components |
| `src/api` | Server address and requests |
| `src/analysis` | The report built from the server's answer |
| `src/content` | Texts fixed by the [safety rules](../../docs/11-safety.md) |
| `src/theme` | Colours for the light and dark themes |
| `tests` | Tests that run in Node.js |
