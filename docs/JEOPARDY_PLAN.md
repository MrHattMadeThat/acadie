# Class Jeopardy: plan (2026-12-09)

A whole-class review game for the projector, one board per chapter. **Steps 1-3 built 2026-12-09: the game frame and both
boards (awaiting the teacher's read).** Step 1 gave the open choices below defaults: a 20 s timer (choosable at setup, restarts for a
steal, beeps but ends nothing), "Picking: <group>" after each right answer (click a group to change it), the TV
Daily Double bet rule, and a CSV for a spreadsheet.

## What the teacher asked for

- **Teacher runs it on the projector.** One screen. The teacher picks squares and clicks which group got it.
  Groups answer out loud or on whiteboards.
- **Up to 10 groups**, named at the start, saved through a reload, and the final scores export as a CSV.
- **One board per chapter**: The Island or The Upheaval, chosen before the game. Later chapters get their own boards.
- **6 categories × 5 clues** (100–500), so 30 clues a board, probably more than one period. Saving makes that fine.
- **New clues written from the readings**, not the in-game questions. Plain answers (no "What is…?").
- **About one picture clue per category**: the camera flies to a place in the 3D world (the habitation, the
  aboiteau, the ice) and the clue asks about what is shown.
- **Scoring:** right adds the square's value. A first wrong answer costs nothing. Other groups may then try to
  **steal**; a failed steal is the only thing that loses points.
- **Daily Doubles** and a **timer** on each clue. No Final Jeopardy, no read-aloud (for now).
- **Opened from a "Class Jeopardy" button on the title screen.**

## How a turn goes

1. The board shows 6 category names and 30 point values. The scorebar along the bottom shows every group's name and
   score (10 groups must fit at 1366 wide, readable from the back).
2. The teacher clicks a square. It grows to fill the screen with the clue (or the camera glides to the 3D scene, with
   the clue in a card over it). The timer starts.
3. The teacher clicks the group that answers, then **Right** or **Wrong**.
   - Right: that group gets the points, the answer shows, back to the board.
   - Wrong on the first try: no points lost. The square stays open for a steal.
   - Any other group can try. A wrong steal loses the square's value. A right steal earns it.
   - **Reveal** shows the answer and closes the square at any time.
4. **Daily Double:** two hidden squares a board, never in the 100 row. Only the group in control plays it. They bet
   from 0 up to their score (or up to 500 if their score is lower). Right wins double the bet, wrong loses the bet (the teacher's rule, 2026-12-09). No steals.
5. **Undo** takes back the last scoring click; **+/−** on each group fixes anything by hand.

## Pieces to build

- `src/jeopardy-content.js`: the two boards. Each clue has `value`, `clue`, `answer`, optional `scene` (a camera view
  id and month/year), and a source comment, the way `content.js` does. Every fact beyond the reading goes in
  `docs/SOURCES.md`. Short sentences, Grade 8.
- `src/jeopardy.js` + `src/jeopardy.css`: setup screen (chapter, groups), board, clue view, timer, scorebar, undo,
  save under `acadie-jeopardy-v1`, CSV export. Same paint style as the rest of the game.
- Picture clues reuse each chapter's own world: `scene.js` views for The Island, `marsh.js` stops for The Upheaval.
  Only the chapter in play loads.
- **Title screen:** a "Class Jeopardy" button beside the chapters in `index.html`.
- **CSV:** one row per group (Group, Chapter, Date, Score, Right, Wrong steals, Daily Doubles), plus one row per clue
  played (who got it, how). The teacher summary page reads student CSVs today; it would need a small Jeopardy view to
  open these, or the CSV is just for a spreadsheet. (Open question below.)
- `npm run check`: every board has 6 × 5 clues, each scene id exists, exactly two Daily Doubles, no clue scrolls.

## Order of work

1. The game frame with placeholder clues: setup, board, clue view, scoring with steals, Daily Doubles, timer,
   save and reload, undo, export. Checked in the browser with 10 groups at 1366×650 and on a projector size.
2. Chapter 1 board: 30 clues written from *The Island*, six picture clues. The teacher reads them before they ship.
3. Chapter 2 board the same way from *The Upheaval*.
4. Title-screen button, checks, README/CLAUDE.md notes. Push only when the teacher says.

## Still to decide

- **Timer length** (20 s?), and whether it runs again for a steal. Does running out just make a sound, or end the
  try?
- **Who picks next** after a right answer: just the teacher, or does the game show "Group 4 picks"?
- **Daily Double bet limit** as above (Jeopardy's rule), or a simpler fixed choice (double or nothing)?
- **Export**: a plain spreadsheet CSV, or should the Teacher Summary page open it too?
- **Category names** for each board: written from the readings' sections, or do you have ones in mind?
