<a href="https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/header-dark.svg"><img src="images/header-light.svg" width="100%" alt="Glass Cut Planner. Plans how to cut glass orders with less waste."></picture></a>

Plans how to cut an order of glass panes from stock sheets, shows each cut in sequence, and compares the waste for different combinations of stock sizes.

**[Live demo](https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/)** &nbsp; [![Tests](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/glass-cut-planner/actions/workflows/tests.yml/badge.svg)](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/glass-cut-planner/actions/workflows/tests.yml)

<a href="https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/demo-dark.gif"><img src="images/demo.gif" width="100%" alt="The planner cutting two sheets step by step"></picture></a>

## Background

Glass is scored and then snapped, so every cut has to run in a straight line from one edge of the piece to the other. Many of the layouts produced by general packing libraries do not follow this rule and cannot be cut in practice.

## How it works

```mermaid
flowchart LR
    A[Order] --> B[Try every stock size, 4 pane orders, 3 ways to split]
    B --> C[Keep the fullest sheet]
    C --> D{Panes left?}
    D -- yes --> B
    D -- no --> E[Cut list, sheet by sheet]
```

1. Each pane is placed where it leaves the narrowest offcut.
2. Two straight cuts separate it, and the remaining pieces are still rectangles.
3. The layout with the highest usage is kept, and the planner moves to the next sheet.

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

## Running it

Requires Node 20 or later. There are no packages to install.

```bash
npm test        # 8 tests, including 400 random jobs
npm run demo    # compare stock sizes in the terminal
```

## What the tests cover

- Every pane is placed once and no panes overlap.
- No cut passes through a pane.
- Each plan can be replayed, with every cut splitting one piece from edge to edge.
- Printed glass that cannot be rotated is rejected if it does not fit in its original direction.

## Related work

This is based on a stock size study I did for Birkan. It suggested that two sheet sizes could replace twelve, with an estimated 3.1% less glass purchased. That figure is an estimate and not a measured saving.

## Limitations

The planner uses a greedy method. It is fast enough to update while you type, but it does not guarantee the best possible layout.

## Other projects

I am the only engineer on the Birkan Engineering project, for a glass and solar manufacturer. The company's code is private, so I have rebuilt some of the main ideas as small public projects with sample data. They were developed with AI coding agents.

| Project | Description | Demo |
| --- | --- | --- |
| [Gate Ledger](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/gate-ledger) | Offline attendance tracking | [Open](https://mohammed-ghanim-siddiqui.github.io/gate-ledger/) |
| [WhatsApp Sender Guard](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/whatsapp-sender-guard) | Prevents duplicate messages | [Open](https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/) |
| [Order Intake AI](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/order-intake-ai) | Order extraction with source checking | [Open](https://mohammed-ghanim-siddiqui.github.io/order-intake-ai/) |
| [Solar Gap Finder](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/solar-gap-finder) | Separates plant faults from missing readings | [Open](https://mohammed-ghanim-siddiqui.github.io/solar-gap-finder/) |
| [Resume Evidence Match](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/resume-evidence-match) | Resume matching with evidence | [Open](https://mohammed-ghanim-siddiqui.github.io/resume-evidence-match/) |
| [Lead Audit Desk](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/lead-audit-desk) | Follow-up audit for sales leads | [Open](https://mohammed-ghanim-siddiqui.github.io/lead-audit-desk/) |
| [Safe Publish](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/safe-publish) | Website publishing with rollback | [Open](https://mohammed-ghanim-siddiqui.github.io/safe-publish/) |

[Mohammed Ghanim Siddiqui](https://github.com/MOHAMMED-GHANIM-SIDDIQUI) | [Portfolio](https://mohammed-ghanim-siddiqui.github.io/) | [MIT licence](LICENSE)
