// Class Jeopardy: a whole-class review game the teacher runs on the projector (docs/JEOPARDY_PLAN.md).
//
// One board per chapter, 6 × 5 clues, 2-10 named groups. The teacher clicks a square, then clicks the group that
// answers (on the scorebar) and Right or Wrong. Scoring: right adds the value; the FIRST wrong answer costs nothing;
// after that other groups may steal, and a failed steal loses the value. Two Daily Doubles: the group bets up to its
// score (or up to 500 if it has less), no steals; right wins DOUBLE the bet, wrong loses the bet. Everything is saved under SAVE_KEY, so a game carries over to the
// next class. Undo takes back the last action; ± on a group fixes anything by hand. Final scores export as a CSV.
//
// main.js gives the host hooks: setChapter(id) shows that chapter's world as the backdrop, showScene(id, scene) flies
// the camera to a picture clue's stop, exit() goes back to the title screen.
// Console: acadie.jeopardy.state

import { BOARDS, VALUES } from './jeopardy-content.js';
import { toCsv, downloadCsv, localDateStamp } from './scores.js';

const SAVE_KEY = 'acadie-jeopardy-v1';
const MAX_GROUPS = 10;
const ADJUST = 100;
const TIMERS = [0, 15, 20, 30, 45];

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const button = (text, cls, onclick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = onclick;
  return b;
};
const pts = (n) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-CA');
const keyOf = (c, r) => `${c}-${r}`;

