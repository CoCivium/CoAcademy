# Site starter (R0)

The shared starting point for every CoCivium site. The family look comes from the CoWall ("One look"). Each site changes only four things.

## Make a site from it

1. Copy `docs/starter/` to `docs/fronts/<name>/` (or the site's own repository, once it grows).
2. Change the words: the title, the one plain sentence (in the page, the meta description, the machine description and the node card, all four the same), the one action, and the three lines.
3. Change the four things in `site.css`: ground and accent; `hero.jpg` (made at home, chosen by a panel; no Claude-drawn CoAvNims); the film, if any (30 to 60 s, with subtitles, never autoplay with sound); sound, only behind a play button.
4. Run the tests: `python3 -I -B -m unittest discover -s tests -p 'test_starter_r0.py'`. Point them at the new folder, or copy the test.
5. Run the contrast probe at 390 and 1365 px. Nothing ships with a failure.
6. Add the name to the doorman (`docs/_worker.js`, `HOME`), and write a CoJustify line in `.well-known/lessons.jsonl` for every choice that somebody might later want to undo.

## What it already does

One sentence and one action. A picture slot. A film slot that can't start by itself. Evidence that folds open. The family strip. An improve-this footer with a fork link. An open plain-text twin (`index.md`) and a node card (`.well-known/cocivium-node.json`) with `improve_here`, `forks_known` and `lessons`. No hidden text, anywhere.
