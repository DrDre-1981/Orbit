# Lotto Luck 🍀

An offline Mega Millions number lab. Play it at https://drdre-1981.github.io/Orbit/lotto-luck/ or open `index.html` in any browser.

## What helps and what doesn't

| Claim | Result |
| --- | --- |
| "Cold numbers returns 4.38%" | 4.38% is how often a Cold pick would have won **any prize** in the backtest. It is not a return or a guarantee. Quick Pick scores 4.33%. In 2,000 purely random histories, a gap that size or bigger showed up 36% of the time. |
| Bayesian learning improves one ticket | No. Starting from a 50% belief that the machine is fair, 179 draws raise it to 99.92%. The picker ends up almost identical to Quick Pick. |
| Spreading several tickets helps | Yes, for the chance of winning something. The average money back stays the same. |
| Avoiding birthday numbers helps | Only by making a jackpot less likely to be shared. It does not change the odds of winning. |

| Tickets | Cost | Any prize, spread set | Any prize, random Quick Picks |
| ---: | ---: | ---: | ---: |
| 1 | $5 | 4.33% | 4.33% |
| 3 | $15 | 12.96% | 12.45% |
| 5 | $25 | 21.52% | 19.87% |
| 10 | $50 | 42.68% | 35.79% |
| 24 | $120 | 100% | 65.47% |

The 24-ticket guarantee can be as small as $10. With a $37.7 million cash jackpot, a $5 ticket returns about $1.25 on average before tax. California pays different prize amounts.

## Working on it

Needs only Node, no packages.

- `node build.cjs` rebuilds `index.html` from the source files
- `node build.cjs test` runs the checks

| File | Purpose |
| --- | --- |
| `src/engine.js` | Weights, exact sampling, Bayesian theories, backtest, CSV import |
| `src/ticket-set.js` | Spread sets, exact set odds, prize money |
| `src/ui.js`, `src/shell.html`, `src/style.css` | The interface |
| `src/draws.json` | 179 drawings, April 8, 2025 to December 22, 2026 |
| `assets/` | Sky artwork, fonts and their Open Font License notices |

Prizes and odds follow the [official rules](https://www.megamillions.com/how-to-play). Draw records come from the [Texas Lottery](https://www.texaslottery.com/export/sites/lottery/Games/Mega_Millions/Winning_Numbers/index.html). This is an independent project for entertainment and is not affiliated with Mega Millions. If gambling stops being fun, call 1-800-GAMBLER.
