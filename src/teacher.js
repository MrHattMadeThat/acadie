import '@fontsource-variable/fraunces';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './teacher.css';
import { parseStudentScoreCsv, toCsv, downloadCsv, localDateStamp } from './scores.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// Map of `${chapter}::${studentLower}` -> parsed student record
const submissions = new Map();
let activeChapter = null;
let sortMode = 'hardest'; // 'hardest' | 'order'
let onlyMissed = false;
const openQuestions = new Set();
const openStudents = new Set();

function showNotice(text) {
  const n = $('notice');
  if (!text) { n.hidden = true; n.textContent = ''; return; }
  n.textContent = text;
  n.hidden = false;
}

// Recursively read File objects from drag-and-drop (supports Teams folders with per-student subfolders).
async function collectDroppedFiles(dataTransfer) {
  const files = [];
  const items = [...(dataTransfer.items || [])];
  const entries = items.map((it) => it.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) {
    async function walk(entry) {
      if (entry.isFile) {
        const file = await new Promise((res, rej) => entry.file(res, rej));
        files.push(file);
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        while (true) {
          const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
          if (!batch.length) break;
          for (const child of batch) await walk(child);
        }
      }
    }
    for (const entry of entries) await walk(entry);
    return files;
  }
  return [...(dataTransfer.files || [])];
}

async function ingestFiles(fileList) {
  const csvFiles = [...fileList].filter((f) => /\.csv$/i.test(f.name) || f.type === 'text/csv');
  if (!csvFiles.length) {
    showNotice('No .csv files found in what you selected.');
    return;
  }
  let added = 0;
  let updated = 0;
  const skipped = [];

  for (const file of csvFiles) {
    try {
      const text = await file.text();
      const parsed = parseStudentScoreCsv(text, file.name);
      if (!parsed) { skipped.push(file.name); continue; }
      const key = `${parsed.chapter}::${parsed.student.toLowerCase()}`;
      if (submissions.has(key)) updated++;
      else added++;
      submissions.set(key, parsed);
    } catch {
      skipped.push(file.name);
    }
  }

  const chapters = getChapters();
  if (!activeChapter || !chapters.includes(activeChapter)) activeChapter = chapters[0] || null;

  const parts = [];
  if (added) parts.push(`Loaded ${added} student ${added === 1 ? 'file' : 'files'}.`);
  if (updated) parts.push(`Updated ${updated} duplicate ${updated === 1 ? 'entry' : 'entries'}.`);
  if (skipped.length) parts.push(`Skipped ${skipped.length} unrecognized CSV ${skipped.length === 1 ? 'file' : 'files'} (${skipped.slice(0, 3).join(', ')}${skipped.length > 3 ? '…' : ''}).`);
  showNotice(parts.join(' '));
  render();
}

function getChapters() {
  return [...new Set([...submissions.values()].map((s) => s.chapter))].sort();
}

