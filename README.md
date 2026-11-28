# Qagaar Heist — Sequential Treasure Hunt

A zero-server, static sequential treasure hunt website with JWT-formatted payload encryption so casual DevTools / View Source inspection cannot leak passwords or future hints.

## How It Works
- Players start with the first clue, find the hidden passphrase at that location, and enter it to unlock the next clue.
- Each stage's hint (and optional image, plus the final victory message) is encrypted and signed inside a JWT-formatted token in `hunt-data.js` using a key derived from that stage's passphrase + a random per-stage salt.
- Progress is saved locally in the player's browser (`localStorage`).

## Updating Hints, Images & Passwords
1. Edit `hunt-config.json` with your real `title`, `initialHint` (and optional `initialImage`), and `stages` (`password`, `hint`, optional `image`, with `victoryTitle` and `victoryMessage` on the final stage).
   - For images, you can use either an `https://` URL or a local file path (e.g. `clue-images/spot2.jpg`). Local files are automatically base64-encoded and encrypted inside `hunt-data.js` so they are never exposed in the repo before the clue is unlocked (`clue-images/` is gitignored).
2. Regenerate `hunt-data.js`:
   ```bash
   node build-hunt.js
   ```
3. Commit and push `hunt-data.js` (never commit `hunt-config.json` or `clue-images/`).
