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
