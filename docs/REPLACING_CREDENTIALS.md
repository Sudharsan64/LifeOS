# Replacing Placeholder Credentials

LifeOS runs fully in **mock mode** out of the box — every screen works with
realistic fake data and zero external accounts. This doc explains exactly
how to switch each service to production, one at a time, whenever you're
ready.

The switch lives in one place: **`src/constants/config.js` → `APP_MODE`**.
Each service checks its own flag, so you can flip them independently
(e.g. go live with Firebase Auth while AI stays mocked).

```js
export const APP_MODE = {
  FIREBASE: 'mock',   // 'mock' | 'production'
  AI: 'mock',
  PAYMENTS: 'mock',
  MAPS: 'mock',
  SMS_OTP: 'mock',
  EMAIL: 'mock',
};
```

---

## 1. Firebase (Auth, Firestore, Storage, Messaging, Analytics)

1. Create a project at https://console.firebase.google.com
2. Add an Android app and an iOS app inside that project.
3. Download `google-services.json` → place at `android/app/google-services.json`.
4. Download `GoogleService-Info.plist` → place at `ios/LifeOS/GoogleService-Info.plist`.
5. Copy the web config values (Project Settings → General → Your apps) into `.env`:
   ```
   FIREBASE_API_KEY=...
   FIREBASE_AUTH_DOMAIN=...
   FIREBASE_PROJECT_ID=...
   FIREBASE_STORAGE_BUCKET=...
   FIREBASE_MESSAGING_SENDER_ID=...
   FIREBASE_APP_ID=...
   ```
6. Set `APP_MODE.FIREBASE = 'production'` in `src/constants/config.js`.
7. Files that light up: `src/services/firebase/authService.js`,
   `healthService.js`, `wealthService.js`, `relationshipService.js`
   (their commented-out `production` branches become live once you
   uncomment them — done automatically in later phases as each module's
   Firestore schema is finalized).

## 2. AI Assistant (OpenAI or Gemini)

1. Get an API key from https://platform.openai.com or https://aistudio.google.com
2. Add it to `.env` as `OPENAI_API_KEY` or `GEMINI_API_KEY`.
3. Set `APP_MODE.AI = 'production'`.
4. In `src/services/api/aiService.js`, uncomment the example fetch block
   and adjust the model name if needed.

## 3. Google Maps (Nearby hospitals/pharmacies/restaurants)

1. Enable "Maps SDK for Android" and "Maps SDK for iOS" in Google Cloud Console.
2. Add the key to `.env` as `GOOGLE_MAPS_API_KEY`.
3. Android: add the key to `android/app/src/main/AndroidManifest.xml`
   under `com.google.android.geo.API_KEY`.
4. iOS: add the key in `AppDelegate` via `[GMSServices provideAPIKey:...]`.
5. Set `APP_MODE.MAPS = 'production'`.

## 4. Razorpay (Payments)

1. Get your Key ID from the Razorpay dashboard.
2. Add it to `.env` as `RAZORPAY_KEY_ID`.
3. Set `APP_MODE.PAYMENTS = 'production'`.

## 5. Twilio (SMS OTP) — if not using Firebase Phone Auth

1. Get `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` from the Twilio console.
2. Add both to `.env`.
3. Set `APP_MODE.SMS_OTP = 'production'`.

## 6. SendGrid (Transactional email)

1. Get an API key from SendGrid.
2. Add it to `.env` as `SENDGRID_API_KEY`.
3. Set `APP_MODE.EMAIL = 'production'`.

## 7. Google / Apple Sign-In

1. Google: create an OAuth Web Client ID in Google Cloud Console, add as
   `GOOGLE_WEB_CLIENT_ID` in `.env`.
2. Apple: enable "Sign in with Apple" capability in your Apple Developer
   account and Xcode project — no separate key needed in `.env`.

---

## Security notes

- `.env` is git-ignored. Never commit real keys.
- All placeholder values start with `YOUR_` — `isRealCredential()` in
  `src/constants/config.js` checks for that prefix, so it's easy to assert
  in code that a key has actually been set before attempting a real call.
- Firebase Security Rules (Firestore + Storage) are written in Phase 10
  and must be deployed before going to production — the app must never
  rely on client-side checks alone for access control.
