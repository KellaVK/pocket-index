# Pocket Index

Pocket Index is a dependency-free progressive web app for custom number-to-item mentalism routines. It includes three original starter lists, with up to 100 entries per list and an optional second reveal. Changes are saved in browser storage. Export a JSON backup to keep your routines across devices.

## Install and use on iPhone

1. Open the deployed HTTPS address in Safari. Tap Share, then Add to Home Screen. Enable Open as Web App if Safari offers it.
2. Open Pocket Index from the Home Screen while online. For a performance, confirm it launches with Airplane Mode on first.
3. Tap **Perform** on a routine and ask for a number from the stated range. Enter it with the phone facing you. If required, tap **Add a second number** and enter a different number.
4. Tap **Open note**, hand over your phone and let the participant scroll. To return, hold the note heading for about one second. A two-finger downward swipe on the heading or Escape on a keyboard also returns to the library.

## Publish using GitHub Pages

Create a new repository. Upload the contents of this folder to the repository root. Enable **Settings → Pages → Deploy from a branch**, select **main** and **/ (root)**, and save. GitHub displays the deployed URL on the Pages screen. Keep the app files together at that URL. No build step or configuration secrets are needed. GitHub Pages is public in standard configurations. Routines created in the installed app are stored only on the device unless you export them.

To run on a computer, serve this folder over localhost, for example with `python3 -m http.server 8000`, then open `http://localhost:8000`. Service workers need HTTPS or localhost. When updating app assets, increment the cache version in `sw.js`.

## References

- [Digital Force Bag public App Store listing](https://apps.apple.com/us/app/digital-force-bag/id1318230573) documents 100 choices, editable lists, one or two reveals, notes presentation and export.
- [REA](https://github.com/morluto/rea) documents the evidence-first workflow used here. The toolkit could not be fetched from the build environment. This project does not use its runtime or analyze the iOS binary.
- [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

The app uses original visual assets, list data and reveal logic. Pocket Index imports its own JSON format.
