import { path, ink, ellipse, rect, layer, linear, grain, random, key, after } from './drawing.mjs';

const skyRamp = linear([[0, '#202d49'], [0.50, '#3c5068'], [0.79, '#797582'], [1, '#a08a86']]);

function skyline(seed, base, top, widths, colors, alpha) {
  const rand = random(seed);
  const shapes = [];
  for (let x = -44; x < 1280;) {
    const w = Math.round(widths[0] + rand() * (widths[1] - widths[0]));
    const y = top + Math.round(rand() * 62);
    const pitch = Math.round(9 + rand() * 23);
    const peak = Math.round(x + w * (0.32 + rand() * 0.38));
    const vent = x + Math.round(w * 0.74);
    const [wall, roof, seam, pane] = colors;
    shapes.push(
      path(`M ${x} ${y} L ${peak} ${y - pitch} L ${x + w} ${y - 2} V ${base} H ${x} Z`, wall),
      path(`M ${vent} ${y - 7} v -19 h 9 v 18 Z M ${x - 3} ${y} L ${peak} ${y - pitch} L ${x + w + 4} ${y - 2} L ${x + w} ${y + 6} L ${x} ${y + 8} Z`, roof),
      ink(`M ${x + 3} ${y + 8} l ${w - 7} -3 M ${x + w - 9} ${y + 8} V ${base}`, seam, 1.4, 0.65),
    );
    for (let wx = x + 12; wx < x + w - 10; wx += 16) {
      for (let wy = y + 23; wy < base - 5; wy += 24) {
        const lit = rand() > 0.84;
        shapes.push({ ...rect(wx, wy, 4, 8, lit ? pane : seam), fillOpacity: lit ? alpha : 0.56 });
      }
    }
    x += w;
  }
  return shapes;
}

function slates() {
  const shapes = [];
  const rand = random(2917);
  const rows = [552, 572, 594, 622, 659, 704, 755];
  const colors = ['#42546a', '#4b596b', '#515d71', '#38485f', '#566072', '#3f4c63'];
  const roofY = (x, y) => y + (x - 640) * 0.017;
  for (let row = 0; row < rows.length - 1; row++) {
    const y0 = rows[row], y1 = rows[row + 1];
    const spread = 1 + row * 0.14;
    const stride = 98 * spread;
    for (let x = -stride * 2 + (row % 2) * stride / 2; x < 1280 + stride; x += stride) {
      const left = Math.round(x + rand() * 17);
      const right = Math.round(x + stride + 14);
      const shift = Math.round((left - 640) * 0.027);
      const top = roofY(left, y0), bottom = roofY(left, y1);
      const edge = `M ${left} ${top} L ${right} ${roofY(right, y0)} L ${right + shift} ${roofY(right, y1)} L ${left + shift - 1} ${bottom + 1} Z`;
      shapes.push(
        path(edge, colors[Math.floor(rand() * colors.length)], { fillOpacity: 0.54 }),
        { ...ink(`M ${left} ${top + 2} l ${shift - 1} ${bottom - top - 4}`, '#253249', 1.8), strokeOpacity: 0.67 },
        { ...ink(`M ${left + 6} ${bottom - 3} q ${stride * 0.37} -3 ${stride - 4} -1`, '#85918e', 1.2), strokeOpacity: 0.28 },
      );
    }
    shapes.push(ink(`M -15 ${roofY(-15, y1)} L 1295 ${roofY(1295, y1)}`, '#29354a', 2, 0.76));
  }
  return shapes;
}

const roofEdge = 'M -20 546 Q 251 549 516 550 L 873 556 L 1300 565 V 740 H -20 Z';