function summarize(chapter) {
  const students = [...submissions.values()]
    .filter((s) => s.chapter === chapter)
    .sort((a, b) => a.student.localeCompare(b.student, undefined, { sensitivity: 'base' }));

  const qMap = new Map();
  let orderCounter = 0;

  const studentSummaries = students.map((s) => {
    let answered = 0;
    let firstTryCount = 0;
    let wrongTotal = 0;
    let retriedGold = 0;
    const missed = [];

    for (const it of s.items) {
      if (!qMap.has(it.id)) {
        qMap.set(it.id, {
          id: it.id,
          stopNum: it.stopNum,
          stop: it.stop,
          qNum: it.qNum,
          type: it.type,
          prompt: it.prompt,
          order: orderCounter++,
          answered: 0,
          missed: 0,
          wrongSum: 0,
          wrongCount: 0,
          maxWrong: 0,
          missedBy: [],
        });
      }
      const q = qMap.get(it.id);
      if (it.firstTry !== null) {
        answered++;
        q.answered++;
        if (it.firstTry) {
          firstTryCount++;
        } else {
          q.missed++;
          q.missedBy.push({ student: s.student, wrong: it.wrong, result: it.result });
          missed.push(it);
          if (it.finalMark === 'Gold') retriedGold++;
        }
      }
      if (typeof it.wrong === 'number') {
        wrongTotal += it.wrong;
        q.wrongSum += it.wrong;
        q.wrongCount++;
        if (it.wrong > q.maxWrong) q.maxWrong = it.wrong;
      }
    }

    const total = s.items.length;
    const pct = total ? Math.round((100 * firstTryCount) / total) : 0;
    return { ...s, total, answered, firstTryCount, pct, wrongTotal, retriedGold, missed };
  });

  const questions = [...qMap.values()].map((q) => {
    const missRate = q.answered ? q.missed / q.answered : 0;
    const avgWrong = q.wrongCount ? q.wrongSum / q.wrongCount : null;
    q.missedBy.sort((a, b) => (b.wrong ?? 0) - (a.wrong ?? 0) || a.student.localeCompare(b.student));
    return { ...q, missRate, avgWrong };
  });

  const byHardest = questions.slice().sort(
    (a, b) => b.missRate - a.missRate || (b.avgWrong ?? -1) - (a.avgWrong ?? -1) || a.order - b.order,
  );
  const byOrder = questions.slice().sort(
    (a, b) => a.stopNum - b.stopNum || a.qNum - b.qNum || a.order - b.order,
  );

  return { students: studentSummaries, questions, byHardest, byOrder };
}

