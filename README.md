# Qagaar Heist — Sequential Treasure Hunt

A zero-server, static sequential treasure hunt website with JWT-formatted payload encryption so casual DevTools / View Source inspection cannot leak passwords or future hints.

## How It Works
- Players start with the first clue, find the hidden passphrase at that location, and enter it to unlock the next clue.
- Each stage's hint (and the final victory message) is encrypted and signed inside a JWT-formatted token in `hunt-data.js` using a key derived from that stage's passphrase + a random per-stage salt.
- Progress is saved locally in the player's browser (`localStorage`).

## Updating Hints & Passwords
1. Edit `hunt-config.json` with your real `title`, `initialHint`, and `stages` (`password` + `hint`, with `victoryTitle` and `victoryMessage` on the final stage).
2. Regenerate `hunt-data.js`:
   ```bash
   node build-hunt.js
   ```
3. Host the static files (`index.html`, `styles.css`, `app.js`, `jwt-codec.js`, `hunt-data.js`) anywhere (GitHub Pages, Netlify, Vercel, or open `index.html` directly).
