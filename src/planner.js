// Glass cut planner.
//
// Glass is scored and snapped, so every cut has to run edge to edge across the
// piece being cut. That is called a guillotine cut, and it rules out most of the
// tighter layouts a general packing library would give you.
//
// The planner fills one stock sheet at a time. For each new sheet it tries every
// stock size with several orderings of the remaining panes, and keeps the layout
// that uses the largest share of the sheet.

const ORDERINGS = {
  area: (a, b) => b.w * b.h - a.w * a.h,
  longSide: (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h),
  height: (a, b) => b.h - a.h || b.w - a.w,
  width: (a, b) => b.w - a.w || b.h - a.h,
};
const SPLITS = ["keepWide", "keepTall", "largestLeftover"];

/**
 * @param {object} job
 * @param {{id:string,w:number,h:number,qty?:number,rotate?:boolean}[]} job.panes  sizes in mm
 * @param {{id:string,w:number,h:number}[]} job.stock  stock sheet sizes in mm
 * @param {number} [job.trim]  edge strip removed from every side of the stock sheet
 */
export function planCuts({ panes, stock, trim = 0 }) {
  if (!stock?.length) throw new Error("At least one stock size is needed.");
  let remaining = expand(panes);
  if (!remaining.length) return summarise([]);

  for (const pane of remaining) {
    if (!stock.some((s) => fitsSheet(pane, s, trim))) {
      throw new Error(`Pane ${pane.id} (${pane.w} x ${pane.h}) does not fit any stock size.`);
    }
  }

  const sheets = [];
  while (remaining.length) {
    const best = bestSheet(remaining, stock, trim);
    sheets.push(best);
    const placed = new Set(best.placements.map((p) => p.key));
    remaining = remaining.filter((p) => !placed.has(p.key));
  }
  return summarise(sheets);
}

/** Runs the same job against several sets of stock sizes, best yield first. */
export function compareStock({ panes, options, trim = 0 }) {
  return options
    .map((option) => {
      try {
        const plan = planCuts({ panes, stock: option.stock, trim });
        return { name: option.name, sizes: option.stock.length, plan };
      } catch (error) {
        return { name: option.name, sizes: option.stock.length, error: error.message };
      }
    })
    .sort((a, b) => (b.plan?.totals.yield ?? -1) - (a.plan?.totals.yield ?? -1));
}

function expand(panes) {
  const out = [];
  for (const pane of panes) {
    const { id, w, h, qty = 1, rotate = true } = pane;
    if (!(w > 0 && h > 0) || !Number.isInteger(qty) || qty < 0) {
      throw new Error(`Pane ${id} needs a positive size and a whole quantity.`);
    }
    for (let n = 1; n <= qty; n++) out.push({ key: `${id}#${n}`, id, w, h, rotate });
  }
  return out;
}

function fitsSheet(pane, sheet, trim) {
  const W = sheet.w - 2 * trim;
  const H = sheet.h - 2 * trim;
  return (pane.w <= W && pane.h <= H) || (pane.rotate && pane.h <= W && pane.w <= H);
}

function bestSheet(panes, stock, trim) {
  let best = null;
  for (const size of stock) {
    for (const [order, compare] of Object.entries(ORDERINGS)) {
      const sorted = [...panes].sort(compare);
      for (const split of SPLITS) {
        const layout = fillSheet(sorted, size, trim, split);
        if (!layout.placements.length) continue;
        if (!best || layout.yield > best.yield + 1e-9) best = { ...layout, order, split };
      }
    }
  }
  return best;
}

function fillSheet(panes, size, trim, split) {
  let free = [{ x: trim, y: trim, w: size.w - 2 * trim, h: size.h - 2 * trim }];
  const placements = [];
  const cuts = [];

  for (const pane of panes) {
    const spot = bestSpot(pane, free);
    if (!spot) continue;
    const { rect, w, h, rotated } = spot;
    placements.push({ key: pane.key, id: pane.id, x: rect.x, y: rect.y, w, h, rotated });
    const parts = cutRect(rect, w, h, split);
    cuts.push(...parts.cuts);
    free = free.filter((r) => r !== rect).concat(parts.leftovers);
  }

  const used = placements.reduce((sum, p) => sum + p.w * p.h, 0);
  return { stock: size, placements, cuts, offcuts: free, used, yield: used / (size.w * size.h) };
}

