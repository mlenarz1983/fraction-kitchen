# Fraction Kitchen

A 1–4 player turn-based fractions game styled like a classic kitchen order ticket, with Pizza and Bento Box orders, 9 difficulty levels (`L01`–`L09`), and animated visual Show Work.

**Play live:** https://mlenarz1983.github.io/fraction-kitchen/

---

## Supported Devices & How to Install

Fraction Kitchen works in any modern browser on **macOS, Windows, iOS/iPadOS, and Android**, and installs as a standalone full-screen app (PWA) with automatic updates:

- **Android (Chrome):** Open the live link, tap **Install App** in the top-right (or **⋮ → Add to Home screen → Install**) to install a standalone Chrome WebAPK.
- **iPhone & iPad (Safari):** Open the live link, tap the **Share** button, then tap **Add to Home Screen**.
- **Mac (Safari):** Open the live link, then choose **File → Add to Dock** in the menu bar.
- **Mac & Windows (Chrome / Edge):** Click **Install App** in the top-right (or the install icon in the address bar).

---

## Features

- **Per-Player Dish & Signature Ingredient:** Each chef picks **Pizza** or **Bento Box** and a signature topping or filling, with bonus unlockable ingredients earned via Kitchen Stars.
- **9 Numbered Levels (`L01`–`L09`):** Every player chooses their own level in the same game:
  - **L01 · Dough Beginner** — Equivalent cuts (`1/2` on a 6-slice pan), finish 1 whole, bigger-share comparisons (`1/3` vs `1/4`), and simple visual addition
  - **L02 · Slice Siblings** — Add & subtract matching slices (≤ 1)
  - **L03 · Double Decker** — Matching slices crossing 1 whole
  - **L04 · Easy Splits** — One denominator divides the other
  - **L05 · Cross-Cut Chef** — Unlike denominators, small common cuts (≤ 12)
  - **L06 · Master Reducer** — Larger denominators up to 16; simplest form required
  - **L07 · Mixed-Up Orders** — Mixed numbers with carrying & borrowing
  - **L08 · Head Chef** — 3-fraction combos & recipe scaling (`×`)
  - **L09 · Kitchen Nightmare** — Ugly co-prime denominators, 3-term mixed borrowing, and mixed-number division
- **Co-op & Cook-Off Modes:** Work together toward a shared Order Pass and streak, or switch to level-fair Cook-Off scoring.
- **Animated Show Work & Cut-to-Match:** Independent toggles for **Show Work** (`On`/`Off`) and **Show Solution** (`After 2` / `On Demand` / `Off`), both in Setup and live during play.
- **Touch & Keyboard Ready:** Interactive slice/slot tapping, multiple choice, and a built-in fraction keypad (plus desktop keyboard entry: `0–9`, `/` or `Tab`, `Backspace`, `Enter`). Silent by design (zero audio).

---

## Privacy & Offline Behavior

- **100% client-side:** No backend, no accounts, no analytics, and no tracking.
- **Local storage only:** Player rosters, preferences, and Kitchen Stars are stored exclusively in browser `localStorage` under the namespaced key `fraction_kitchen_v1`.
- **Offline & automatic updates:** A lightweight network-first Service Worker (`sw.js`, isolated strictly to `fraction-kitchen-*` caches) keeps the app fresh whenever you are online and allows the installed app to launch offline.

---

## Known Limitations & Network Requirements

- **Required host:** `mlenarz1983.github.io` (static app files over HTTPS).
- **Optional hosts:** `fonts.googleapis.com` and `fonts.gstatic.com` (typography). If blocked by a strict firewall or offline, the app falls back cleanly to system serif, sans, and monospace fonts.
- **No PeerJS / WebRTC / Web Bluetooth:** Everything runs locally on a single screen—no peer signaling servers or special hardware permissions required.
- **GitHub Pages & custom domains:** All asset, manifest, and Service Worker paths are relative (`./`) for portability. If hosting on a custom domain, update the absolute `og:url`, `og:image`, and `twitter:image` URLs in `index.html` to match your domain.

---

## Running Locally & Testing

Fraction Kitchen is 100% static HTML, CSS, and ES Modules (no build step required):

```bash
# Run the exact fraction math, L01–L09 generator (900+ problems), and state test suite
node --test tests/*.test.js

# Serve locally
python3 -m http.server 8080
```

## License

[MIT](LICENSE)
