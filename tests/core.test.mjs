import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CATS, DEFAULT_INCOME_CATS, setLang, todayStr, parseAmount, shiftMonth, fmt, fmtSigned,
  itype, totalsByCat, summarize, catOrder, cleanItem, cleanCats, cleanFileName, daysIn, ymd,
  itemKey, cleanTpl, tplKey, norm, findCat, parseMoney, dateTok, parseOne, parseQuick
} from '../js/core.js';

const NOW = new Date(2026, 11, 8, 10, 0, 0); // 2026-12-08 local

function ctx(extra) {
  return Object.assign({
    cats: DEFAULT_CATS.slice(), incCats: DEFAULT_INCOME_CATS.slice(),
    sel: { out: DEFAULT_CATS[0], in: DEFAULT_INCOME_CATS[0] },
    alias: {}, tpl: [], hidden: {}, items: new Map(), now: NOW
  }, extra);
}

test('todayStr / shiftMonth / daysIn', () => {
  assert.equal(todayStr(NOW), '2026-12-08');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(daysIn('2024-02'), 29);
  assert.equal(daysIn('2026-02'), 28);
  assert.equal(daysIn('2026-12'), 31);
});

test('parseAmount: shorthand under 1,000 means thousands', () => {
  assert.deepEqual(parseAmount(''), { typed: 0, value: 0, shorthand: false });
  assert.deepEqual(parseAmount('35'), { typed: 35, value: 35000, shorthand: true });
  assert.deepEqual(parseAmount('1.500.000'), { typed: 1500000, value: 1500000, shorthand: false });
  assert.equal(parseAmount('1000').value, 1000);
  assert.equal(parseAmount('12345678901234').typed, 1234567890); // capped at 10 digits
});

test('parseMoney: suffixes, separators, shorthand', () => {
  assert.equal(parseMoney('35'), 35000);
  assert.equal(parseMoney('50k'), 50000);
  assert.equal(parseMoney('15tr'), 15000000);
  assert.equal(parseMoney('1,5tr'), 1500000);
  assert.equal(parseMoney('1.5m'), 1500000);
  assert.equal(parseMoney('20nghin'), 20000);
  assert.equal(parseMoney('1.500.000'), 1500000);
  assert.equal(parseMoney('1000'), 1000);
  assert.equal(parseMoney('2,5'), 2500);
  assert.equal(parseMoney('abc'), 0);
  assert.equal(parseMoney('cf'), 0);
});

test('fmt / fmtSigned follow the language', () => {
  setLang('vi');
  assert.equal(fmt(1500000), '1.500.000đ');
  assert.equal(fmtSigned(-35000), '−35.000đ');
  assert.equal(fmtSigned(0), '0đ');
  setLang('en');
  assert.equal(fmt(1500000), '1,500,000đ');
  assert.equal(fmtSigned(2000), '+2,000đ');
  setLang('vi');
});

test('norm strips accents and đ', () => {
  assert.equal(norm('Cà phê'), 'ca phe');
  assert.equal(norm(' Đi lại '), 'di lai');
  assert.equal(norm(null), '');
});

test('dateTok: relative words and d/m', () => {
  assert.equal(dateTok('hqua', NOW), '2026-12-07');
  assert.equal(dateTok('homqua', NOW), '2026-12-07');
  assert.equal(dateTok('hkia', NOW), '2026-12-06');
  assert.equal(dateTok('5/11', NOW), '2026-11-05');
  assert.equal(dateTok('25/12', NOW), '2025-12-25'); // future date means last year
  assert.equal(dateTok('32/1', NOW), null);
  assert.equal(dateTok('cf', NOW), null);
});

test('findCat: exact then prefix match', () => {
  assert.equal(findCat(DEFAULT_CATS, 'an uong'), 'Ăn uống');
  assert.equal(findCat(DEFAULT_CATS, 'hoa'), 'Hóa đơn & nhà ở');
  assert.equal(findCat(DEFAULT_CATS, 'xyz'), null);
});

test('parseOne: built-in shortcuts, income, date', () => {
  assert.deepEqual(parseOne('cf 35', ctx()), { type: 'out', cat: 'Ăn uống', note: 'Cà phê', amount: 35000, date: null });
  assert.deepEqual(parseOne('+luong 15tr', ctx()), { type: 'in', cat: 'Lương', note: '', amount: 15000000, date: null });
  assert.deepEqual(parseOne('hqua xang 50k', ctx()), { type: 'out', cat: 'Đi lại', note: 'Xăng', amount: 50000, date: '2026-12-07' });
  assert.equal(parseOne('35 pho', ctx()).amount, 35000); // amount first also works
  assert.equal(parseOne('  ', ctx()), null);
});

test('parseOne: category name, fallback to selected category', () => {
  assert.deepEqual(parseOne('mua sam 200', ctx()), { type: 'out', cat: 'Mua sắm', note: '', amount: 200000, date: null });
  const r = parseOne('quà tặng 100', ctx({ sel: { out: 'Khác', in: 'Lương' } }));
  assert.equal(r.cat, 'Khác');
  assert.equal(r.note, 'quà tặng');
});

test('parseOne: user alias beats template and built-in', () => {
  const c = ctx({
    alias: { cf: { type: 'out', cat: 'Khác', note: 'Highlands', amount: 59000 } },
    tpl: [{ type: 'out', cat: 'Mua sắm', note: 'cf', amount: 1000 }]
  });
  assert.deepEqual(parseOne('cf', c), { type: 'out', cat: 'Khác', note: 'Highlands', amount: 59000, date: null });
  assert.equal(parseOne('cf 40', c).amount, 40000);
});