function render() {
  const chapters = getChapters();
  $('clear-all').hidden = submissions.size === 0;
  $('report').hidden = chapters.length === 0;
  if (!chapters.length) return;

  if (!activeChapter || !chapters.includes(activeChapter)) activeChapter = chapters[0];

  // Chapter tabs
  const tabs = $('chapter-tabs');
  tabs.replaceChildren(...chapters.map((ch) => {
    const count = [...submissions.values()].filter((s) => s.chapter === ch).length;
    const b = el('button', 't-tab', `${ch} (${count})`);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(ch === activeChapter));
    b.onclick = () => { activeChapter = ch; openQuestions.clear(); openStudents.clear(); render(); };
    return b;
  }));

  const data = summarize(activeChapter);

  // Overview stats
  $('stat-students').textContent = String(data.students.length);
  const avgPct = data.students.length
    ? Math.round(data.students.reduce((n, s) => n + s.pct, 0) / data.students.length)
    : 0;
  const avgRight = data.students.length
    ? (data.students.reduce((n, s) => n + s.firstTryCount, 0) / data.students.length).toFixed(1)
    : '0';
  const totalQs = data.questions.length;
  $('stat-avg').textContent = `${avgPct}%`;
  $('stat-avg-sub').textContent = `${avgRight} of ${totalQs} right on 1st try`;

  const top = data.byHardest[0];
  if (top && top.missed > 0) {
    $('stat-hardest').textContent = top.prompt;
    const pct = Math.round(top.missRate * 100);
    const wrongNote = top.avgWrong != null ? ` · avg ${top.avgWrong.toFixed(1)} wrong tries` : '';
    $('stat-hardest-sub').textContent = `Stop ${top.stopNum} (${top.stop}) · ${top.missed} of ${top.answered} missed (${pct}%)${wrongNote}`;
  } else {
    $('stat-hardest').textContent = 'No missed questions yet';
    $('stat-hardest-sub').textContent = 'Everyone got every question right on the first try.';
  }

  // Questions table
  const qList = (sortMode === 'hardest' ? data.byHardest : data.byOrder)
    .filter((q) => !onlyMissed || q.missed > 0);
  const qBody = $('questions-body');
  qBody.replaceChildren();

  if (!qList.length) {
    const tr = el('tr');
    const td = el('td', 't-empty', 'No questions match this filter.');
    td.colSpan = 4;
    tr.append(td);
    qBody.append(tr);
  } else {
    for (const q of qList) {
      const pct = Math.round(q.missRate * 100);
      const isOpen = openQuestions.has(q.id);
      const tr = el('tr', `t-row${isOpen ? ' open' : ''}`);

      const tdStop = el('td');
      tdStop.append(
        el('span', 't-stop-num', `Stop ${q.stopNum}`),
        el('span', 't-stop-name', q.stop),
      );

      const tdPrompt = el('td');
      tdPrompt.append(document.createTextNode(q.prompt), el('span', 't-qid', q.id));

      const tdMiss = el('td');
      const wrap = el('div', 't-bar-wrap');
      const bar = el('div', 't-bar');
      const fill = el('div', `t-bar-fill${pct >= 50 ? ' high' : pct >= 25 ? ' mid' : ''}`);
      fill.style.width = `${pct}%`;
      bar.append(fill);
      wrap.append(bar, el('span', 't-miss-label', `${q.missed}/${q.answered} (${pct}%)`));
      tdMiss.append(wrap);

      const tdWrong = el('td');
      if (q.avgWrong == null) {
        tdWrong.textContent = q.type === 'play' ? 'Mission' : '—';
      } else {
        tdWrong.textContent = q.maxWrong > 0 ? `${q.avgWrong.toFixed(1)} (max ${q.maxWrong})` : '0.0';
      }

      tr.append(tdStop, tdPrompt, tdMiss, tdWrong);
      tr.onclick = () => {
        if (openQuestions.has(q.id)) openQuestions.delete(q.id);
        else openQuestions.add(q.id);
        render();
      };
      qBody.append(tr);

      if (isOpen) {
        const dTr = el('tr', 't-detail');
        const dTd = el('td');
        dTd.colSpan = 4;
        const box = el('div', 't-detail-box');
        if (!q.missedBy.length) {
          box.textContent = 'Everyone got this right on the first try.';
        } else {
          box.append(el('strong', null, `Missed on first try (${q.missedBy.length}):`));
          const pills = el('div', 't-pill-list');
          for (const m of q.missedBy) {
            const extra = typeof m.wrong === 'number' && m.wrong > 0 ? ` (${m.wrong})` : m.result && m.result !== 'Needed more tries' ? ` (${m.result})` : '';
            pills.append(el('span', 't-pill', `${m.student}${extra}`));
          }
          box.append(pills);
        }
        dTd.append(box);
        dTr.append(dTd);
        qBody.append(dTr);
      }
    }
  }

  // Students table
  const sBody = $('students-body');
  sBody.replaceChildren();
  for (const s of data.students) {
    const key = `${s.chapter}::${s.student.toLowerCase()}`;
    const isOpen = openStudents.has(key);
    const tr = el('tr', `t-row${isOpen ? ' open' : ''}`);
    tr.append(
      el('td', null, s.student),
      el('td', null, `${s.firstTryCount} / ${s.total}`),
      el('td', null, `${s.pct}%`),
      el('td', null, String(s.wrongTotal)),
      el('td', null, s.retriedGold ? String(s.retriedGold) : '—'),
      el('td', null, s.date || '—'),
    );
    tr.onclick = () => {
      if (openStudents.has(key)) openStudents.delete(key);
      else openStudents.add(key);
      render();
    };
    sBody.append(tr);

    if (isOpen) {
      const dTr = el('tr', 't-detail');
      const dTd = el('td');
      dTd.colSpan = 6;
      const box = el('div', 't-detail-box');
      if (!s.missed.length) {
        box.textContent = 'Every question right on the first try.';
      } else {
        box.append(el('strong', null, `Missed on first try (${s.missed.length}):`));
        const ul = el('ul');
        for (const it of s.missed) {
          const detail = typeof it.wrong === 'number' && it.wrong > 0
            ? `${it.wrong} wrong ${it.wrong === 1 ? 'try' : 'tries'}`
            : it.result || 'needed more tries';
          const retried = it.finalMark === 'Gold' ? ' · retried to gold' : '';
          ul.append(el('li', null, `Stop ${it.stopNum} (${it.stop}): ${it.prompt} — ${detail}${retried}`));
        }
        box.append(ul);
      }
      dTd.append(box);
      dTr.append(dTd);
      sBody.append(dTr);
    }
  }
}