export function makeWorld() {
  return {
    assets: {
      sky: { paints: { skyRamp }, layers: [
        layer('wash', [rect(0, 0, 1280, 720, '@skyRamp')], {
          details: [grain('sky tooth', 760, 0, 0, 1280, 720, ['#c5b4ac', '#222e4c'], [1, 4.7], [0.06, 0.24])],
        }),
        layer('clouds', [
          path('M -40 178 Q 131 169 245 118 Q 384 66 616 93 Q 490 99 383 130 Q 265 185 158 195 Q 41 205 -40 223 Z', '#677384', { opacity: 0.23 }),
          path('M -5 218 Q 147 190 259 186 Q 226 198 174 207 Q 63 213 -5 240 Z M 141 140 Q 271 80 385 80 Q 261 117 141 140 Z', '#8c8590', { opacity: 0.16 }),
          path('M 535 251 Q 711 220 786 180 Q 863 139 1055 140 Q 1171 122 1311 89 V 136 Q 1174 176 1064 168 Q 900 166 810 213 Q 690 249 535 251 Z', '#a49aa2', { opacity: 0.15 }),
          path('M 771 251 Q 913 212 1045 215 Q 1154 204 1300 165 V 188 Q 1187 233 1108 230 Q 937 236 844 252 Z', '#9d939c', { opacity: 0.2 }),
          path('M -4 354 Q 192 329 277 317 Q 383 304 518 314 Q 368 328 275 339 Q 156 363 -4 375 Z M 945 330 Q 1118 309 1294 258 L 1294 290 Q 1112 335 945 330 Z', '#b6a09d', { opacity: 0.13 }),
          ink('M 215 145 Q 315 110 423 104 M 876 180 Q 958 153 1048 154 M 1087 241 Q 1180 228 1243 201', '#bdadb0', 2.4, 0.17),
        ]),
      ] },
      city: { layers: [
        layer('far', skyline(153, 551, 454, [30, 65], ['#565c71', '#4d566d', '#444e66', '#e3b18d'], 0.42)),
        layer('middle', skyline(528, 580, 496, [58, 105], ['#434e65', '#3b475e', '#333d55', '#dfa17a'], 0.65)),
        layer('stack', [
          path('M 74 548 V 477 L 89 462 L 95 390 L 142 395 L 151 465 L 171 473 L 176 552 Z', '#37465e'),
          path('M 108 403 L 142 395 L 151 465 L 171 473 L 176 552 L 121 552 Z', '#2f3c55'),
          path('M 86 382 Q 109 377 146 384 L 153 398 L 142 405 L 88 398 Z', '#333d54'),
          ink('M 91 389 Q 116 384 144 391 M 99 414 l 1 32 M 116 422 l 18 2 M 106 461 l 29 3 M 85 478 l 73 4', '#73808a', 2, 0.46),
          path('M 4 558 L 9 505 L 70 477 L 205 509 L 228 556 Z', '#344157'),
          ink('M 3 510 L 70 478 L 206 509 M 65 487 L 52 542 M 89 488 L 88 544 M 127 497 L 137 550', '#758087', 2, 0.52),
          path('M 1069 566 L 1071 476 L 1143 440 L 1215 473 L 1222 568 Z', '#39465b'),
          path('M 1054 478 L 1143 431 L 1233 477 L 1210 481 L 1143 453 L 1070 487 Z', '#344156'),
          ink('M 1064 478 L 1143 435 L 1219 476 M 1092 507 l 29 -6 M 1152 463 L 1151 545', '#78838b', 2, 0.46),
          path('M 1133 504 l 12 -3 v 21 l -12 3 Z M 1184 492 l 11 4 v 22 l -11 -4 Z', '#28384c'),
          path('M 1136 507 l 6 -2 v 14 l -6 2 Z', '#b58674'),
          ink('M 1172 451 l -4 -66 M 1157 403 l 30 -9 M 1160 415 l 30 -9 M 1163 426 l 28 -9', '#3b475b', 2.5),
        ]),
      ] },
      roof: { paints: { depth: linear([[0, '#82918f', 0.12], [0.38, '#53627d', 0.01], [1, '#202d49', 0.80]]) },
        layers: [
          layer('surface', [
            path(roofEdge, '#3c4b60'),
            ...slates(),
            rect(0, 550, 1280, 170, '@depth'),
            ink('M -10 549 Q 234 553 475 553 Q 801 555 1042 561 L 1292 568', '#7b8590', 2.4, 0.67),
            ink('M 22 582 l 18 -1 M 151 611 l 25 -2 m 54 28 l 19 1 M 347 566 l 16 1 M 557 574 l 24 1 M 702 620 l 27 1 M 890 599 l 22 2 M 1033 635 l 22 2 M 1176 591 l 23 2', '#9a9892', 1.5, 0.44),
          ], {
            clip: { type: 'path', d: roofEdge },
            details: [grain('slate cuts', 540, 0, 545, 1280, 175, ['#a5a6a2', '#202c43'], [1.1, 6.2], [0.09, 0.29], 'dash', [-7, 10])],
          }),
          layer('shoeShadows', [
            ellipse(478, 583, 34, 3.8, '#222c40', 0.52),
            ellipse(589, 584, 33, 3.7, '#222c40', 0.52),
          ]),
        ],
      },
      wind: { layers: [layer('threads', [
        ink('M 42 273 Q 91 262 152 233 M 163 229 l 23 -10 M 598 208 Q 634 201 681 184 M 1002 292 Q 1048 285 1101 258 M 1110 253 l 20 -10', '#c4bac2', 1.5, 0.38),
        ink('M 263 404 q 49 -6 107 -37 M 941 384 q 40 -7 66 -21 M 1136 337 l 27 -12', '#b7b3bd', 2.2, 0.31),
      ])] },
      glints: { layers: [layer('slate', [
        ink('M 719 590 q 18 0 34 1 M 762 593 l 11 1 M 844 594 l 24 2 M 879 598 l 11 -1 M 814 613 l 33 2 M 691 610 l 12 1 M 917 608 l 16 1', '#ffcc94', 1.7, 0.53),
        ink('M 790 603 l 15 1 M 860 614 l 7 1 M 740 586 l 6 1', '#ffe4aa', 1.2, 0.56),
      ])] },
    },
    back: [
      { id: 'sky', asset: 'sky' },
      { id: 'city', asset: 'city' },
      { id: 'wind', asset: 'wind', tracks: {
        x: [key(0, 180, 'linear'), key(6, -420)],
        opacity: [key(0, 0.20), key(0.7, 0.78), key(1.6, 0.34), key(2.42, 0.85),
          key(3.21, 0.26), key(4.09, 0.78), key(5.04, 0.28), key(6, 0.6)],
      } },
      { id: 'roof', asset: 'roof' },
      { id: 'roofLight', asset: 'glints', tracks: { opacity: [
        key(0, 0), key(after(0.5), 0), key(after(0.63), 0.86), key(after(0.73), 0.52),
        key(after(0.84), 0.71), key(after(1.14), 0.57),
      ] } },
    ],
    front: [],
  };
}
