// PROTOTYPE - NOT FOR PRODUCTION
// Question: does a board where every cell is a route (block the rival, or build your own chain) make a two-team quiz more tense than plain points?
// Date: 2026-12-01
// Checks the letter-question file reader. Run: node prototypes/khaliyat-al-huroof/csv.test.js
const test = require('node:test');
const assert = require('node:assert');
const { questionsFromCSV, splitCSV, TEMPLATE } = require('./csv.js');
const { normLetter } = require('./rules.js');
const read = text => questionsFromCSV(text, normLetter);

test('reads the template: header skipped, quotes and doubled quotes kept', () => {
  const { questions, skipped } = read(TEMPLATE);
  assert.deepStrictEqual(questions, [['ط', 'عاصمة اليابان؟', 'طوكيو'], ['ج', 'مؤلف كتاب "البخلاء"؟', 'الجاحظ']]);
  assert.deepStrictEqual(skipped, []);
});

test('semicolons, a new line inside quotes, CRLF, no header; letters normalised', () => {
  const { questions } = read('ا;"سؤال\nبسطرين";أحمد\r\nهـ;سؤال;هدى\r\n');
  assert.deepStrictEqual(questions, [['أ', 'سؤال\nبسطرين', 'أحمد'], ['ه', 'سؤال', 'هدى']]);
});

test('bad rows are skipped with their line and reason, blank lines ignored', () => {
  const long = 'س'.repeat(301);
  const { questions, skipped } = read('الحرف,السؤال,الإجابة\nب,سؤال,\n\nxx,سؤال,جواب\nب,' + long + ',جواب\nب,سؤال,باب\n');
  assert.deepStrictEqual(questions, [['ب', 'سؤال', 'باب']]);
  assert.deepStrictEqual(skipped, [{ line: 2, why: 'missing' }, { line: 4, why: 'letter' }, { line: 5, why: 'long' }]);
});

test('a first row of questions is not mistaken for a header', () => {
  assert.strictEqual(read('ح,ما الحرف الذي…؟,حاء\n').questions.length, 1);
  assert.strictEqual(read(' الحرف , السؤال , الإجابة \nح,س,ج\n').questions.length, 1);
});

test('splitCSV keeps empty cells', () => {
  assert.deepStrictEqual(splitCSV('a,,c'), [['a', '', 'c']]);
});
