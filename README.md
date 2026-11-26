# Fraction Kitchen 🍕🍱

A 1–4 player family fractions game designed for tablets and desktops — approachable for a 2nd grader, educational for the whole family, and capable of humbling parents on **L9 · Kitchen Nightmare**.

**Play live on GitHub Pages:** https://mlenarz1983.github.io/fraction-kitchen/

---

## Features

- **Per-Player Dish & Signature Ingredient:** Every chef picks **Pizza** or **Bento Box** and a signature topping/filling (Pepperoni, Mushroom, Pineapple, Onigiri, Salmon, Tamago, Edamame, and more — plus silly unlockables earned in the **Family Star Jar**!).
- **9 Numbered Difficulty Levels (`L1`–`L9`):** Each player chooses their own level in the same game:
  - **L1 · Dough Beginner** — Identify fractions & finish 1 whole (2nd grade friendly)
  - **L2 · Slice Siblings** — Add & subtract matching denominators (≤ 1)
  - **L3 · Double Decker** — Matching denominators crossing 1 whole
  - **L4 · Easy Splits** — Friendly denominators where one divides the other
  - **L5 · Cross-Cut Chef** — Unlike denominators, small common cuts (≤ 12)
  - **L6 · Master Reducer** — Larger denominators up to 16; simplest form required
  - **L7 · Mixed-Up Orders** — Mixed numbers with carrying & borrowing
  - **L8 · Head Chef** — 3-fraction combos & recipe scaling (`×`)
  - **L9 · Kitchen Nightmare** — Ugly co-prime denominators, 3-term mixed borrowing, and mixed-number division!
- **Cascading Smart Defaults + `localStorage` Persistence:** Remembers your family roster, levels, dishes, toppings, and Family Stars automatically on your tablet. Picking a level cascades smart defaults for Answer Input (`Tap Slices` / `Multiple Choice` / `Fraction Keypad`), Visual Scaffolding, and Simplification rules — all overridable per chef.
- **Co-op & Cook-Off Modes:** Default **Co-op Family Kitchen** (shared order board & streak) plus a **Friendly Cook-Off** toggle with level-fair scoring.
- **Turn-Based & Tablet Split-Screen:** Play pass-and-play (1–4 chefs) or simultaneous 2-player **Split-Screen** side-by-side on a tablet.
- **Animated Show Work & Cut-to-Match Hints:** Independent toggles for **Show Work** (`On`/`Off`) and **Show Solution** (`After 2 Tries` / `On Demand` / `Off`), featuring animated re-slicing overlays that visually show how `1/2` cuts into `2/4`.
- **Correctness First, Speed Second:** No harsh timeouts — solving correctly always serves the order, while quick answers earn a **Piping Hot!** speed bonus.
- **Silent by Design:** Zero sound effects.

## Running Locally & Testing

Fraction Kitchen is 100% static HTML, CSS, and ES Modules (no build step required):

```bash
# Run the exact fraction math & L1–L9 generator test suite (900+ generated problems)
node --test tests/math-and-generator.test.js

# Serve locally
python3 -m http.server 8080
```

## Architecture (Future WebRTC Multi-Device Ready)

State transitions in [`src/state.js`](src/state.js) (`createRound`, `submitStationAnswer`, `advanceStation`, `finishRound`) are cleanly separated from DOM rendering in [`src/app.js`](src/app.js), making it straightforward to add a zero-backend PeerJS/WebRTC room-code host mode on GitHub Pages in the future.
