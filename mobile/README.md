# LANSA mobile

LANSA’s native iPhone and Android app opens at the event. Guests can register, show their admission pass, exchange contact cards, and revisit the people they met. They can then build a seeker profile or set up a hiring workspace using the same LANSA identity.

## Run the demo on a phone

Use Node.js 24, npm, and Expo Go for SDK 58. Connect your computer and phone to the same Wi-Fi.

[Download the mobile branch](https://codeload.github.com/SeriousSmiles/lansa/zip/refs/heads/mobile/native-preview), unzip it, and open Terminal in the extracted `mobile` folder. If you use Git, you can also get there with these commands.

```sh
git clone --depth 1 --single-branch --branch mobile/native-preview https://github.com/SeriousSmiles/lansa.git
cd lansa/mobile
```

Run `npm ci` in that folder the first time to install the project's dependencies.

**On a physical iPhone**, tap the account icon in Expo Go and sign in. In Terminal, run `npx expo login` and use that same Expo account. [Expo's device instructions](https://docs.expo.dev/get-started/start-developing/)

To start a demo, run this command in the `mobile` folder.

```sh
npm run demo
```

A QR code appears in Terminal. Scan it with **Camera** on iPhone and tap **Open in Expo Go**, or choose **Scan QR code** in Expo Go on Android. Keep Terminal open and the computer awake while presenting. The next time, run `npm run demo` from the same folder. The LANSA artwork, type, intro film, event passes, and sample profiles ship with the app.

## Present Let’s Link

1. Swipe through the three intro scenes and choose **Try the event demo**. Choose **Get my demo pass**, confirm the sample registration, and open **Show my admission pass**.
2. Open **My contact card** and enable sharing. Choose **Scan a contact card** and **Try a sample contact card**. Preview Milan, choose **Save connection**, and find him in **People I met**.
3. Choose **Explore LANSA**. Follow **Build my seeker profile** to explore opportunities or **Set up my hiring workspace** to discover candidates. From either workspace, **My event pass & connections** opens the same event again.
4. For a two-sided hiring demo, apply to a vacancy as a seeker, open **Demo controls**, switch to the employer, and review the application under **Jobs**. An accepted application is visible when you switch back.

The rehearsal uses fictional people and local session data. Exit and re-enter the demo to start fresh. To present from a laptop without Wi-Fi, `npm run demo:html` makes `dist/LANSA-event-demo.html`. Open the file in a browser. The file contains its own fonts, motion, photos, and sample contact card.

## Install the preview packages

The [native preview build](https://github.com/SeriousSmiles/lansa/actions/runs/49156026320) produces an Android phone package and an Apple Silicon iOS simulator package. Download the relevant artifact from the build summary and unzip it. Open the APK on an ARM64 Android phone. For iOS Simulator, unzip `LANSA-iOS-simulator.zip` and drag `LANSA.app` onto a running simulator. For a physical iPhone, use Expo Go as described above.

The build workflow lives on a separate `mobile/demo-builds` branch. Each run checks out the current `mobile/native-preview` source and keeps its downloads for 30 days. Choose **Re-run all jobs** in the build summary, or push an empty commit to `mobile/demo-builds` to generate a new set. The offline HTML can be regenerated from the same source at any time.

## Live accounts and events

**Open my live event** signs in to LANSA’s existing Supabase project. **I have an event invitation** opens the original LANSA registration URL. A listed event or a private invitation leads to its event questions and registration. Previously registered attendees can sign in with that email and open their pass directly. Guests control whether their event contact card can be shared. The admission QR and contact QR serve separate purposes.

**Explore LANSA** opens an existing professional workspace for a completed account. For an incomplete account, continue through LANSA’s web onboarding with the registration email. Return to the app and select **I’ve completed setup**. Organization membership and account permissions come from the existing web service.

The native package lives in `mobile/`. It uses the published client key, signed-in user permissions, existing Supabase functions, and the shared event-question model. Native sessions are stored in the platform keychain or keystore. Event data refreshes on return to the app and pull to refresh. Career views refresh on focus and subscribe to supported data changes. Development and package installation take place inside `mobile/`.

## Checks and independent builds

```sh
npm run typecheck
npm test
npm run export
```

`npm run android` and `npm run ios` open local native development builds with the corresponding platform tools installed. For a distributable internal build, sign in to your Expo account and run one of the commands below inside `mobile/`. EAS will link the mobile project on first use. iPhone device distribution uses an Apple developer team and a registered device. The simulator profile is available for a Mac.

```sh
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile simulator --platform ios
```
