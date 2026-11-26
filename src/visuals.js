/**
 * Handcrafted SVG renderer for Pizza & Bento Box fractions,
 * custom vector toppings/fillings, interactive slice builders,
 * and animated "Cut to Match" re-slicing overlays.
 */

import { getIngredient } from './catalog.js';
import { toMixed } from './math.js';

/**
 * Draw a detailed, appetizing vector topping or bento filling centered at (cx, cy).
 */
export function renderIngredientGlyph(dish, ingredientId, cx, cy, scale = 1) {
  const t = `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(3)})`;

  if (dish === 'pizza') {
    switch (ingredientId) {
      case 'pepperoni':
        return `<g transform="${t}">
          <circle r="10.5" fill="#C9382A" stroke="#962319" stroke-width="1.3"/>
          <circle cx="-3" cy="-2.5" r="1.7" fill="#E87A6B" opacity="0.8"/>
          <circle cx="3.2" cy="1.8" r="1.5" fill="#E87A6B" opacity="0.75"/>
          <circle cx="-1.5" cy="4" r="1.3" fill="#8C1E15" opacity="0.55"/>
          <circle cx="2.5" cy="-4" r="1.2" fill="#8C1E15" opacity="0.5"/>
        </g>`;
      case 'mushroom':
        return `<g transform="${t}">
          <rect x="-3.2" y="1" width="6.4" height="7" rx="2.2" fill="#EFE3CE" stroke="#9B8366" stroke-width="1.1"/>
          <path d="M-9.5,2 C-9.5,-7 9.5,-7 9.5,2 Z" fill="#C2A582" stroke="#856A4D" stroke-width="1.2"/>
          <path d="M-6,1.2 C-5.5,-3 5.5,-3 6,1.2" fill="none" stroke="#EDE0C9" stroke-width="1.3" opacity="0.7"/>
        </g>`;
      case 'pineapple':
        return `<g transform="${t}">
          <polygon points="-7,-6 7,-6 10,6 -10,6" fill="#F5C33B" stroke="#C98F14" stroke-width="1.2" stroke-linejoin="round"/>
          <line x1="-5" y1="-2" x2="5" y2="-2" stroke="#E0A11B" stroke-width="1.1"/>
          <line x1="-6" y1="2.5" x2="6" y2="2.5" stroke="#E0A11B" stroke-width="1.1"/>
          <line x1="0" y1="-5" x2="0" y2="5" stroke="#FFE999" stroke-width="1.1" opacity="0.7"/>
        </g>`;
      case 'olive':
        return `<g transform="${t}">
          <circle r="9" fill="#35312E" stroke="#1E1B19" stroke-width="1.3"/>
          <circle r="4.2" fill="#F8D878"/>
          <path d="M-5.5,-3.5 A6.5,6.5 0 0,1 2,-6" fill="none" stroke="#7A736D" stroke-width="1.5" stroke-linecap="round"/>
        </g>`;
      case 'cheese':
        return `<g transform="${t}">
          <circle cx="-3.5" cy="-1.5" r="6.5" fill="#FFE675" stroke="#DFAC2A" stroke-width="1.1"/>
          <circle cx="4" cy="1.5" r="5.5" fill="#FFF0A0" stroke="#DFAC2A" stroke-width="1.1"/>
          <circle cx="-1" cy="3.5" r="4.2" fill="#F5C445"/>
          <circle cx="-4.5" cy="-3.5" r="1.6" fill="#FFFFFF" opacity="0.8"/>
        </g>`;
      case 'jalapeno':
        return `<g transform="${t}">
          <circle r="9.5" fill="#2E8E4C" stroke="#1E6334" stroke-width="1.3"/>
          <circle r="5.4" fill="#A6E098"/>
          <circle cx="-1.8" cy="-1.5" r="1.1" fill="#F5E49D"/>
          <circle cx="2" cy="-0.8" r="1.1" fill="#F5E49D"/>
          <circle cx="0" cy="2.2" r="1.1" fill="#F5E49D"/>
        </g>`;
      case 'basil':
        return `<g transform="${t}">
          <path d="M0,-10 C8,-6 9,4 0,10 C-9,4 -8,-6 0,-10 Z" fill="#2F8F4B" stroke="#1E6031" stroke-width="1.2"/>
          <line x1="0" y1="-8" x2="0" y2="8.5" stroke="#8EE09E" stroke-width="1.2" stroke-linecap="round"/>
          <line x1="0" y1="-2" x2="4.5" y2="-4.5" stroke="#8EE09E" stroke-width="1" stroke-linecap="round"/>
          <line x1="0" y1="2" x2="-4.5" y2="-0.5" stroke="#8EE09E" stroke-width="1" stroke-linecap="round"/>
        </g>`;
      case 'sausage':
        return `<g transform="${t}">
          <path d="M-7,-3 C-9,-7 -1,-9 4,-6 C9,-4 9,4 5,7 C1,9 -7,7 -8,2 Z" fill="#8C4E32" stroke="#5E311D" stroke-width="1.2"/>
          <circle cx="-2" cy="-2" r="1.6" fill="#B87754"/>
          <circle cx="3" cy="2" r="1.4" fill="#B87754"/>
          <circle cx="-2.5" cy="3.5" r="1.1" fill="#5E311D"/>
        </g>`;
      case 'meatball':
        return `<g transform="${t}">
          <circle r="10" fill="#7D3B24" stroke="#522313" stroke-width="1.3"/>
          <circle cx="-3" cy="-3" r="3" fill="#9E5236" opacity="0.65"/>
          <circle cx="2.5" cy="2" r="1.3" fill="#467A3D"/>
          <circle cx="-3" cy="3" r="1.1" fill="#467A3D"/>
        </g>`;
      case 'star':
        return `<g transform="${t}">
          <polygon points="0,-11 3.1,-3.8 10.8,-3.3 4.8,1.7 6.7,9.3 0,5.2 -6.7,9.3 -4.8,1.7 -10.8,-3.3 -3.1,-3.8" fill="#FFD13B" stroke="#C98A0E" stroke-width="1.2" stroke-linejoin="round"/>
          <circle cx="-1.5" cy="-2" r="1.7" fill="#FFF7C2"/>
        </g>`;
      case 'broccoli':
        return `<g transform="${t}">
          <rect x="-2.8" y="1" width="5.6" height="8" rx="2" fill="#80BA56" stroke="#4D7A2E" stroke-width="1.1"/>
          <circle cx="-5" cy="-2" r="5" fill="#378A3B" stroke="#235E26" stroke-width="1.1"/>
          <circle cx="5" cy="-2" r="5" fill="#378A3B" stroke="#235E26" stroke-width="1.1"/>
          <circle cx="0" cy="-5.5" r="5.5" fill="#47A44B" stroke="#235E26" stroke-width="1.1"/>
        </g>`;
      case 'sprinkles':
        return `<g transform="${t}">
          <rect x="-8" y="-6" width="7" height="3" rx="1.5" transform="rotate(-25 -4.5 -4.5)" fill="#E84F8A"/>
          <rect x="1" y="-7" width="7" height="3" rx="1.5" transform="rotate(28 4.5 -5.5)" fill="#38B2E0"/>
          <rect x="-6" y="2" width="7" height="3" rx="1.5" transform="rotate(18 -2.5 3.5)" fill="#45B864"/>
          <rect x="1" y="2" width="7" height="3" rx="1.5" transform="rotate(-30 4.5 3.5)" fill="#F5B82E"/>
        </g>`;
      default:
        return `<circle cx="${cx}" cy="${cy}" r="${9 * scale}" fill="#C9382A"/>`;
    }
  }

  // Bento fillings!
  switch (ingredientId) {
    case 'onigiri':
      return `<g transform="${t}">
        <path d="M0,-10.5 C4,-10.5 11,1 10.5,6.5 C10,10 6,10.5 0,10.5 C-6,10.5 -10,10 -10.5,6.5 C-11,1 -4,-10.5 0,-10.5 Z" fill="#FFFFFF" stroke="#C8BEB0" stroke-width="1.3"/>
        <rect x="-5.5" y="2.5" width="11" height="8" rx="1.5" fill="#2A2A28"/>
        <circle cx="-2.5" cy="-2" r="0.9" fill="#D5CCB8"/>
        <circle cx="2.5" cy="-3.5" r="0.9" fill="#D5CCB8"/>
        <circle cx="0.5" cy="0" r="0.9" fill="#D5CCB8"/>
      </g>`;
    case 'salmon':
      return `<g transform="${t}">
        <rect x="-11" y="-7.5" width="22" height="15" rx="4.5" fill="#EE7A57" stroke="#BA4E2E" stroke-width="1.3"/>
        <path d="M-7,-7.5 C-4,-2 -4,2 -7,7.5" fill="none" stroke="#FFD6C4" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M0,-7.5 C3,-2 3,2 0,7.5" fill="none" stroke="#FFD6C4" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M7,-7.5 C10,-2 10,2 7,7.5" fill="none" stroke="#FFD6C4" stroke-width="1.7" stroke-linecap="round"/>
      </g>`;
    case 'tamago':
      return `<g transform="${t}">
        <rect x="-11" y="-7.5" width="22" height="15" rx="4" fill="#F8CA3E" stroke="#C79214" stroke-width="1.3"/>
        <path d="M-7,-2.5 Q0,-5 7,-2.5" fill="none" stroke="#DC9E18" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M-7,2.5 Q0,5 7,2.5" fill="none" stroke="#DC9E18" stroke-width="1.3" stroke-linecap="round"/>
        <rect x="-2.5" y="-7.5" width="5" height="15" fill="#2B2A28"/>
      </g>`;
    case 'edamame':
      return `<g transform="${t}">
        <path d="M-11,2 C-9,-7 9,-7 11,2 C8,8 -8,8 -11,2 Z" fill="#59A84C" stroke="#37702D" stroke-width="1.3"/>
        <circle cx="-5.5" cy="1" r="3" fill="#8CD973"/>
        <circle cx="0" cy="0.5" r="3.2" fill="#8CD973"/>
        <circle cx="5.5" cy="1" r="3" fill="#8CD973"/>
      </g>`;
    case 'tempura':
      return `<g transform="${t}">
        <path d="M-9,5 C-9,-5 1,-9 9,-4 C11,-2 8,3 4,3 C0,3 -2,7 -6,7 Z" fill="#E8A245" stroke="#B36D1C" stroke-width="1.3"/>
        <polygon points="7,-4 13,-8 12,-1" fill="#D94538" stroke="#9E2A20" stroke-width="1"/>
        <circle cx="-3" cy="-1" r="1.4" fill="#FBE0A8"/>
        <circle cx="2" cy="-3" r="1.4" fill="#FBE0A8"/>
      </g>`;
    case 'avocado':
      return `<g transform="${t}">
        <ellipse rx="10" ry="8" fill="#5D8F34" stroke="#3B611D" stroke-width="1.3"/>
        <ellipse rx="7.2" ry="5.5" fill="#C4DF6F"/>
        <circle r="3.2" fill="#8C5630"/>
      </g>`;
    case 'strawberry':
      return `<g transform="${t}">
        <path d="M0,10.5 C-7.5,7 -10,-2 -6.5,-6.5 C-3,-9 3,-9 6.5,-6.5 C10,-2 7.5,7 0,10.5 Z" fill="#E03E50" stroke="#A62131" stroke-width="1.2"/>
        <path d="M-5.5,-7 L0,-4.5 L5.5,-7 L2,-10 L0,-7.5 L-2,-10 Z" fill="#3F9B4B" stroke="#266B2F" stroke-width="0.9"/>
        <circle cx="-3" cy="-1" r="0.9" fill="#FFE8A3"/>
        <circle cx="3" cy="-1" r="0.9" fill="#FFE8A3"/>
        <circle cx="0" cy="3.5" r="0.9" fill="#FFE8A3"/>
      </g>`;
    case 'teriyaki':
      return `<g transform="${t}">
        <rect x="-10.5" y="-7" width="21" height="14" rx="4.5" fill="#8C4A27" stroke="#5C2D14" stroke-width="1.3"/>
        <path d="M-7,-3 L7,-3" stroke="#C97D4E" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <circle cx="-3.5" cy="1.5" r="1.1" fill="#FFF3D1"/>
        <circle cx="1" cy="2.5" r="1.1" fill="#FFF3D1"/>
        <circle cx="5" cy="0.5" r="1.1" fill="#FFF3D1"/>
      </g>`;
    case 'gyoza':
      return `<g transform="${t}">
        <path d="M-11,4 C-9,-7 9,-7 11,4 C6,8 -6,8 -11,4 Z" fill="#EAB464" stroke="#B27A2B" stroke-width="1.3"/>
        <path d="M-7,2 Q0,-3 7,2" fill="none" stroke="#C28132" stroke-width="1.3"/>
        <line x1="-5" y1="-3" x2="-3.5" y2="-0.5" stroke="#B27A2B" stroke-width="1.1"/>
        <line x1="0" y1="-4.5" x2="0" y2="-1.5" stroke="#B27A2B" stroke-width="1.1"/>
        <line x1="5" y1="-3" x2="3.5" y2="-0.5" stroke="#B27A2B" stroke-width="1.1"/>
      </g>`;
    case 'starcarrot':
      return `<g transform="${t}">
        <polygon points="0,-10.5 3,-3.5 10.2,-3 4.5,1.8 6.4,9 0,5 -6.4,9 -4.5,1.8 -10.2,-3 -3,-3.5" fill="#F27E2C" stroke="#B8520E" stroke-width="1.2" stroke-linejoin="round"/>
        <circle r="2.3" fill="#FFB878"/>
      </g>`;
    case 'panda':
      return `<g transform="${t}">
        <circle cx="-6.5" cy="-6.5" r="3.4" fill="#2A2827"/>
        <circle cx="6.5" cy="-6.5" r="3.4" fill="#2A2827"/>
        <circle r="8.5" fill="#FFFFFF" stroke="#C8C2BA" stroke-width="1.2"/>
        <ellipse cx="-3.2" cy="-1" rx="2.2" ry="2.6" fill="#2A2827"/>
        <ellipse cx="3.2" cy="-1" rx="2.2" ry="2.6" fill="#2A2827"/>
        <circle cx="-3" cy="-1.5" r="0.8" fill="#FFFFFF"/>
        <circle cx="3" cy="-1.5" r="0.8" fill="#FFFFFF"/>
        <ellipse cx="0" cy="2.2" rx="1.8" ry="1.2" fill="#2A2827"/>
      </g>`;
    case 'mochi':
      return `<g transform="${t}">
        <circle cx="-4" cy="1.5" r="6.5" fill="#F5A3BC" stroke="#C96B88" stroke-width="1.1"/>
        <circle cx="4.5" cy="-1" r="6.5" fill="#A6E0B4" stroke="#62A874" stroke-width="1.1"/>
        <circle cx="-5.5" cy="-0.5" r="1.5" fill="#FFFFFF" opacity="0.65"/>
        <circle cx="3" cy="-3" r="1.5" fill="#FFFFFF" opacity="0.65"/>
      </g>`;
    default:
      return `<circle cx="${cx}" cy="${cy}" r="${9 * scale}" fill="#E87354"/>`;
  }
}

