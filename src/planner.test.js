import test from "node:test";
import assert from "node:assert/strict";
import { planCuts, compareStock, piecesAfter } from "./planner.js";

const JUMBO = { id: "3660 x 2440", w: 3660, h: 2440 };
const HALF = { id: "2440 x 1830", w: 2440, h: 1830 };

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function checkSheet(sheet, trim = 0) {
  for (const [i, p] of sheet.placements.entries()) {
    assert.ok(p.x >= trim && p.y >= trim, "pane starts inside the trim");
    assert.ok(p.x + p.w <= sheet.stock.w - trim && p.y + p.h <= sheet.stock.h - trim, "pane ends inside the sheet");
    for (const q of sheet.placements.slice(i + 1)) assert.ok(!overlap(p, q), `${p.key} overlaps ${q.key}`);
    for (const c of sheet.cuts) {
      const through = c.x1 === c.x2
        ? c.x1 > p.x && c.x1 < p.x + p.w && c.y1 < p.y + p.h && c.y2 > p.y
        : c.y1 > p.y && c.y1 < p.y + p.h && c.x1 < p.x + p.w && c.x2 > p.x;
      assert.ok(!through, `a cut runs through ${p.key}`);
    }
  }
}

test("one pane the size of the sheet needs no cuts and wastes nothing", () => {
  const { totals, sheets } = planCuts({ panes: [{ id: "A", w: 3660, h: 2440 }], stock: [JUMBO] });
  assert.equal(totals.sheets, 1);
  assert.equal(sheets[0].cuts.length, 0);
  assert.equal(totals.yield, 1);
});

test("a pane that only fits when turned is turned", () => {
  const { sheets } = planCuts({ panes: [{ id: "A", w: 2000, h: 3600 }], stock: [JUMBO] });
  assert.equal(sheets[0].placements[0].rotated, true);
});

test("printed glass that must not be turned is refused instead of turned quietly", () => {
  assert.throws(
    () => planCuts({ panes: [{ id: "A", w: 2000, h: 3600, rotate: false }], stock: [JUMBO] }),
    /does not fit any stock size/,
  );
});

test("the trim strip is never used", () => {
  const plan = planCuts({ panes: [{ id: "A", w: 900, h: 700, qty: 14 }], stock: [JUMBO], trim: 25 });
  plan.sheets.forEach((s) => checkSheet(s, 25));
});

test("300 random jobs: every pane is placed once, nothing overlaps, no cut crosses a pane", () => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let job = 0; job < 300; job++) {
    const panes = Array.from({ length: 1 + Math.floor(random() * 7) }, (_, i) => ({
      id: `P${i}`,
      w: 200 + Math.round(random() * 1600),
      h: 200 + Math.round(random() * 1600),
      qty: 1 + Math.floor(random() * 5),
    }));
    const plan = planCuts({ panes, stock: [JUMBO, HALF] });
    plan.sheets.forEach((s) => checkSheet(s));
    const wanted = panes.reduce((n, p) => n + p.qty, 0);
    const keys = plan.sheets.flatMap((s) => s.placements.map((p) => p.key));
    assert.equal(keys.length, wanted);
    assert.equal(new Set(keys).size, wanted);
    const area = panes.reduce((n, p) => n + p.w * p.h * p.qty, 0);
    assert.equal(plan.totals.glassArea, area);
  }
});

test("every plan can be cut in order: each cut splits one piece edge to edge", () => {
  let seed = 3;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let job = 0; job < 100; job++) {
    const panes = Array.from({ length: 5 }, (_, i) => ({ id: `P${i}`, w: 200 + Math.round(random() * 1500), h: 200 + Math.round(random() * 1500), qty: 3 }));
    for (const sheet of planCuts({ panes, stock: [JUMBO, HALF], trim: 20 }).sheets) {
      const pieces = piecesAfter(sheet, sheet.cuts.length, 20);
      assert.equal(pieces.length, sheet.cuts.length + 1);
      for (const p of sheet.placements) {
        assert.ok(pieces.some((q) => q.x === p.x && q.y === p.y && q.w === p.w && q.h === p.h), `${p.key} comes off the table`);
      }
    }
  }
});

test("comparing stock lists puts the best yield first and reports the ones that cannot work", () => {
  const panes = [{ id: "Door", w: 1200, h: 2400, qty: 6 }];
  const ranked = compareStock({
    panes,
    options: [
      { name: "small only", stock: [{ id: "S", w: 1000, h: 1000 }] },
      { name: "jumbo", stock: [JUMBO] },
      { name: "half", stock: [HALF] },
    ],
  });
  assert.equal(ranked[0].name, "jumbo");
  assert.match(ranked.at(-1).error, /does not fit/);
});

test("bad quantities are refused", () => {
  assert.throws(() => planCuts({ panes: [{ id: "A", w: 10, h: 10, qty: 1.5 }], stock: [JUMBO] }), /whole quantity/);
});