export function buildJeopardy(root, host) {
  let state = { setup: true };
  let undo = [];
  let timer = null; // { end, total, raf, done }
  let ddDraft = null; // the Daily Double bet being typed, before the clue shows
  let fixing = false; // the board's Fix scores switch shows −100 / +100 on every group

  root.classList.add('jp');
  root.hidden = true;
  const stage = el('div', 'jp-stage');
  const bar = el('div', 'jp-scorebar');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Group scores');
  root.append(stage, bar);

  // ------------------------------------------------------------ state

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      return s && BOARDS[s.chapter] && Array.isArray(s.groups) ? s : null;
    } catch { return null; }
  }
  function save() {
    if (state) localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    else localStorage.removeItem(SAVE_KEY);
  }
  const snapshot = () => JSON.stringify(state);
  function remember() {
    undo.push(snapshot());
    if (undo.length > 80) undo.shift();
  }
  function takeBack() {
    if (!undo.length) return;
    state = JSON.parse(undo.pop());
    save();
    stopTimer();
    ddDraft = null;
    draw();
  }

  function newGame(chapter, names, seconds) {
    // two Daily Doubles, never on the 100 row, in two different categories
    const cats = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 2);
    const dd = cats.map((c) => keyOf(c, 1 + Math.floor(Math.random() * 4)));
    state = {
      chapter,
      started: localDateStamp(),
      seconds,
      groups: names.map((name) => ({ name, score: 0 })),
      control: 0, // the group that picks next (the last one to get a clue right)
      used: {}, // key -> { by: group index or null, how }
      dd,
      open: null, // the clue on screen: { key, tried: [i], revealed, last, dd: { group, bet } }
      log: [],
      ended: false,
    };
    undo = [];
    save();
  }

  const board = () => BOARDS[state.chapter];
  const clueAt = (key) => {
    const [c, r] = key.split('-').map(Number);
    return { c, r, cat: board().categories[c], clue: board().categories[c].clues[r], value: VALUES[r] };
  };
  const allUsed = () => Object.keys(state.used).length >= board().categories.length * VALUES.length;

  function addLog(entry) {
    state.log.push({ ...entry, at: new Date().toISOString() });
  }

  // ------------------------------------------------------------ timer

  let audio = null;
  function beep() {
    try {
      audio ||= new AudioContext();
      const t = audio.currentTime;
      for (const [k, f] of [[0, 660], [0.22, 440]]) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = f;
        o.type = 'triangle';
        g.gain.setValueAtTime(0.0001, t + k);
        g.gain.exponentialRampToValueAtTime(0.25, t + k + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + k + 0.2);
        o.connect(g).connect(audio.destination);
        o.start(t + k);
        o.stop(t + k + 0.22);
      }
    } catch { /* no sound: the bar still turns red */ }
  }
  function startTimer() {
    stopTimer();
    if (!state.seconds) return;
    timer = { end: performance.now() + state.seconds * 1000, total: state.seconds * 1000 };
    const tick = () => {
      const left = timer.end - performance.now();
      const fill = stage.querySelector('.jp-timer i'), num = stage.querySelector('.jp-timer b');
      if (fill) fill.style.transform = `scaleX(${Math.max(0, left / timer.total)})`;
      if (num) num.textContent = left > 0 ? Math.ceil(left / 1000) : 'Time';
      if (left <= 0) {
        stage.querySelector('.jp-timer')?.classList.add('out');
        if (!timer.done) beep();
        timer.done = true;
        return;
      }
      timer.raf = requestAnimationFrame(tick);
    };
    tick();
  }
  function stopTimer() {
    if (timer?.raf) cancelAnimationFrame(timer.raf);
    timer = null;
  }

  // ------------------------------------------------------------ actions

  function openClue(key) {
    fixing = false;
    remember();
    const isDD = state.dd.includes(key);
    state.open = { key, tried: [], revealed: false, dd: isDD ? { group: state.control, bet: null } : null };
    ddDraft = isDD ? { group: state.control, bet: '' } : null;
    save();
    const { clue } = clueAt(key);
    if (clue.scene) host.showScene(state.chapter, clue.scene);
    draw();
    if (!isDD) startTimer();
  }

  function closeClue() {
    stopTimer();
    if (state.open && !state.used[state.open.key]) {
      remember();
      state.used[state.open.key] = { by: null, how: 'revealed' };
    }
    state.open = null;
    save();
    host.setChapter(state.chapter);
    draw();
  }

  function reveal() {
    remember();
    stopTimer();
    state.open.revealed = true;
    if (!state.used[state.open.key]) {
      state.used[state.open.key] = { by: null, how: 'revealed' };
      addLog({ key: state.open.key, group: null, result: 'Nobody', points: 0 });
    }
    save();
    draw();
  }

  // The teacher judges a group in one click: ✓ or ✗ beside its name on the clue card.
  function mark(i, right) {
    const o = state.open;
    if (!o || o.revealed || o.tried.includes(i)) return;
    if (o.dd && i !== o.dd.group) return;
    remember();
    const { value } = clueAt(o.key);
    const g = state.groups[i];
    let points, result;
    if (o.dd) {
      points = right ? 2 * o.dd.bet : -o.dd.bet; // the teacher's rule (2026-12-09): right wins double the bet
      result = right ? 'Daily Double right' : 'Daily Double wrong';
    } else if (right) {
      points = value;
      result = o.tried.length ? 'Steal right' : 'Right';
    } else {
      points = o.tried.length ? -value : 0; // the first wrong answer is free; a failed steal costs the value
      result = o.tried.length ? 'Steal wrong' : 'Wrong (free)';
    }
    g.score += points;
    addLog({ key: o.key, group: i, result, points });
    o.last = { group: i, points, right };
    if (right || o.dd) {
      state.used[o.key] = { by: right ? i : null, how: result };
      if (right) state.control = i;
      o.revealed = true;
      stopTimer();
    } else {
      o.tried.push(i);
      // everyone has tried: nobody gets it
      if (o.tried.length >= state.groups.length) {
        o.revealed = true;
        state.used[o.key] = { by: null, how: 'Nobody' };
        stopTimer();
      } else startTimer(); // a fresh count for the steal
    }
    save();
    draw();
  }

  function placeBet() {
    const o = state.open;
    const g = state.groups[ddDraft.group];
    const max = Math.max(g.score, 500);
    const bet = Math.round(Number(ddDraft.bet));
    if (!(bet >= 0 && bet <= max)) return;
    remember();
    o.dd = { group: ddDraft.group, bet };
    ddDraft = null;
    save();
    draw();
    startTimer();
  }

  function adjust(i, by) {
    remember();
    state.groups[i].score += by;
    addLog({ key: '', group: i, result: by > 0 ? 'Teacher +' : 'Teacher −', points: by });
    save();
    drawBar();
  }

  function endGame() {
    remember();
    stopTimer();
    state.open = null;
    state.ended = true;
    save();
    host.setChapter(state.chapter);
    draw();
  }

  function exportCsv() {
    const b = board();
    const name = (i) => (i == null ? '' : state.groups[i].name);
    const stats = state.groups.map((g, i) => {
      const mine = state.log.filter((e) => e.group === i);
      return [g.name, b.title, state.started, g.score,
        mine.filter((e) => /right/i.test(e.result)).length,
        mine.filter((e) => e.result === 'Steal wrong').length,
        mine.filter((e) => e.result.startsWith('Daily Double')).length];
    }).sort((a, z) => z[3] - a[3]);
    const summary = toCsv(['Group', 'Chapter', 'Date', 'Score', 'Right', 'Wrong steals', 'Daily Doubles'], stats);
    const rows = state.log.map((e) => {
      if (!e.key) return ['', '', '', '', name(e.group), e.result, e.points];
      const { cat, clue, value } = clueAt(e.key);
      return [cat.name, value, clue.clue, clue.answer, name(e.group), e.result, e.points];
    });
    const clues = toCsv(['Category', 'Value', 'Clue', 'Answer', 'Group', 'Result', 'Points'], rows);
    const slug = b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsv(`acadie-jeopardy-${slug}-${localDateStamp()}.csv`, summary + '\r\n' + clues);
  }

  // ------------------------------------------------------------ drawing

  function draw() {
    stage.replaceChildren();
    root.classList.toggle('jp-in-game', !!state && !state.setup);
    root.classList.remove('jp-scene');
    if (!state || state.setup) drawSetup();
    else if (state.ended || (allUsed() && !state.open)) drawEnd();
    else if (state.open) drawClue();
    else drawBoard();
    drawBar();
  }

  function tools(...extra) {
    const row = el('div', 'jp-tools');
    row.append(
      button('Menu', 'paint-button', () => { stopTimer(); host.exit(); }),
      ...extra,
    );
    const u = button('Undo', 'paint-button', takeBack);
    u.disabled = !undo.length;
    u.title = 'Take back the last thing you did';
    row.append(u);
    return row;
  }

  function drawSetup() {
    const saved = load();
    const card = el('div', 'jp-setup paint-paper');
    card.append(el('p', 'eyebrow', 'Class Jeopardy'), el('h1', null, 'Set up a game'));
    if (saved && !saved.ended) {
      const b = BOARDS[saved.chapter];
      const resume = el('div', 'jp-resume');
      const left = Object.keys(saved.used).length;
      resume.append(
        el('p', null, `A game of ${b.title} is saved: ${saved.groups.length} groups, ${left} of 30 squares played, started ${saved.started}.`),
        button('Carry on that game', 'paint-button primary', () => { state = saved; undo = []; host.setChapter(state.chapter); draw(); }),
      );
      card.append(resume, el('p', 'jp-or', 'Or start a new game (the saved one is replaced):'));
    }

    let chapter = saved?.chapter || 'island';
    const chap = el('div', 'jp-choice');
    chap.setAttribute('role', 'group');
    chap.setAttribute('aria-label', 'Which chapter');
    for (const [id, b] of Object.entries(BOARDS)) {
      const btn = button(`${b.chapter} · ${b.title}`, 'jp-pill', () => {
        chapter = id;
        chap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
        host.setChapter(id);
      });
      btn.setAttribute('aria-pressed', String(id === chapter));
      chap.append(btn);
    }

    const names = saved?.groups?.map((g) => g.name) || [];
    let count = Math.min(MAX_GROUPS, Math.max(2, names.length || 4));
    const list = el('div', 'jp-names');
    const countSel = el('select', 'jp-select');
    for (let n = 2; n <= MAX_GROUPS; n++) countSel.append(new Option(`${n} groups`, n, false, n === count));
    const drawNames = () => {
      const typed = [...list.querySelectorAll('input')].map((x) => x.value);
      list.replaceChildren();
      for (let i = 0; i < count; i++) {
        const inp = el('input', 'score-input');
        inp.type = 'text';
        inp.maxLength = 18;
        inp.placeholder = `Group ${i + 1}`;
        inp.value = typed[i] ?? names[i] ?? '';
        inp.setAttribute('aria-label', `Name of group ${i + 1}`);
        inp.spellcheck = false;
        list.append(inp);
      }
    };
    countSel.onchange = () => { count = Number(countSel.value); drawNames(); };
    drawNames();

    const timeSel = el('select', 'jp-select');
    for (const s of TIMERS) timeSel.append(new Option(s ? `${s} second timer` : 'No timer', s, false, s === (saved?.seconds ?? 20)));

    const go = button('Start the game', 'paint-button primary', () => {
      const typed = [...list.querySelectorAll('input')].map((x, i) => x.value.trim() || `Group ${i + 1}`);
      newGame(chapter, typed, Number(timeSel.value));
      host.setChapter(chapter);
      draw();
    });

    const row = el('div', 'jp-row');
    row.append(countSel, timeSel);
    const foot = el('div', 'jp-row');
    foot.append(go, button('Back to the title', 'btn-ghost', () => host.exit()));
    card.append(
      el('h2', null, 'Chapter'), chap,
      el('h2', null, 'Groups'), row, list,
      el('p', 'small', 'Right answers add points. A first wrong answer costs nothing, then other groups can steal. A wrong steal loses the points. Two squares hide Daily Doubles: right wins double the bet. Fix scores, on the board, mends any mistake.'),
      foot,
    );
    if (BOARDS[chapter].placeholder) card.append(el('p', 'jp-note', 'Test board: the clues are placeholders until they are written from the reading.'));
    stage.append(card);
    host.setChapter(chapter);
  }

  function drawBoard() {
    const b = board();
    const head = el('header', 'jp-head');
    const title = el('div', 'jp-title');
    title.append(el('span', 'eyebrow', `Class Jeopardy · ${b.chapter}`), el('strong', null, b.title));
    const picks = el('p', 'jp-picks');
    picks.append('Picking: ', el('b', null, state.groups[state.control].name), el('small', null, ' (click a group below to change)'));
    const fix = button(fixing ? 'Done fixing' : 'Fix scores', 'paint-button' + (fixing ? ' primary' : ''), () => { fixing = !fixing; draw(); });
    fix.title = 'Show −100 and +100 on every group, to fix a mistake';
    head.append(title, picks, tools(
      fix,
      button('Download scores', 'paint-button', exportCsv),
      button('End game', 'paint-button', () => { if (confirm('End the game and show the final scores?')) endGame(); }),
    ));
    const grid = el('div', 'jp-grid');
    grid.style.setProperty('--cols', b.categories.length);
    b.categories.forEach((cat) => grid.append(el('div', 'jp-cat', cat.name)));
    VALUES.forEach((v, r) => b.categories.forEach((cat, c) => {
      const key = keyOf(c, r);
      const used = state.used[key];
      const sq = button(used ? '' : String(v), 'jp-square', () => openClue(key));
      sq.disabled = !!used;
      sq.setAttribute('aria-label', used ? `${cat.name}, ${v}: played` : `${cat.name} for ${v}`);
      if (used?.by != null) sq.append(el('small', null, state.groups[used.by].name));
      grid.append(sq);
    }));
    stage.append(head, grid);
  }

  function drawClue() {
    const o = state.open;
    const { cat, clue, value } = clueAt(o.key);
    root.classList.toggle('jp-scene', !!clue.scene);
    const card = el('section', 'jp-clue');
    card.setAttribute('aria-live', 'polite');
    const top = el('header', 'jp-clue-head');
    top.append(el('span', null, cat.name), el('strong', null, !o.dd ? pts(value) : o.dd.bet == null ? '' : `Daily Double · ${state.groups[o.dd.group].name} bets ${pts(o.dd.bet)}`));
    card.append(top);

    // Daily Double: pick who plays and the bet first, in big buttons
    if (o.dd && o.dd.bet == null) {
      ddDraft ||= { group: o.dd.group, bet: '' }; // after a reload or an undo
      const g = state.groups[ddDraft.group];
      const max = Math.max(g.score, 500);
      card.classList.add('jp-dd');
      card.append(el('p', 'jp-dd-big', 'Daily Double!'));
      const who = el('div', 'jp-pickrow');
      who.setAttribute('role', 'group');
      who.setAttribute('aria-label', 'Which group plays');
      state.groups.forEach((x, i) => {
        const b = button(x.name, 'jp-pick', () => { ddDraft.group = i; ddDraft.bet = ''; draw(); });
        b.setAttribute('aria-pressed', String(i === ddDraft.group));
        who.append(b);
      });
      const bets = el('div', 'jp-pickrow');
      bets.setAttribute('role', 'group');
      bets.setAttribute('aria-label', 'Bet');
      const choices = [...new Set([100, 200, 300, 500, max])].filter((b) => b <= max).sort((a, z) => a - z);
      for (const b of choices) {
        const btn = button(b === max ? `All ${pts(max)}` : pts(b), 'jp-pick', () => { ddDraft.bet = b; placeBet(); });
        bets.append(btn);
      }
      const inp = el('input', 'score-input jp-bet');
      inp.type = 'number';
      inp.min = 0;
      inp.max = max;
      inp.step = 100;
      inp.value = ddDraft.bet;
      inp.placeholder = 'Other';
      inp.setAttribute('aria-label', `Another bet, from 0 to ${max}`);
      const okay = () => inp.value !== '' && Number(inp.value) >= 0 && Number(inp.value) <= max;
      inp.oninput = () => { ddDraft.bet = inp.value; ok.disabled = !okay(); };
      inp.onkeydown = (e) => { if (e.key === 'Enter' && okay()) placeBet(); };
      const ok = button('Bet', 'paint-button', placeBet);
      ok.disabled = !okay();
      bets.append(inp, ok);
      card.append(
        el('p', 'jp-step', 'Who is playing?'), who,
        el('p', 'jp-step', `How much does ${g.name} bet? (0 to ${pts(max)}. Right wins double the bet, wrong loses the bet. No steals.)`), bets,
      );
      stage.append(card);
      return;
    }

    card.append(el('p', 'jp-clue-text', clue.clue));
    if (state.seconds && !o.revealed) {
      const t = el('div', 'jp-timer');
      t.append(el('i'), el('b', null, String(state.seconds)));
      card.append(t);
    }

    const row = el('div', 'jp-row jp-actions');
    if (o.revealed) {
      const ans = el('p', 'jp-answer');
      ans.append(el('span', null, 'Answer: '), clue.answer);
      card.append(ans);
      if (o.last) card.append(el('p', 'jp-result', resultLine(o.last)));
      const back = button('Back to the board', 'paint-button primary', closeClue);
      row.append(back);
      setTimeout(() => back.focus(), 0); // Enter goes back
    } else {
      // one line per group: its name, then ✓ and ✗
      const stealing = o.tried.length > 0 && !o.dd;
      const status = el('p', 'jp-status');
      if (o.dd) status.append('Did ', el('b', null, state.groups[o.dd.group].name), ' get it?');
      else if (o.last && !o.last.right) {
        status.append(el('b', null, state.groups[o.last.group].name), ` was wrong${o.last.points ? ` (${pts(o.last.points)})` : ', no points lost'}. Another group can steal. A wrong steal loses ${pts(value)}.`);
      } else status.append('Click ✓ or ✗ beside the group that answers.');
      card.append(status);
      const judge = el('div', 'jp-judge');
      const gain = o.dd ? 2 * o.dd.bet : value;
      const lose = o.dd ? o.dd.bet : stealing ? value : 0;
      state.groups.forEach((g, i) => {
        if (o.dd && i !== o.dd.group) return;
        const tried = o.tried.includes(i);
        const picked = i === state.control && !tried && !o.dd;
        const cell = el('div', 'jp-judge-cell' + (tried ? ' tried' : '') + (picked ? ' picked' : ''));
        cell.append(el('span', 'jp-judge-name', g.name));
        if (tried) cell.append(el('span', 'jp-judge-tried', '✗ tried'));
        else {
          const yes = button('✓', 'jp-yes', () => mark(i, true));
          const no = button('✗', 'jp-no', () => mark(i, false));
          yes.title = `${g.name} is right: +${pts(gain)}`;
          no.title = lose ? `${g.name} is wrong: −${pts(lose)}` : `${g.name} is wrong: no points lost`;
          yes.setAttribute('aria-label', yes.title);
          no.setAttribute('aria-label', no.title);
          cell.append(yes, no);
        }
        judge.append(cell);
      });
      if (o.dd) judge.classList.add('one');
      card.append(judge);
      if (!o.dd) row.append(button('Nobody: show the answer', 'paint-button', reveal));
    }
    const u = button('Undo', 'btn-ghost', takeBack);
    u.disabled = !undo.length;
    row.append(u);
    card.append(row);
    stage.append(card);
  }

  function resultLine(last) {
    const g = state.groups[last.group].name;
    if (last.right) return `${g} ${pts(last.points)} ✓`;
    return last.points ? `${g} ${pts(last.points)}` : `${g}: wrong`;
  }

  function drawEnd() {
    const card = el('div', 'jp-setup jp-end paint-paper');
    card.append(el('p', 'eyebrow', `Class Jeopardy · ${board().title}`), el('h1', null, 'Final scores'));
    const ranked = state.groups.map((g, i) => ({ ...g, i })).sort((a, z) => z.score - a.score);
    const ol = el('ol', 'jp-final');
    ranked.forEach((g, k) => {
      const li = el('li', k === 0 || g.score === ranked[0].score ? 'top' : '');
      li.append(el('span', null, g.name), el('b', null, pts(g.score)));
      ol.append(li);
    });
    const row = el('div', 'jp-row');
    row.append(
      button('Download scores (.csv)', 'paint-button primary', exportCsv),
      button('Back to the board', 'paint-button', () => { remember(); state.ended = false; save(); draw(); }),
      button('New game', 'paint-button', () => { state = { setup: true }; undo = []; draw(); }),
      button('Back to the title', 'btn-ghost', () => host.exit()),
    );
    if (allUsed()) row.children[1].hidden = true;
    card.append(ol, row);
    stage.append(card);
  }

  function drawBar() {
    bar.replaceChildren();
    if (!state || state.setup) { bar.hidden = true; return; }
    bar.hidden = false;
    const onBoard = !state.open && !state.ended;
    // gold marks who picks; on a Daily Double, whoever the teacher chose to play it
    const dd = state.open?.dd;
    const lit = dd ? (dd.bet == null && ddDraft ? ddDraft.group : dd.group) : state.control;
    bar.classList.toggle('fixing', fixing);
    state.groups.forEach((g, i) => {
      const chip = el('div', 'jp-chip');
      chip.classList.toggle('control', !state.ended && i === lit && !state.open?.tried.includes(i));
      const main = el(onBoard && !fixing ? 'button' : 'div', 'jp-chip-main');
      if (main.tagName === 'BUTTON') {
        main.type = 'button';
        main.title = `${g.name} picks the next square`;
        main.onclick = () => { remember(); state.control = i; save(); draw(); };
      }
      main.append(el('span', 'jp-name', g.name), el('b', 'jp-score', pts(g.score)));
      chip.append(main);
      if (fixing) {
        const adj = el('div', 'jp-adjust');
        const minus = button(`−${ADJUST}`, '', () => adjust(i, -ADJUST));
        const plus = button(`+${ADJUST}`, '', () => adjust(i, ADJUST));
        minus.setAttribute('aria-label', `Take ${ADJUST} from ${g.name}`);
        plus.setAttribute('aria-label', `Give ${g.name} ${ADJUST}`);
        adj.append(minus, plus);
        chip.append(adj);
      }
      bar.append(chip);
    });
  }

  // ------------------------------------------------------------ open and close

  return {
    open() {
      // always the setup screen first: it offers to carry on a saved game
      root.hidden = false;
      state = { setup: true };
      undo = [];
      draw();
    },
    close() {
      stopTimer();
      root.hidden = true;
      ddDraft = null;
    },
    get state() { return state; },
    takeBack,
  };
}
