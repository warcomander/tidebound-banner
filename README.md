# tidebound-banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/warcomander/tidebound-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/warcomander/tidebound-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Tidebound Banner** — turn-based tactics on a tidal causeway. Five banner units (Breakwater Warden, Gullwing Lancer, Reed Archer, Reefcaller, Ember Slinger) hold three crossings against the Rustbound Court on a 12×9 grid. Turn order is interleaved by speed and shown in a strip, so banner and Rustbound alternate; blue tiles are movement, red is strike/threat range, purple is the Ember Arc cross — all translucent so the board never hides. Every attack previews its damage, hit %, crit, counter and KO chance with terrain modifiers spelled out (reed cover −25%, high ground +15%, shallows −2 DEF, Shieldwall, flank, charge), and every miss explains itself. Enemy intent is telegraphed with icons and dashed lines before the Rustbound phase resolves. Terrain changes the plan: cover, high rock, shallows, deep water, gate stones, bridge chokepoints and a healing shrine. Abilities combine — Shieldwall positioning, Undertow dragging foes into the shallows, Ember Arc punishing a clustered chokepoint, Rally tempo, Tide Mend sustain. The campaign ends: rout the Low Causeway, seize the Shrine of the Ninth Bell (or rout them, reinforcements land round 4), then defeat the Drowned Magistrate as the tide rises and drowns the map — with a boon choice between crossings, defeat/retry, and a starred victory screen. Procedural canvas art, synthesized WebAudio, keyboard + mouse, fully offline static files, no build step, no libraries.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Tests (forecast maths, terrain modifiers, ranges, AI intent, greedy auto-played full campaign):

```sh
node tests/wintest.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=t8eh7z42&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
