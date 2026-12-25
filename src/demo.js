// npm run demo
import { compareStock } from "./planner.js";

const panes = [
  { id: "Shower door", w: 760, h: 2000, qty: 6 },
  { id: "Fixed panel", w: 900, h: 2100, qty: 5 },
  { id: "Railing", w: 1200, h: 1050, qty: 8 },
  { id: "Shelf", w: 600, h: 300, qty: 12 },
];
const jumbo = { id: "3660 x 2440", w: 3660, h: 2440 };
const middle = { id: "3300 x 2140", w: 3300, h: 2140 };
const half = { id: "2440 x 1830", w: 2440, h: 1830 };

for (const { name, plan, error } of compareStock({
  panes,
  trim: 20,
  options: [
    { name: "Large sheets only", stock: [jumbo] },
    { name: "Small sheets only", stock: [half] },
    { name: "Large and middle", stock: [jumbo, middle] },
    { name: "All three sizes", stock: [jumbo, middle, half] },
  ],
})) {
  if (error) console.log(`${name}: ${error}`);
  else console.log(`${name.padEnd(18)} ${(plan.totals.yield * 100).toFixed(1)}% used, ${plan.totals.sheets} sheets, ${plan.totals.cuts} cuts`);
}