test('parseOne: template, hidden built-in, history', () => {
  const tplCtx = ctx({ tpl: [{ type: 'out', cat: 'Mua sắm', note: 'Sách', amount: 90000 }] });
  assert.deepEqual(parseOne('sach', tplCtx), { type: 'out', cat: 'Mua sắm', note: 'Sách', amount: 90000, date: null });

  const hid = parseOne('cf 35', ctx({ hidden: { cf: 1 }, sel: { out: 'Khác', in: 'Lương' } }));
  assert.equal(hid.cat, 'Khác');

  const items = new Map([
    ['a', { amount: 30000, cat: 'Đi lại', type: 'out', note: 'Gửi xe tháng', date: '2026-11-01', ts: 1 }],
    ['b', { amount: 120000, cat: 'Hóa đơn & nhà ở', type: 'out', note: 'Internet', date: '2026-11-02', ts: 2 }],
    ['c', { amount: 150000, cat: 'Hóa đơn & nhà ở', type: 'out', note: 'Internet', date: '2026-12-02', ts: 3 }]
  ]);
  assert.deepEqual(parseOne('internet', ctx({ items })), { type: 'out', cat: 'Hóa đơn & nhà ở', note: 'Internet', amount: 150000, date: null });
});

test('parseQuick: several entries, alias definition, empty', () => {
  const p = parseQuick('cf 35, +luong 15tr; pho 45\nxang 50k', ctx());
  assert.equal(p.list.length, 4);
  assert.deepEqual(p.list.map(r => r.amount), [35000, 15000000, 45000, 50000]);
  assert.equal(parseQuick('cf 1,5tr', ctx()).list.length, 1); // "," without space is a decimal
  const d = parseQuick('tra = cf 25', ctx());
  assert.equal(d.def, 'tra');
  assert.deepEqual(d.r, { type: 'out', cat: 'Ăn uống', note: 'Cà phê', amount: 25000, date: null });
  assert.equal(parseQuick('', ctx()), null);
});

test('itype / totalsByCat / summarize / catOrder', () => {
  const list = [
    { type: 'out', cat: 'Ăn uống', amount: 35000 },
    { type: 'out', cat: 'Ăn uống', amount: 15000 },
    { cat: 'Thú cưng', amount: 100000 }, // missing type counts as expense
    { type: 'in', cat: 'Lương', amount: 15000000 }
  ];
  assert.equal(itype(list[2]), 'out');
  assert.equal(itype(null), 'out');
  assert.deepEqual(totalsByCat(list.slice(0, 2)), { map: { 'Ăn uống': 50000 }, total: 50000 });
  const s = summarize(list);
  assert.deepEqual(s.out, { map: { 'Ăn uống': 50000, 'Thú cưng': 100000 }, total: 150000 });
  assert.deepEqual(s.in, { map: { 'Lương': 15000000 }, total: 15000000 });
  assert.deepEqual(catOrder(['A', 'B'], [{ cat: 'Z' }, { cat: 'B' }, { cat: 'C' }]), ['A', 'B', 'C', 'Z']);
});

test('cleanItem validates and normalizes', () => {
  assert.deepEqual(
    cleanItem({ amount: '35000.4', cat: ' Ăn uống ', type: 'x', note: 'n', date: '2026-12-08', ts: 5 }),
    { amount: 35000, cat: 'Ăn uống', type: 'out', note: 'n', date: '2026-12-08', ts: 5 }
  );
  assert.equal(cleanItem(null), null);
  assert.equal(cleanItem({ amount: 0, cat: 'A', date: '2026-12-08' }), null);
  assert.equal(cleanItem({ amount: 2e12, cat: 'A', date: '2026-12-08' }), null);
  assert.equal(cleanItem({ amount: 1, cat: 'A', date: '8/12/2026' }), null);
  assert.equal(cleanItem({ amount: 1, cat: '  ', date: '2026-12-08' }), null);
  assert.equal(cleanItem({ amount: 1, cat: 'A', type: 'in', date: '2026-12-08' }).type, 'in');
});

test('cleanCats / cleanFileName', () => {
  assert.deepEqual(cleanCats([' A ', 'A', '', null, 'B']), ['A', 'B']);
  assert.deepEqual(cleanCats('x'), []);
  assert.equal(cleanFileName('Thu chi 12/2026.xlsx'), 'Thu chi 12 2026.xlsx');
  assert.equal(cleanFileName('  ...  '), 'My Wallet.xlsx');
});

test('ymd accepts ISO strings and Excel serials', () => {
  assert.equal(ymd('2026-12-08T10:00'), '2026-12-08');
  assert.equal(ymd(45000), '2023-03-15');
  assert.equal(ymd('8/12/2026'), '');
});

test('itemKey / cleanTpl / tplKey', () => {
  assert.equal(itemKey({ date: '2026-12-08', type: 'in', cat: 'Lương', amount: 5, note: '' }), '2026-12-08|in|Lương|5|');
  assert.deepEqual(cleanTpl({ type: 'in', cat: 'Lương', note: 'x', amount: '15000000' }), { type: 'in', cat: 'Lương', note: 'x', amount: 15000000 });
  assert.equal(cleanTpl({ cat: 'A', amount: -1 }), null);
  assert.equal(tplKey({ type: 'out', cat: 'A', note: 'n', amount: 1 }), 'out|A|n|1');
});