/**
 * Small standalone badge SVG for player cards and ingredient pickers.
 */
export function renderIngredientBadgeSVG(dish, ingredientId, size = 34) {
  return `<svg class="ingredient-badge-svg" width="${size}" height="${size}" viewBox="-15 -15 30 30" aria-hidden="true">
    ${renderIngredientGlyph(dish, ingredientId, 0, 0, 1.05)}
  </svg>`;
}

/**
 * Polar point helper (0 degrees = 12 o'clock, clockwise).
 */
function polar(cx, cy, r, angleRad) {
  return {
    x: cx + r * Math.sin(angleRad),
    y: cy - r * Math.cos(angleRad),
  };
}

/**
 * Render a single Pizza pan SVG.
 * @param {object} opts
 *  - den: denominator (total slices)
 *  - filledCount: number of contiguous filled slices (ignored if filledSet provided)
 *  - filledSet: optional Set of slice indices (0..den-1) for interactive builder
 *  - ingredient: pizza topping id
 *  - resliceDen: optional common denominator to draw animated cut lines!
 *  - size: pixel width/height
 *  - interactive: boolean
 *  - panIndex: 0 or 1 (used to compute global slice index for interactive builder)
 */
export function renderSinglePizzaSVG({
  den,
  filledCount = 0,
  filledSet = null,
  ingredient = 'pepperoni',
  resliceDen = null,
  size = 156,
  interactive = false,
  panIndex = 0,
}) {
  const cx = 100;
  const cy = 100;
  const outerR = 90;
  const sauceR = 76;
  const cheeseR = 72;

  const isFilled = (idx) => (filledSet ? filledSet.has(panIndex * den + idx) : idx < filledCount);

  // Nightmare mode guard: denominators > 24 get comedic micro-slice rendering
  if (den > 24) {
    const fillRatio = Math.min(1, Math.max(0, filledCount / den));
    const sweepAngle = fillRatio * Math.PI * 2;
    const endPt = polar(cx, cy, cheeseR, sweepAngle);
    const largeArc = sweepAngle > Math.PI ? 1 : 0;
    const wedgePath =
      fillRatio >= 0.999
        ? `<circle cx="${cx}" cy="${cy}" r="${cheeseR}" fill="#FCD668"/>`
        : fillRatio > 0
          ? `<path d="M ${cx} ${cy} L ${cx} ${cy - cheeseR} A ${cheeseR} ${cheeseR} 0 ${largeArc} 1 ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)} Z" fill="#FCD668"/>`
          : '';
    const rays = [];
    const rayCount = 36;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2;
      const p = polar(cx, cy, outerR - 3, a);
      rays.push(
        `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#8C4B1E" stroke-width="0.9" opacity="0.55"/>`
      );
    }

    return `<svg class="dish-svg pizza-svg" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="Pizza with ${filledCount} of ${den} slices">
      <circle cx="${cx}" cy="${cy}" r="${outerR + 4}" fill="#D6C4AD" opacity="0.45"/>
      <circle cx="${cx}" cy="${cy}" r="${outerR}" fill="#DF9A4E" stroke="#B66D25" stroke-width="4"/>
      <circle cx="${cx}" cy="${cy}" r="${sauceR}" fill="#F6E9D2"/>
      ${wedgePath}
      ${rays.join('')}
      <rect x="34" y="81" width="132" height="38" rx="19" fill="#2D1F16" opacity="0.88"/>
      <text x="100" y="106" text-anchor="middle" fill="#FFE680" font-family="Fredoka, sans-serif" font-size="16" font-weight="700">${den} micro-slices!</text>
    </svg>`;
  }

  const sliceElems = [];
  const toppingElems = [];
  const cutLines = [];

  for (let i = 0; i < den; i++) {
    const startA = (i / den) * Math.PI * 2;
    const endA = ((i + 1) / den) * Math.PI * 2;
    const midA = (startA + endA) / 2;
    const filled = isFilled(i);
    const globalIdx = panIndex * den + i;

    let pathD;
    if (den === 1) {
      pathD = `M ${cx} ${cy - cheeseR} A ${cheeseR} ${cheeseR} 0 1 1 ${cx - 0.01} ${cy - cheeseR} Z`;
    } else {
      const p1 = polar(cx, cy, cheeseR, startA);
      const p2 = polar(cx, cy, cheeseR, endA);
      const largeArc = endA - startA > Math.PI ? 1 : 0;
      pathD = `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${cheeseR} ${cheeseR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
    }

    const sliceFill = filled ? '#FAD466' : '#F8EFE0';
    const sauceRing = filled
      ? (() => {
          if (den === 1) {
            return `<circle cx="${cx}" cy="${cy}" r="${sauceR}" fill="#D94538"/>`;
          }
          const s1 = polar(cx, cy, sauceR, startA);
          const s2 = polar(cx, cy, sauceR, endA);
          const la = endA - startA > Math.PI ? 1 : 0;
          return `<path d="M ${cx} ${cy} L ${s1.x.toFixed(2)} ${s1.y.toFixed(2)} A ${sauceR} ${sauceR} 0 ${la} 1 ${s2.x.toFixed(2)} ${s2.y.toFixed(2)} Z" fill="#D94538"/>`;
        })()
      : '';

    const interactiveAttrs = interactive
      ? `class="interactive-piece ${filled ? 'piece-filled' : 'piece-empty'}" data-slice-idx="${globalIdx}" role="button" tabindex="0" aria-label="Slice ${i + 1} of ${den}"`
      : '';

    sliceElems.push(`<g ${interactiveAttrs}>
      ${sauceRing}
      <path d="${pathD}" fill="${sliceFill}" />
    </g>`);

    if (filled) {
      // Place 1–2 appetizing toppings depending on slice width
      const scale = den <= 4 ? 1.05 : den <= 8 ? 0.85 : den <= 12 ? 0.68 : 0.52;
      if (den <= 4) {
        const pt1 = polar(cx, cy, 43, midA - 0.17);
        const pt2 = polar(cx, cy, 48, midA + 0.19);
        const pt3 = polar(cx, cy, 24, midA);
        toppingElems.push(renderIngredientGlyph('pizza', ingredient, pt1.x, pt1.y, scale));
        toppingElems.push(renderIngredientGlyph('pizza', ingredient, pt2.x, pt2.y, scale * 0.92));
        if (den <= 3) {
          toppingElems.push(renderIngredientGlyph('pizza', ingredient, pt3.x, pt3.y, scale * 0.85));
        }
      } else if (den <= 8) {
        const pt1 = polar(cx, cy, 46, midA);
        const pt2 = polar(cx, cy, 24, midA);
        toppingElems.push(renderIngredientGlyph('pizza', ingredient, pt1.x, pt1.y, scale));
        toppingElems.push(renderIngredientGlyph('pizza', ingredient, pt2.x, pt2.y, scale * 0.78));
      } else {
        const pt = polar(cx, cy, 47, midA);
        toppingElems.push(renderIngredientGlyph('pizza', ingredient, pt.x, pt.y, scale));
      }
    }

    if (den > 1) {
      const edge = polar(cx, cy, outerR - 1, startA);
      cutLines.push(
        `<line x1="${cx}" y1="${cy}" x2="${edge.x.toFixed(1)}" y2="${edge.y.toFixed(1)}" stroke="#9B5624" stroke-width="${den > 12 ? 1.5 : 2.3}" stroke-linecap="round"/>`
      );
    }
  }

  // Animated re-slicing cut lines when showing common denominator!
  const resliceLines = [];
  if (resliceDen && resliceDen > den && resliceDen <= 36) {
    for (let j = 0; j < resliceDen; j++) {
      // Skip lines that already exist on original den
      if ((j * den) % resliceDen === 0) continue;
      const a = (j / resliceDen) * Math.PI * 2;
      const edge = polar(cx, cy, outerR + 3, a);
      resliceLines.push(
        `<line class="reslice-cut-line" x1="${cx}" y1="${cy}" x2="${edge.x.toFixed(1)}" y2="${edge.y.toFixed(1)}" stroke="#D93B2B" stroke-width="2.6" stroke-dasharray="6 4" stroke-linecap="round"/>`
      );
    }
  }

  // Crust toasted dots
  const crustDots = [15, 55, 110, 165, 225, 285, 330].map((deg) => {
    const p = polar(cx, cy, 83, (deg * Math.PI) / 180);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.2" fill="#B86B22" opacity="0.55"/>`;
  });

  return `<svg class="dish-svg pizza-svg ${interactive ? 'is-interactive' : ''}" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="Pizza with ${filledSet ? filledSet.size : filledCount} of ${den} slices">
    <circle cx="${cx}" cy="${cy + 3}" r="${outerR + 2}" fill="#7C5638" opacity="0.16"/>
    <circle cx="${cx}" cy="${cy}" r="${outerR}" fill="#E39E50" stroke="#B66B22" stroke-width="3.5"/>
    <circle cx="${cx}" cy="${cy}" r="${outerR - 6}" fill="none" stroke="#F4BE78" stroke-width="2" opacity="0.65"/>
    ${crustDots.join('')}
    ${sliceElems.join('')}
    ${toppingElems.join('')}
    ${cutLines.join('')}
    ${resliceLines.join('')}
    <circle cx="${cx}" cy="${cy}" r="3.2" fill="#9B5624"/>
  </svg>`;
}

