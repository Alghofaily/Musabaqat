// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
// Date: 2026-12-01
// Reads the host's letter questions. Columns, in order, with Arabic headers:
//   الحرف، السؤال، الإجابة
// The letter is one of the 28 (أ … ي; ا/إ/آ count as أ, هـ as ه); the answer should start with it.
// The first row is skipped as the header when its first cell is the word "الحرف" (or "Letter").
// Commas, semicolons or tabs all work (Excel in Arabic often saves with semicolons), and quoted
// cells may hold commas or new lines.
(function (root) {
  const MAX_CELL = 300;   // characters in one question or answer
  const MAX_ROWS = 5000;  // questions in one file
  const HEADERS = ['الحرف', 'السؤال', 'الإجابة'];
  const HEADER = /^(الحرف|حرف|letter)$/i; // the header's first cell, exactly

  function splitCSV(text) { // RFC 4180 cells; the delimiter is whichever of , ; tab splits the first line most
    text = String(text).replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0];
    const delim = [';', '\t'].reduce((best, d) => (first.split(d).length > first.split(best).length ? d : best), ',');
    const rows = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && cell.trim() === '') { quoted = true; cell = ''; }
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  // normLetter: rules.js normLetter (a typed letter -> one of the 28, or null).
  // Returns { questions: [[letter, question, answer]...], skipped: [{ line, why }] }.
  // why: 'missing' (a cell is empty), 'letter' (not one of the 28), 'long', 'limit'.
  function questionsFromCSV(text, normLetter) {
    const rows = splitCSV(text), questions = [], skipped = [];
    let seenFirst = false;
    rows.forEach((r, i) => {
      const cells = r.map(s => s.trim()), line = i + 1;
      if (cells.every(s => !s)) return; // blank line
      if (!seenFirst) { seenFirst = true; if (HEADER.test(cells[0])) return; }
      const [l, q, a] = cells;
      if (![l, q, a].every(Boolean)) return skipped.push({ line, why: 'missing' });
      const letter = normLetter(l);
      if (!letter) return skipped.push({ line, why: 'letter' });
      if ([q, a].some(s => s.length > MAX_CELL)) return skipped.push({ line, why: 'long' });
      if (questions.length >= MAX_ROWS) return skipped.push({ line, why: 'limit' });
      questions.push([letter, q, a]);
    });
    return { questions, skipped };
  }

  const TEMPLATE = '﻿' + HEADERS.join(',') + '\r\n' // the BOM makes Excel read the file as UTF-8
    + 'ط,عاصمة اليابان؟,طوكيو\r\n'
    + '"ج","مؤلف كتاب ""البخلاء""؟",الجاحظ\r\n';

  root.KhaliyaCSV = { splitCSV, questionsFromCSV, TEMPLATE, HEADERS, MAX_CELL, MAX_ROWS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.KhaliyaCSV;
})(typeof window !== 'undefined' ? window : globalThis);
