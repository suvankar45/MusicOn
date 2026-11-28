# MusicOn

Premium-dark, ad-free, open-source Android music player starter.

## Current starter status
- React Native / Expo app shell
- Premium dark UI
- Searchable demo catalogue
- Save-to-library and add-to-local-playlist interactions
- Mini-player UI shell
- Background audio capability configured for the native build

**Important:** The current catalogue is demo metadata, not playable music. No copyrighted music is bundled. A real catalogue requires provider credentials/API approval and track-by-track verification of streaming and download rights.

## Windows setup

1. Install Node.js LTS and Git.
2. Extract this ZIP to a simple folder, e.g. `C:\MusicOn`.
3. Open that folder in File Explorer.
4. Click the address bar, type `cmd`, and press Enter.
5. Run:

```bash
npm install
npx expo install --fix
npx expo-doctor
npx expo start
```

6. For an Android phone, install Expo Go and scan the QR code for UI preview.
7. Background playback and final APK require a native development/production build, not just Expo Go.

## Build an APK

Install EAS CLI:

```bash
npm install -g eas-cli
eas login
eas build:configure
```

Create `eas.json` with:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

Then run:

```bash
eas build -p android --profile preview
```

## Planned milestones

1. App shell and navigation (starter)
2. Real audio engine and queue
3. Licensed source adapters (Jamendo first; Internet Archive where item-level rights permit)
4. Offline downloads with permission checks
5. Supabase authentication and public playlist sharing
6. Background playback, lock-screen controls, testing and APK release
7. Public GitHub repository, license and contribution guide

## Music-source rules

- Never scrape Spotify, YouTube, or unauthorized sources.
- Do not assume every item in an archive is downloadable or reusable.
- Store the source, license identifier, attribution, stream permission, download permission and original URL for every track.
- Re-check provider terms before public release.
