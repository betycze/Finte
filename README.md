# Finte

A 2D fencing duel in the browser. The better reader wins, not the faster hand.

- `public/` is the whole game, plain files with no build step. Open `public/index.html` or run `npx wrangler dev`.
- `public/rules.js` holds the rules as pure functions, so an online server can reuse them.
- `wrangler.jsonc` deploys `public/` to Cloudflare Workers with `npx wrangler deploy`.

The font Ehmcke Federfraktur by Peter Wiegel is under the license in `public/font/OFL.txt`.
