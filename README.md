<a href="https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/header-dark.svg"><img src="images/header-light.svg" width="100%" alt="Glass cut planner: every cut runs edge to edge, the least glass is wasted"></picture></a>

Plan an order of glass panes, watch the sheet come apart one cut at a time, and find out which stock sheets are worth keeping.

**[Open the live page](https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/)** &nbsp; [![Tests](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/glass-cut-planner/actions/workflows/tests.yml/badge.svg)](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/glass-cut-planner/actions/workflows/tests.yml)

<a href="https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/demo-dark.gif"><img src="images/demo.gif" width="100%" alt="The planner cutting two sheets step by step"></picture></a>

## Why it is harder than packing boxes

Glass is scored and snapped. A cut cannot stop halfway, so it has to run edge to edge across the piece on the table. Most tight layouts that a packing library gives you simply cannot be cut.

## How it works

```mermaid
flowchart LR
    A[Order] --> B[Try every stock size, 4 pane orders, 3 ways to split]
    B --> C[Keep the fullest sheet]
    C --> D{Panes left?}
    D -- yes --> B
    D -- no --> E[Cut list, sheet by sheet]
```

1. Each pane goes where it leaves the thinnest strip.
2. Two straight cuts free it, and the leftovers are still rectangles.
3. The fullest layout wins. Then the next sheet starts.

```js
import { planCuts, compareStock, piecesAfter } from "./src/planner.js";

const plan = planCuts({
  panes: [{ id: "Shower door", w: 760, h: 2000, qty: 6 }],
  stock: [{ id: "3660 x 2440", w: 3660, h: 2440 }],
  trim: 20,
});

plan.totals.yield;               // share of the bought glass that is used
piecesAfter(plan.sheets[0], 3);  // what is on the table after three cuts
```

## Run it

You need Node 20 or later. There is nothing to install.

```bash
npm test        # 8 tests, including 400 random jobs
npm run demo    # compare stock sizes in the terminal
```

## What the tests prove

- Every pane is placed once, and nothing overlaps.
- No cut runs through a pane.
- Every plan can be replayed: each cut splits exactly one piece, edge to edge.
- Printed glass that must not be turned is refused, never turned quietly.

## Where it came from

The real study compared stock sizes for a glass factory. Two sizes did the work of twelve, with an estimated 3.1% less glass bought. That figure is an estimate, not a measured saving.

## Limits

This is a fast, greedy method, so it can re-plan while you type. It does not promise the best possible answer.

## More from this series

I am the only engineer on a glass and solar manufacturer's AI and automation work. Their code is private, so I rebuilt the ideas that mattered most as small public projects, with AI coding agents and made-up data.

| Project | What it shows | Live |
| --- | --- | --- |
| [Gate ledger](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/gate-ledger) | Attendance on a broken network | [Open](https://mohammed-ghanim-siddiqui.github.io/gate-ledger/) |
| [WhatsApp sender guard](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/whatsapp-sender-guard) | Never message anyone twice | [Open](https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/) |
| [Order intake AI](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/order-intake-ai) | Every value traced to its source | [Open](https://mohammed-ghanim-siddiqui.github.io/order-intake-ai/) |
| [Solar gap finder](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/solar-gap-finder) | A missing reading is not zero | [Open](https://mohammed-ghanim-siddiqui.github.io/solar-gap-finder/) |
| [Resume evidence match](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/resume-evidence-match) | Every score shows its proof | [Open](https://mohammed-ghanim-siddiqui.github.io/resume-evidence-match/) |
| [Lead audit desk](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/lead-audit-desk) | 60,000 leads, checked in seconds | [Open](https://mohammed-ghanim-siddiqui.github.io/lead-audit-desk/) |
| [Safe publish](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/safe-publish) | No half-finished releases | [Open](https://mohammed-ghanim-siddiqui.github.io/safe-publish/) |

[Mohammed Ghanim Siddiqui](https://github.com/MOHAMMED-GHANIM-SIDDIQUI), forward deployed AI engineer. [MIT licence](LICENSE).