/** Picks the free piece where this pane leaves the thinnest strip. */
function bestSpot(pane, free) {
  let best = null;
  const turns = pane.rotate && pane.w !== pane.h ? [false, true] : [false];
  for (const rect of free) {
    for (const rotated of turns) {
      const w = rotated ? pane.h : pane.w;
      const h = rotated ? pane.w : pane.h;
      if (w > rect.w || h > rect.h) continue;
      const strip = Math.min(rect.w - w, rect.h - h);
      if (!best || strip < best.strip) best = { rect, w, h, rotated, strip };
    }
  }
  return best;
}

/**
 * Cuts a w x h pane out of the top-left corner of a free piece with one or two
 * edge-to-edge cuts, and returns what is left over.
 */
function cutRect(rect, w, h, split) {
  const right = rect.w - w;
  const below = rect.h - h;
  const acrossFirst =
    split === "keepWide" ||
    (split === "largestLeftover" && rect.w * below >= right * rect.h);

  const cuts = [];
  const leftovers = [];
  if (acrossFirst) {
    if (below > 0) {
      cuts.push({ x1: rect.x, y1: rect.y + h, x2: rect.x + rect.w, y2: rect.y + h });
      leftovers.push({ x: rect.x, y: rect.y + h, w: rect.w, h: below });
    }
    if (right > 0) {
      cuts.push({ x1: rect.x + w, y1: rect.y, x2: rect.x + w, y2: rect.y + h });
      leftovers.push({ x: rect.x + w, y: rect.y, w: right, h });
    }
  } else {
    if (right > 0) {
      cuts.push({ x1: rect.x + w, y1: rect.y, x2: rect.x + w, y2: rect.y + rect.h });
      leftovers.push({ x: rect.x + w, y: rect.y, w: right, h: rect.h });
    }
    if (below > 0) {
      cuts.push({ x1: rect.x, y1: rect.y + h, x2: rect.x + w, y2: rect.y + h });
      leftovers.push({ x: rect.x, y: rect.y + h, w, h: below });
    }
  }
  return { cuts, leftovers };
}

function summarise(sheets) {
  const glass = sheets.reduce((sum, s) => sum + s.used, 0);
  const bought = sheets.reduce((sum, s) => sum + s.stock.w * s.stock.h, 0);
  return {
    sheets,
    totals: {
      sheets: sheets.length,
      panes: sheets.reduce((sum, s) => sum + s.placements.length, 0),
      cuts: sheets.reduce((sum, s) => sum + s.cuts.length, 0),
      glassArea: glass,
      stockArea: bought,
      yield: bought ? glass / bought : 0,
    },
  };
}

/**
 * The pieces on the table after the first `count` cuts. Each cut splits exactly
 * one piece, so this also shows that the plan can really be cut in this order.
 */
export function piecesAfter(sheet, count, trim = 0) {
  let pieces = [{ x: trim, y: trim, w: sheet.stock.w - 2 * trim, h: sheet.stock.h - 2 * trim }];
  for (const c of sheet.cuts.slice(0, count)) {
    const upright = c.x1 === c.x2;
    const hit = pieces.find((p) =>
      upright
        ? c.x1 > p.x && c.x1 < p.x + p.w && c.y1 === p.y && c.y2 === p.y + p.h
        : c.y1 > p.y && c.y1 < p.y + p.h && c.x1 === p.x && c.x2 === p.x + p.w,
    );
    if (!hit) throw new Error("A cut does not run edge to edge across one piece.");
    pieces = pieces.filter((p) => p !== hit).concat(
      upright
        ? [{ ...hit, w: c.x1 - hit.x }, { ...hit, x: c.x1, w: hit.x + hit.w - c.x1 }]
        : [{ ...hit, h: c.y1 - hit.y }, { ...hit, y: c.y1, h: hit.y + hit.h - c.y1 }],
    );
  }
  return pieces;
}
