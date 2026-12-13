# LANSA for iOS and Android

The event-first React Native application uses Expo SDK 58 and the existing LANSA Supabase project. Mobile development lives on the `mobile/native-preview` branch.

## Open it on your phone

Install Node.js 24 LTS and Expo Go for SDK 58. Download this branch or run the following commands in Terminal.

```sh
git clone --branch mobile/native-preview --single-branch https://github.com/SeriousSmiles/lansa.git
cd lansa/mobile
npm ci
npx expo start --go --clear
```

Put your phone and computer on the same Wi-Fi. Scan the terminal QR with Camera on iPhone or with Expo Go on Android. Leave Terminal open during the demo. Allow local-network access if your phone asks. If the venue isolates devices on Wi-Fi, use `npx expo start --go --tunnel` and accept the Expo CLI tunnel helper prompt. On a physical iPhone, Expo Go requires the same Expo account on the phone and in Expo CLI. Run `npx expo login` on your computer and sign in to that account in Expo Go.

## Rehearse the event

Swipe through the illustrated introduction and choose **Try the event demo**. Use **Individual** and **Get my pass**, then personalize the connection card and flip it to see its contact QR. Open **View my admission pass** for the door code. Choose **Scan a card** and **Try a sample contact card** to save a sample attendee. The standalone HTML also includes the sign-in screen and an offline sample account. Under **My events**, open the event photo card to return to the pass. Connections supports searching names and filtering attendees by role.

The **Explore LANSA** link at the foot of the event pages leads to either a seeker profile or an employer workspace. Open **More** to see the seeker feed, résumé, certification, and resources. **Account** opens rehearsal controls, including the other role. Posting a sample vacancy, applying, and reviewing it share one in-memory rehearsal. Restarting clears the sample data. Live-only tools require a real account.

## Live accounts

**Log in** uses the existing LANSA account and its database access rules. **Open my event** accepts a host invitation. The account’s role determines its professional workspace. Logged-in event registration, pass mail, card privacy, portrait uploads, and connections use the same tables, functions, and user permissions as LANSA web.

The sign-in, event directory, invitation, admission pass, scanner screen, editable connection card and searchable connections list use the original LANSA page components and stylesheet in an app-owned document. Its native adapter supplies the current attendee’s data. The phone camera, share sheet, carousel, workspace navigation, feed, discovery decks, applications, and inbox use native controls. Résumé editing, certifications, organizer tools, full-profile editing, and the live hiring wizard open their existing LANSA routes in an isolated in-app browser.

Email and password work with the current auth project. Google sign-in also requires the phone’s callback to be registered under Supabase Auth redirect URLs. A standalone install uses `lansa-mobile://auth/callback`. Expo Go uses the URL returned by `expo-linking` for the current Metro server. Use an allowed callback for the device you are testing.

## Building

`npm run typecheck` and `npm test` run the native source checks. `npm run export` produces iOS, Android and web bundles. `npm run demo:html` creates a single offline rehearsal file. The separate `mobile/demo-builds` workflow builds the Android ARM64 preview APK and Apple Silicon iOS simulator app.

The read-only web-page snapshot is checked in at `src/reference/document.json`, so starting Expo needs only the mobile dependencies. After changing a canonical LANSA web screen, install the web development dependencies at the repository root and run `node mobile/scripts/build-surfaces.mjs` there to regenerate it. The phone source reuses the web event, profile journey, navigation, feed-validation and organization permission models directly.