function exportQuestionReport() {
  if (!activeChapter) return;
  const data = summarize(activeChapter);
  const headers = ['Rank', 'Stop #', 'Stop', 'Question ID', 'Prompt', 'Missed on 1st Try', 'Answered', 'Miss %', 'Avg Wrong Tries', 'Max Wrong Tries', 'Students Who Missed'];
  const rows = data.byHardest.map((q, idx) => [
    idx + 1,
    q.stopNum,
    q.stop,
    q.id,
    q.prompt,
    q.missed,
    q.answered,
    `${Math.round(q.missRate * 100)}%`,
    q.avgWrong == null ? '' : q.avgWrong.toFixed(2),
    q.avgWrong == null ? '' : q.maxWrong,
    q.missedBy.map((m) => (typeof m.wrong === 'number' && m.wrong > 0 ? `${m.student} (${m.wrong})` : m.student)).join('; '),
  ]);
  const slug = activeChapter.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  downloadCsv(`acadie-questions-${slug}-${localDateStamp()}.csv`, toCsv(headers, rows));
}

function exportClassTable() {
  if (!activeChapter) return;
  const data = summarize(activeChapter);
  const qs = data.byOrder;
  const headers = ['Student', 'Date', 'First-Try Score', 'Total Questions', 'First-Try %', 'Total Wrong Tries', 'Retried to Gold', ...qs.map((q) => q.id)];
  const rows = data.students.map((s) => {
    const byId = new Map(s.items.map((it) => [it.id, it]));
    return [
      s.student,
      s.date,
      s.firstTryCount,
      s.total,
      `${s.pct}%`,
      s.wrongTotal,
      s.retriedGold,
      ...qs.map((q) => {
        const it = byId.get(q.id);
        if (!it) return '';
        if (it.firstTry) return '1st try';
        if (typeof it.wrong === 'number' && it.wrong > 0) return `${it.wrong} wrong`;
        return it.result || 'Missed';
      }),
    ];
  });
  const slug = activeChapter.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  downloadCsv(`acadie-class-${slug}-${localDateStamp()}.csv`, toCsv(headers, rows));
}

// Wire controls
const dz = $('dropzone');
dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
dz.addEventListener('dragleave', (e) => { if (!dz.contains(e.relatedTarget)) dz.classList.remove('over'); });
dz.addEventListener('drop', async (e) => {
  e.preventDefault();
  dz.classList.remove('over');
  const files = await collectDroppedFiles(e.dataTransfer);
  await ingestFiles(files);
});

$('pick-files').onclick = () => $('file-input').click();
$('pick-folder').onclick = () => $('folder-input').click();
$('file-input').onchange = async (e) => { await ingestFiles(e.target.files); e.target.value = ''; };
$('folder-input').onchange = async (e) => { await ingestFiles(e.target.files); e.target.value = ''; };
$('clear-all').onclick = () => {
  submissions.clear();
  activeChapter = null;
  openQuestions.clear();
  openStudents.clear();
  showNotice('');
  render();
};

$('sort-hardest').onclick = () => {
  sortMode = 'hardest';
  $('sort-hardest').setAttribute('aria-pressed', 'true');
  $('sort-order').setAttribute('aria-pressed', 'false');
  render();
};
$('sort-order').onclick = () => {
  sortMode = 'order';
  $('sort-hardest').setAttribute('aria-pressed', 'false');
  $('sort-order').setAttribute('aria-pressed', 'true');
  render();
};
$('only-missed').onchange = (e) => { onlyMissed = e.target.checked; render(); };
$('export-questions').onclick = exportQuestionReport;
$('export-class').onclick = exportClassTable;
