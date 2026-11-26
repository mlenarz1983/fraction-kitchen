# Fraction Kitchen

A spartan 1–4 player family fractions game styled like a classic kitchen order ticket — approachable for 2nd graders, genuinely educational for everyone watching, and capable of humbling parents on **L09 · Kitchen Nightmare**.

**Play live on GitHub Pages:** https://mlenarz1983.github.io/fraction-kitchen/

---

## Features

- **Per-Player Dish & Signature Ingredient:** Each chef chooses **Pizza** or **Bento Box** and a signature topping/filling (custom print-ink SVGs, plus bonus unlockables earned in the **Family Star** ledger).
- **9 Numbered Levels (`L01`–`L09`):** Each chef plays at their own level on their turn:
  - **L01 · Dough Beginner** — Equivalent cuts (`1/2` on a 6-slice pan), finish 1 whole, bigger-share comparisons (`1/3` vs `1/4`), and simple addition (2nd grade friendly, zero trivial counting)
  - **L02 · Slice Siblings** — Add & subtract matching slices (≤ 1)
  - **L03 · Double Decker** — Matching slices crossing 1 whole
  - **L04 · Easy Splits** — One denominator divides the other
  - **L05 · Cross-Cut Chef** — Unlike denominators, small common cuts (≤ 12)
  - **L06 · Master Reducer** — Larger denominators up to 16; simplest form required
  - **L07 · Mixed-Up Orders** — Mixed numbers with carrying & borrowing
  - **L08 · Head Chef** — 3-fraction combos & recipe scaling (`×`)
  - **L09 · Kitchen Nightmare** — Ugly co-prime denominators, 3-term mixed borrowing, and mixed-number division
- **Cascading Smart Defaults + `localStorage` Persistence:** Remembers your family roster, levels, dishes, ingredients, and Family Stars automatically on your device.
- **Co-op & Cook-Off Modes:** Default **Co-op** (shared Order Pass & streak) plus a **Cook-Off** toggle with level-fair scoring.
- **Animated Show Work & Cut-to-Match Hints:** Independent toggles for **Show Work** (`On`/`Off`) and **Show Solution** (`After 2` / `On Demand` / `Off`), both configurable in Setup and live in the top bar.
- **Correctness First, Speed Second:** No hard countdown timeouts — solving correctly always serves the order, while fast answers earn a **HOT +50** bonus. Silent by design (zero sounds).

## Running Locally & Testing

```bash
# Run the exact fraction math, L01–L09 generator (900+ problems), and state test suite
node --test tests/*.test.js

# Serve locally
python3 -m http.server 8080
```
