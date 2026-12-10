# Freiraum

Freiraum maps your Mac's storage and shows what you can clear.

- **Reads only.** Scanning runs fixed, read-only commands.
- **Moves only what you confirm.** Everything goes to the macOS Trash and can be put back. Nothing inside a cloud folder.
- **Nothing leaves your Mac.** No network calls, no external URLs.

Every claim comes with a way to check it yourself: [Trust Sheet](TRUST.md) · [Deutsch](TRUST.de.md)

## Install

You need a Mac with the Claude desktop app.

1. Open a new chat in the Claude desktop app and paste:
   > Get `freiraum.html` from https://github.com/tendera01-spec/freiraum, publish it unchanged as an artifact with the `desktop` capability and open it.
2. In the artifact, choose "Install as app" and allow full access when Freiraum asks.

Opened in a browser, Freiraum shows sample data only.

**By hand:** download [`freiraum.html`](freiraum.html), check it with `shasum -a 256 freiraum.html` against [`freiraum.html.sha256`](freiraum.html.sha256), attach it in Claude and use the same sentence.

## Tests

`cd tests && npm install && CHROME=/path/to/chrome node test.js` runs 71 end-to-end checks.

## Deutsch

Freiraum zeigt, wo der Speicher deines Mac steckt und was davon weg kann. Der Scan liest nur, in den Papierkorb kommt nur, was du bestätigst, nichts aus Cloud-Ordnern, und nichts verlässt deinen Mac. Installation: den Satz oben in einen neuen Chat in Claude Desktop kopieren, dann „Als App installieren“. Prüfwege im [Trust Sheet](TRUST.de.md).

## Contact

Found something that contradicts the Trust Sheet? Write to mail@gregoradammyszor.com.

Version 1.3 · Gregor Adam Myszor · [gregoradammyszor.com](https://gregoradammyszor.com)
