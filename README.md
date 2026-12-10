# Freiraum

Freiraum maps your Mac's storage and shows what you can clear.

- **Reads only.** Scanning runs fixed, read-only commands.
- **Moves only what you confirm.** Everything goes to the macOS Trash and can be put back.
- **Nothing leaves your Mac.** No network calls, no external URLs.

Every claim comes with a way to check it yourself: [Trust Sheet](TRUST.md) · [Deutsch](TRUST.de.md)

## Install

Freiraum is one HTML file that runs as an app inside the Claude desktop app on a Mac.

1. Download [`freiraum.html`](freiraum.html).
2. Check the file: `shasum -a 256 freiraum.html` must match [`freiraum.html.sha256`](freiraum.html.sha256).
3. In the Claude desktop app, attach the file and ask Claude: "Publish this file as an artifact and declare the `desktop` capability." Without that capability Freiraum cannot scan.
4. Open the artifact, choose "Install as app" and allow full access when Freiraum asks.

Opened in a browser, Freiraum shows sample data only.

## Deutsch

Freiraum zeigt, wo der Speicher deines Mac steckt und was davon weg kann. Der Scan liest nur, in den Papierkorb kommt nur, was du bestätigst, und nichts verlässt deinen Mac. Installation wie oben, Prüfwege im [Trust Sheet](TRUST.de.md).

## Contact

Found something that contradicts the Trust Sheet? Write to mail@gregoradammyszor.com.

Version 1.2 · Gregor Adam Myszor · [gregoradammyszor.com](https://gregoradammyszor.com)