/**
 * Determine clean (rows, cols) grid for a Bento Box denominator.
 */
export function getBentoGrid(den) {
  const map = {
    1: [1, 1],
    2: [1, 2],
    3: [1, 3],
    4: [2, 2],
    5: [1, 5],
    6: [2, 3],
    7: [1, 7],
    8: [2, 4],
    9: [3, 3],
    10: [2, 5],
    11: [1, 11],
    12: [3, 4],
    14: [2, 7],
    15: [3, 5],
    16: [4, 4],
    18: [3, 6],
    20: [4, 5],
    24: [4, 6],
  };
  if (map[den]) return map[den];
  // Fallback factor search
  for (let r = Math.floor(Math.sqrt(den)); r >= 1; r--) {
    if (den % r === 0) return [r, den / r];
  }
  return [1, den];
}

/**
 * Render a single lacquered Bento Box SVG.
 */
export function renderSingleBentoSVG({
  den,
  filledCount = 0,
  filledSet = null,
  ingredient = 'onigiri',
  resliceDen = null,
  size = 156,
  interactive = false,
  panIndex = 0,
}) {
  const width = Math.round(size * 1.15);
  const height = Math.round(size * 0.88);
  const boxX = 12;
  const boxY = 12;
  const boxW = 206;
  const boxH = 146;
  const pad = 12;
  const innerX = boxX + pad;
  const innerY = boxY + pad;
  const innerW = boxW - pad * 2;
  const innerH = boxH - pad * 2;

  const isFilled = (idx) => (filledSet ? filledSet.has(panIndex * den + idx) : idx < filledCount);

  if (den > 24) {
    const fillW = Math.min(innerW, Math.max(0, (filledCount / den) * innerW));
    const meshLines = [];
    for (let c = 1; c < 12; c++) {
      const x = innerX + (c / 12) * innerW;
      meshLines.push(`<line x1="${x.toFixed(1)}" y1="${innerY}" x2="${x.toFixed(1)}" y2="${innerY + innerH}" stroke="#8C6239" stroke-width="0.8" opacity="0.45"/>`);
    }
    for (let r = 1; r < 6; r++) {
      const y = innerY + (r / 6) * innerH;
      meshLines.push(`<line x1="${innerX}" y1="${y.toFixed(1)}" x2="${innerX + innerW}" y2="${y.toFixed(1)}" stroke="#8C6239" stroke-width="0.8" opacity="0.45"/>`);
    }
    return `<svg class="dish-svg bento-svg" width="${width}" height="${height}" viewBox="0 0 230 170" role="img" aria-label="Bento box with ${filledCount} of ${den} slots">
      <rect x="${boxX}" y="${boxY + 4}" width="${boxW}" height="${boxH}" rx="18" fill="#2D1F16" opacity="0.18"/>
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="18" fill="#593524" stroke="#361E13" stroke-width="3.5"/>
      <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="9" fill="#FAF3E6"/>
      <rect x="${innerX}" y="${innerY}" width="${fillW.toFixed(1)}" height="${innerH}" rx="6" fill="#C4E2B8"/>
      ${meshLines.join('')}
      <rect x="44" y="66" width="142" height="38" rx="19" fill="#2D1F16" opacity="0.9"/>
      <text x="115" y="91" text-anchor="middle" fill="#FFE680" font-family="Fredoka, sans-serif" font-size="16" font-weight="700">${den} tiny slots!</text>
    </svg>`;
  }

  const [rows, cols] = getBentoGrid(den);
  const cellW = innerW / cols;
  const cellH = innerH / rows;
  const gap = den > 12 ? 2.5 : 4;

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = innerX + c * cellW;
      const y = innerY + r * cellH;
      const filled = isFilled(idx);
      const globalIdx = panIndex * den + idx;
      const cx = x + cellW / 2;
      const cy = y + cellH / 2;
      const glyphScale = Math.min(cellW, cellH) / 34;

      const interactiveAttrs = interactive
        ? `class="interactive-piece ${filled ? 'piece-filled' : 'piece-empty'}" data-slice-idx="${globalIdx}" role="button" tabindex="0" aria-label="Slot ${idx + 1} of ${den}"`
        : '';

      cells.push(`<g ${interactiveAttrs}>
        <rect x="${(x + gap / 2).toFixed(1)}" y="${(y + gap / 2).toFixed(1)}" width="${(cellW - gap).toFixed(1)}" height="${(cellH - gap).toFixed(1)}" rx="${den > 12 ? 4 : 7}" fill="${filled ? '#E9F4DE' : '#FBF5EA'}" stroke="${filled ? '#6FA35D' : '#D9CBB6'}" stroke-width="1.6"/>
        ${filled ? renderIngredientGlyph('bento', ingredient, cx, cy, Math.min(1.15, Math.max(0.45, glyphScale))) : ''}
      </g>`);
    }
  }

  // Animated re-slice grid overlay when showing common denominator!
  const resliceLines = [];
  if (resliceDen && resliceDen > den && resliceDen <= 36) {
    const factor = resliceDen / den;
    if (Number.isInteger(factor) && factor > 1) {
      // Subdivide each existing cell along its longer dimension!
      const splitVertically = cellW >= cellH;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = innerX + c * cellW;
          const y = innerY + r * cellH;
          for (let k = 1; k < factor; k++) {
            if (splitVertically) {
              const lx = x + (k / factor) * cellW;
              resliceLines.push(
                `<line class="reslice-cut-line" x1="${lx.toFixed(1)}" y1="${y.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(y + cellH).toFixed(1)}" stroke="#D93B2B" stroke-width="2.5" stroke-dasharray="5 4" stroke-linecap="round"/>`
              );
            } else {
              const ly = y + (k / factor) * cellH;
              resliceLines.push(
                `<line class="reslice-cut-line" x1="${x.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${(x + cellW).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="#D93B2B" stroke-width="2.5" stroke-dasharray="5 4" stroke-linecap="round"/>`
              );
            }
          }
        }
      }
    }
  }

  return `<svg class="dish-svg bento-svg ${interactive ? 'is-interactive' : ''}" width="${width}" height="${height}" viewBox="0 0 230 170" role="img" aria-label="Bento box with ${filledSet ? filledSet.size : filledCount} of ${den} slots">
    <rect x="${boxX}" y="${boxY + 4}" width="${boxW}" height="${boxH}" rx="18" fill="#2D1F16" opacity="0.18"/>
    <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="18" fill="#633A27" stroke="#3B2014" stroke-width="3.5"/>
    <rect x="${boxX + 5}" y="${boxY + 5}" width="${boxW - 10}" height="${boxH - 10}" rx="14" fill="none" stroke="#8C593E" stroke-width="1.5" opacity="0.7"/>
    <rect x="${innerX - 2}" y="${innerY - 2}" width="${innerW + 4}" height="${innerH + 4}" rx="10" fill="#46281A"/>
    ${cells.join('')}
    ${resliceLines.join('')}
  </svg>`;
}

