// Student score CSV export and parser, shared between the finish screen (main.js)
// and the local Teacher Summary page (teacher.html / teacher.js).

export const SCORE_HEADERS = [
  'Student',
  'Chapter',
  'Date',
  'Stop #',
  'Stop',
  'Question #',
  'Question ID',
  'Type',
  'Prompt',
  'First Try',
  'Wrong Tries',
  'Result',
  'Final Mark',
];

export function csvCell(value) {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers, rows) {
  return [
    headers.map(csvCell).join(','),
    ...rows.map((r) => r.map(csvCell).join(',')),
  ].join('\r\n') + '\r\n';
}

export function localDateStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function slug(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'student';
}

function formatResult(task, first) {
  if (!first) return 'Unanswered';
  if (task.type === 'play') return first.firstTry ? 'Played' : 'Watched';
  if (first.firstTry) return 'First try';
  if (typeof first.wrong === 'number' && first.wrong > 0) {
    return first.wrong === 1 ? '1 wrong try' : `${first.wrong} wrong tries`;
  }
  return 'Needed more tries';
}

export function buildScoreCsv({ studentName, chapter, chapterNumber, stops, save }) {
  const name = studentName.trim();
  const date = localDateStamp();
  const chapterLabel = `Chapter ${chapterNumber}: ${chapter.title}`;
  const rows = [];

  stops.forEach((stop, stopIdx) => {
    const marks = save.marks?.[stop.id] || [];
    const firsts = save.first?.[stop.id] || [];
    stop.tasks.forEach((task, taskIdx) => {
      const mark = marks[taskIdx] || null;
      const recorded = firsts[taskIdx] || (mark ? { firstTry: mark === 'gold', wrong: null } : null);
      const firstTryText = recorded ? (recorded.firstTry ? 'Yes' : 'No') : 'Unanswered';
      const wrongText = task.type === 'play' || !recorded || recorded.wrong == null ? '' : String(recorded.wrong);
      const finalMark = mark === 'gold' ? 'Gold' : mark === 'white' ? 'White' : '';
      rows.push([
        name,
        chapterLabel,
        date,
        stopIdx + 1,
        stop.title,
        taskIdx + 1,
        `${stop.id}.${taskIdx + 1}`,
        task.type,
        task.prompt,
        firstTryText,
        wrongText,
        formatResult(task, recorded),
        finalMark,
      ]);
    });
  });

  const filename = `acadie-${chapter.id}-${slug(name)}-${date}.csv`;
  const csv = toCsv(SCORE_HEADERS, rows);
  return { filename, csv, rows };
}

export function downloadCsv(filename, csvText) {
  // Prepend UTF-8 BOM so Excel on Windows renders French accents and smart quotes cleanly.
  const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// RFC 4180 CSV parser supporting quoted fields, embedded newlines, escaped quotes, and BOM.
export function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function parseStudentScoreCsv(text, filename = '') {
  const grid = parseCsv(text);
  if (grid.length < 2) return null;
  const header = grid[0].map((h) => h.trim());
  const col = (name) => header.indexOf(name);
  const iStudent = col('Student');
  const iChapter = col('Chapter');
  const iDate = col('Date');
  const iStopNum = col('Stop #');
  const iStop = col('Stop');
  const iQNum = col('Question #');
  const iQId = col('Question ID');
  const iType = col('Type');
  const iPrompt = col('Prompt');
  const iFirst = col('First Try');
  const iWrong = col('Wrong Tries');
  const iResult = col('Result');
  const iFinal = col('Final Mark');

  if (iQId < 0 || iFirst < 0 || iPrompt < 0) return null;

  const items = grid.slice(1).map((r) => {
    const rawFirst = (r[iFirst] || '').trim().toLowerCase();
    const firstTry = rawFirst === 'yes' ? true : rawFirst === 'no' ? false : null;
    const rawWrong = iWrong >= 0 ? (r[iWrong] || '').trim() : '';
    const wrong = rawWrong !== '' && !Number.isNaN(Number(rawWrong)) ? Number(rawWrong) : null;
    return {
      stopNum: iStopNum >= 0 ? Number(r[iStopNum]) || 0 : 0,
      stop: iStop >= 0 ? (r[iStop] || '').trim() : '',
      qNum: iQNum >= 0 ? Number(r[iQNum]) || 0 : 0,
      id: (r[iQId] || '').trim(),
      type: iType >= 0 ? (r[iType] || '').trim() : '',
      prompt: (r[iPrompt] || '').trim(),
      firstTry,
      wrong,
      result: iResult >= 0 ? (r[iResult] || '').trim() : '',
      finalMark: iFinal >= 0 ? (r[iFinal] || '').trim() : '',
    };
  }).filter((it) => it.id);

  if (!items.length) return null;
  const firstRow = grid[1];
  const student = (iStudent >= 0 ? firstRow[iStudent] : '').trim() || filename.replace(/\.csv$/i, '') || 'Student';
  const chapter = (iChapter >= 0 ? firstRow[iChapter] : '').trim() || 'Acadie';
  const date = (iDate >= 0 ? firstRow[iDate] : '').trim();

  return { student, chapter, date, filename, items };
}
