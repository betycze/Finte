# Finte

A 2D fencing duel in the browser. The better reader wins, not the faster hand.

- `public/` is the game, plain files with no build step.
- `public/rules.js` holds the rules as pure functions. The browser and the server use the same file.
- `src/worker.js` runs online duels. Each duel is one Cloudflare Durable Object that owns the clock, both secret picks and the result.
- `src/relay.js` runs online team relays: six seats, a bot in every empty one. A bot fences alone. When two friends share a team, one of them can take the third bout instead. `src/room.js` is what it shares with a duel.
- `public/loader.js` is the loading screen on every page load: an epee pointed at you, whose guard fills with the real progress, and then you go through its point into the page. Where the browser holds sound back until the first tap it waits for that tap, except on an invite link or with the music off. It must stay the first script and need none of the others.
- `public/online.js` is the browser side of an online duel: the invite link, sending the pick, reconnecting.
- `public/kits.js` holds the jackets: six colours, fourteen countries, up to three versions of each, and the rule that picks the opponent's version when two look alike.
- `public/own.js` is the jacket you make yourself: a pattern, two colours and a cut, five letters in all, so the server passes it on like the name of any other. The editor is at the end of `public/pick.js`.
- `public/pick.js` is the screen where you pick a jacket and one of five named opponents, in its own colours or in a country jacket. The team relay picks its one jacket for all three right in the line-up.
- `public/habits.js` is one sentence after a match about the clearest habit in your moves. It calls something a habit only from four same moves and 75 %, so chance does not look like one; without a habit it says nothing. Not in the team relay or the lessons.
- `public/turn.js` moves between the start poster, that screen, the lobby of a duel, the line-up of the team relay and the end of a match. Until a friend comes, the lobby shows `SHADOW` from `kits.js` in their place.
- `public/mix.js` is the menu under the Sound button: all sound, music and voice, each with a volume, drawn as an epee whose blade slides out. The settings are `hears` (on or off) and `loud` in `public/game.js` and stay on the device. A new sound connects to `speaker()`, `speaker('music')` or `speaker('voice')`, never straight to the speakers.
- `public/music.js` is the menu music, `public/menu.mp3`. The score and the instruments are in `tools/music.cjs`, which writes that file.
- `public/orders.js` counts wins on the device and gives an order for 10, 25, 50, 100, 250 and 500 of them: the ceremony after the match and the case in the menu. The master's voice is in `public/voice/`, one recording for each order and each short line; when a recording changes, so do the times at the top of `orders.js`.
- `public/coach.js` is the way in: Maestro Baldo, four lessons and a match to three. His lines and moves are the list `STORY`. The first Play asks a new player whether to start with it; Lessons on the poster is always there. His voice is in `public/voice/baldo/`, a file for each line, named after its first four words, so a line you reword needs a new recording and stays silent until then. The times in `HEARD` bring the words into the bubble as he says them, so a new recording needs new ones.
- `public/cup.js` is the tournament: you and the five bots, three rounds, the best four to a semifinal, its losers to a bout for third place and its winners to the final. The bots get their habits dealt anew for each tournament and keep them to its end. It is saved on the device after every bout, so it survives a reload and a trip to the menu.
- `public/entrance.js` is the film before the final of the tournament. Its sound is `entrance.mp3`, made by `tools/entrance.cjs`.
- `public/finale.js` is what follows the last bout: a film for the winner, one for the one who lost the final (Baldo's line there depends on the last touch, see `LINES`), and the medals, which end in the podium of `cup.js`. A tap goes to the next one. The sound is `finale-won.mp3`, `finale-lost.mp3` and `finale-medals.mp3`, made by `tools/finale.cjs`; the times there and in `finale.js` belong together. With reduced motion there are no films.
- `public/team.js` is the team relay: you and two bots against three bots, score handed on at 5, 10 and 15.

Screens above 1080p get the match enlarged by `--big`, set in `measure()` in `public/game.js`. The numbers for the floor line stand both there (`posterFloor`) and in `style.css` (`--floor`) and must match.

Run it with `npx wrangler dev --port 8799`, then test the server with `node test/online.mjs` and `node test/relay.mjs`. A push to `main` deploys to Cloudflare.

The font Ehmcke Federfraktur by Peter Wiegel is under the license in `public/font/OFL.txt`. `tools/font/make.py` makes the file in the game from the original next to it: it redraws the letters people misread (A, H, I, T, V, f, k, v, x, y and the hyphen) and puts all figures on one line.