/**
 * Render any fraction (including mixed numbers > 1!) as one or more Pizzas or Bento Boxes.
 */
export function renderDishFractionHTML(
  fraction,
  {
    dish = 'pizza',
    ingredient = null,
    resliceDen = null,
    size = 136,
    showDenLabel = false,
  } = {}
) {
  const ing = ingredient || (dish === 'bento' ? 'onigiri' : 'pepperoni');
  const m = toMixed(fraction, false);
  const den = m.den;
  const renderer = dish === 'bento' ? renderSingleBentoSVG : renderSinglePizzaSVG;

  const dishes = [];
  // If >= 2 wholes, show a compact multiplier badge + 1 whole pan so layout stays tidy on tablets
  if (m.whole >= 2) {
    dishes.push(`
      <div class="dish-whole-stack">
        <span class="dish-whole-badge">${m.whole}×</span>
        ${renderer({ den, filledCount: den, ingredient: ing, resliceDen, size: Math.round(size * 0.88) })}
      </div>
    `);
  } else if (m.whole === 1) {
    dishes.push(renderer({ den, filledCount: den, ingredient: ing, resliceDen, size: Math.round(size * 0.92) }));
  }

  if (m.num > 0 || m.whole === 0) {
    dishes.push(
      renderer({
        den,
        filledCount: m.num,
        ingredient: ing,
        resliceDen,
        size: m.whole > 0 ? Math.round(size * 0.92) : size,
      })
    );
  }

  return `<div class="dish-group ${dishes.length > 1 ? 'dish-group-multi' : ''}">
    ${dishes.join('')}
    ${showDenLabel ? `<div class="dish-den-tag">${resliceDen && resliceDen > den ? `${den} → ${resliceDen}` : `${den}`} ${dish === 'bento' ? 'slots' : 'slices'}</div>` : ''}
  </div>`;
}

/**
 * Render a mini finished dish icon for the Serving Counter strip!
 */
export function renderCounterDishHTML(order) {
  const ing = getIngredient(order.dish, order.ingredient);
  const renderer = order.dish === 'bento' ? renderSingleBentoSVG : renderSinglePizzaSVG;
  const m = toMixed(order.answer, true);
  const displayDen = Math.min(12, Math.max(2, m.den));
  const displayFill = m.whole > 0 ? displayDen : Math.max(1, Math.round((m.num / m.den) * displayDen));

  return `<div class="counter-dish-chip ${order.hotBonus ? 'is-hot' : ''}" title="${order.playerName} (${ing.name})">
    ${renderer({ den: displayDen, filledCount: displayFill, ingredient: order.ingredient, size: 42 })}
    <span class="counter-dish-owner">${order.playerName}</span>
  </div>`;
}
