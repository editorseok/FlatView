import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

import { detectNumericColumns, parseCsv } from '../dist/shared/csv.js';

test('parseCsv handles commas inside quoted cells and escaped quotes', () => {
  const input = [
    'name,note',
    'Alice,"hello, world"',
    'Bob,"He said ""hi"""',
  ].join('\n');

  assert.deepEqual(parseCsv(input).rawRows, [
    ['name', 'note'],
    ['Alice', 'hello, world'],
    ['Bob', 'He said "hi"'],
  ]);
});

test('parseCsv accepts both CRLF and LF line endings', () => {
  const input = 'city,value\r\nSeoul,10\nBusan,20\r\nIncheon,30';

  assert.deepEqual(parseCsv(input).rawRows, [
    ['city', 'value'],
    ['Seoul', '10'],
    ['Busan', '20'],
    ['Incheon', '30'],
  ]);
});

test('parseCsv preserves empty cells', () => {
  const input = [
    'name,score,comment',
    'Alice,10,',
    'Bob,,missing score',
    ',0,missing name',
  ].join('\n');

  assert.deepEqual(parseCsv(input).rawRows, [
    ['name', 'score', 'comment'],
    ['Alice', '10', ''],
    ['Bob', '', 'missing score'],
    ['', '0', 'missing name'],
  ]);
});

test('parseCsv ignores trailing blank lines without dropping empty cells in data rows', () => {
  const input = 'left,right\n1,\n2,3\n\n\r\n';

  assert.deepEqual(parseCsv(input).rawRows, [
    ['left', 'right'],
    ['1', ''],
    ['2', '3'],
  ]);
});

test('detectNumericColumns finds numeric columns from parsed CSV rows', () => {
  const parsed = parseCsv([
    'quarter,revenue,cost,region',
    'Q1,100.5,45.2,KR',
    'Q2,200,80,US',
    'Q3,,90,JP',
    'Total,300.5,215.2,global',
  ].join('\n'));

  assert.deepEqual(
    detectNumericColumns(parsed.rows, parsed.headers).map((column) => column.header),
    ['revenue', 'cost']
  );
});

test('sample CSV files remain parseable and useful for manual chart tests', async () => {
  const [salesCsv, edgeCaseCsv, textOnlyCsv] = await Promise.all([
    fs.readFile('samples/sales.csv', 'utf8'),
    fs.readFile('samples/csv-edge-cases.csv', 'utf8'),
    fs.readFile('samples/text-only.csv', 'utf8')
  ]);

  const sales = parseCsv(salesCsv);
  const edgeCases = parseCsv(edgeCaseCsv);
  const textOnly = parseCsv(textOnlyCsv);

  assert.deepEqual(
    detectNumericColumns(sales.rows, sales.headers).map((column) => column.header),
    ['Revenue', 'Cost', 'Customers']
  );
  assert.equal(edgeCases.rows[0].cells[1], 'hello, world');
  assert.equal(edgeCases.rows[1].cells[1], 'He said "hi"');
  assert.deepEqual(detectNumericColumns(textOnly.rows, textOnly.headers), []);
});

test('large sample CSV has 10000 data rows and chartable numeric columns', async () => {
  const largeSalesCsv = await fs.readFile('samples/sales-10000.csv', 'utf8');
  const parsed = parseCsv(largeSalesCsv);
  const numericHeaders = detectNumericColumns(parsed.rows, parsed.headers).map((column) => column.header);

  assert.equal(parsed.rows.length, 10000);
  assert.deepEqual(
    numericHeaders,
    ['Revenue', 'Cost', 'Customers', 'Satisfaction']
  );
});
