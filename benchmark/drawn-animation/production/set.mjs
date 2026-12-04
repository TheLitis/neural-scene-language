import { box, brush, ignition, ink, layer, lin, oval, path, rad, slot as c, texture } from './art.mjs';

const sea = 'M0 237 C115 226 240 235 332 233 C494 228 591 219 768 224 L768 353 H0 Z';
const table = 'M0 354 L635 338 L768 347 V432 H0 Z';
const tabletop = 'M0 355 L635 338 L768 348 V390 L110 415 L0 400 Z';

function coast(style) {
  const painted = style === 'painted';
  const wash = style === 'wash';
  const sweeps = {
    paints: {
      sky: lin(348, -24, 363, 300, [0, 'dusk'], [.68, 'cloud'], [1, 'horizon']),
      sea: lin(380, 222, 391, 344, [0, 'horizon'], [.43, 'sea'], [1, 'headland']),
      storm: lin(0, 5, 490, 199, [0, 'dusk', .94], [.52, 'cloud', .66], [1, 'dusk', .06]),
      clearing: rad(457, 257, 238, [0, 'haze', .47], [.55, 'haze', .17], [1, 'haze', 0]),
      beam: lin(659, 173, 728, 159, [0, 'brassLit', .54], [1, 'brassLit', 0]),
    },
    layers: [
      layer('sky', 'background', [box(-8, -8, 784, 450, painted || wash ? '@sky' : c('dusk'))]),
      layer('cloudBanks', 'background', [
        path('M-16 -7 H770 V61 C676 91 629 83 553 103 C506 115 491 115 441 112 C395 109 373 131 315 135 C273 140 229 125 165 149 C109 170 46 157 -16 184 Z', painted ? '@storm' : c('cloud'), painted ? .96 : .58),
        path('M156 219 C218 187 268 205 330 185 C363 176 414 169 453 176 C508 183 546 168 598 158 C642 151 672 160 744 135 L782 131 V209 C710 231 640 224 593 224 C433 230 332 255 156 238 Z', c('horizon'), painted ? .21 : .52),
        path('M535 144 Q604 129 647 137 Q698 139 774 111 L781 118 Q716 148 658 146 L545 153 Z', c('haze'), painted ? .25 : .42),
        ...(painted || wash ? [oval(457, 244, 276, 155, '@clearing')] : []),
        ...(wash ? [
          path('M292 172 Q352 140 411 149 T506 147 L512 160 Q454 174 407 166 Q352 165 292 172 Z', c('sea'), .28),
          path('M15 133 Q81 111 139 114 Q215 116 262 82 L253 95 Q211 118 155 124 T15 133 Z', c('haze'), .48),
        ] : []),
      ], { edgeSoftness: painted ? 5 : wash ? 2 : 0 }),
      layer('ocean', 'background', [path(sea, painted || wash ? '@sea' : c('sea')),
        path('M-5 245 C94 235 157 248 251 248 S445 241 525 238 Q642 231 772 233 V239 Q643 236 548 244 Q410 252 249 253 C154 254 106 244 -5 253 Z', c('haze'), .58),
        path('M-5 283 C131 276 232 288 361 278 Q549 262 772 262 V267 Q622 265 525 276 Q312 300 138 284 Z', c('pane'), .45),
        path('M-5 312 Q91 292 181 304 T399 297 T616 297 L774 291 V351 L-5 367 Z', c('headland'), .85),
        ...[
          'M34 262 Q121 254 198 263', 'M208 267 Q281 272 343 265', 'M302 246 Q389 248 436 242',
          'M50 290 Q117 286 180 294', 'M273 294 Q348 292 405 286', 'M546 250 Q609 242 665 243',
          'M498 274 Q533 269 571 270', 'M584 285 Q672 276 738 278',
        ].map((d, i) => ink(d, c('spray'), i % 3 === 0 ? 1.15 : .65, .31)),
      ]),
      layer('headland', 'background', [
        path('M597 247 Q620 232 637 230 L656 220 L669 222 L683 208 L694 205 L705 207 Q730 186 774 197 V264 Q720 260 681 251 Z', c('headland')),
        path('M624 247 Q652 235 667 238 L685 231 L703 232 L724 213 Q751 215 774 205 V258 Z', c('dusk'), .78),
        path('M658 220 L662 179 H675 L679 221 L669 227 Z', c('headland')),
        path('M659 181 L663 174 L670 168 L678 180 Z', c('night')),
        path('M662 183 L668 182 L666 221 L658 220 Z', c('spray'), .55),
        path('M665 179 H671 V183 H665 Z', c('brassLit')),
        ...(painted ? [path('M667 180 L742 154 L745 178 L669 183 Z', '@beam', .6)] : []),
      ], { edgeSoftness: painted ? .85 : wash ? .45 : 0 }),
    ],
  };
  if (style !== 'graphic') {
    sweeps.layers.push(layer('weatherTexture', 'material', [], {
      details: [
        texture('grain', 'mist stipple', 800, [0, 0, 768, 322], ['haze', 'cloud', 'dusk'], [1, 4], [.04, .18]),
        texture('dash', 'water scratches', 300, [0, 232, 768, 96], ['haze', 'sea', 'dusk'], [2, 15], [.08, .27], [-4, 4]),
      ],
    }));
  }
  return sweeps;
}

function glass(style) {
  const painted = style === 'painted';
  const fixed = [
    [35, 217, 51], [64, 164, 29], [96, 182, 59], [132, 206, 47], [187, 185, 74],
    [224, 161, 41], [256, 200, 61], [279, 268, 53], [315, 131, 43], [362, 55, 40],
    [408, 75, 55], [474, 87, 30], [537, 52, 73], [555, 228, 68], [579, 130, 36],
    [610, 71, 33], [647, 51, 74], [696, 116, 37], [719, 189, 71], [732, 248, 57],
  ];
  return {
    paints: { wash: lin(6, 15, 456, 389, [0, 'night', .35], [.3, 'paneLight', .1], [.72, 'pane', 0], [1, 'night', .46]) },
    layers: [
      layer('surface', 'background', [
        box(10, -20, 750, 370, '@wash'),
        path('M87 7 L103 6 L65 332 H62 Z M287 -9 L305 -9 L263 325 L259 325 Z M648 13 L673 14 L648 286 L644 286 Z', c('paneLight'), painted ? .065 : .15),
      ]),
      layer('runoff', 'effects', fixed.flatMap(([x, y, length], i) => [
        brush([[x + 2, y - 14, 0], [x, y + length * .35, i % 4 === 1 ? 2.4 : 1.1],
          [x - 3, y + length * .78, 1.3], [x - 5, y + length, .22]],
        c(i % 2 ? 'paneLight' : 'paneInk'), i % 4 === 1 ? .54 : .31),
        ...(i % 3 === 1 ? [oval(x - 5, y + length + 4, .9, 1.7, c('paneLight'), .46)] : []),
      ]), { edgeSoftness: painted ? .45 : 0 }),
      layer('drops', 'effects', [
        ...[[113, 156, 15], [293, 24, 18], [518, 136, 37], [695, 36, 20], [637, 260, 25], [76, 254, 18]]
          .map(([x, y, length]) => brush([[x + 2, y - 5, 0], [x, y + length * .45, 1.2], [x - 1, y + length, 0]], c('paneLight'), .3)),
      ]),
    ],
  };
}

function joinery(style) {
  const wash = style === 'wash';
  const painted = style === 'painted';
  return {
    paints: {
      walnut: lin(34, 0, 704, 270, [0, 'night'], [.34, 'oak'], [.70, 'oak'], [1, 'night']),
      ledge: lin(286, 317, 290, 381, [0, 'oak'], [.21, 'sill'], [.30, 'endgrain'], [.34, 'oak'], [.7, 'night']),
    },
    layers: [
      layer('beams', 'background', [
        path('M0 0 H768 V20 L26 19 L21 348 L0 375 Z', painted ? '@walnut' : c('oak')),
        path('M734 0 H768 V376 L726 353 Z', painted ? '@walnut' : c('night')),
        path('M594 -4 L609 -4 L606 347 L590 350 Z', painted ? '@walnut' : c('oak')),
        path('M594 -4 L599 -4 L597 348 L590 350 Z', c('night'), wash ? .35 : .64),
        path('M604 7 L607 7 L603 346 L601 346 Z', c('endgrain'), .67),
        path('M737 19 L742 19 L737 349 L729 346 Z', c('endgrain'), .62),
        path('M19 11 L733 13 L735 19 L25 21 L20 350 L16 352 Z', c('endgrain'), .56),
        path('M0 330 L744 321 L768 344 L768 374 L0 390 Z', painted ? '@ledge' : c('sill')),
        path('M0 341 L750 331 L768 339 L0 351 Z', c('endgrain'), .51),
        path('M0 347 L768 336 L768 341 L0 361 Z', c('night'), .87),
      ]),
      ...(wash ? [layer('dryFrame', 'ink', [
        ink('M17 53 L15 312 M23 176 L20 346 M31 16 Q241 19 446 17 M484 19 L553 19 M604 54 L602 139 M601 168 L598 323 M735 26 L732 176 M730 209 L727 334',
          c('endgrain'), .88, .68),
        ink('M18 331 Q122 329 254 327 L375 327 M541 324 L729 323 M11 345 L185 343 L264 342 M561 339 L742 333',
          c('night'), .85, .6),
        ink('M57 330 L66 344 M67 330 L76 341 M83 329 L91 341 M98 330 L106 340 M114 329 L121 340 M133 330 L142 340 M151 330 L161 340 M171 329 L178 339 M189 329 L198 338',
          c('endgrain'), .7, .61),
      ])] : []),
    ],
  };
}

function workbench(style) {
  const painted = style === 'painted';
  const wash = style === 'wash';
  const tools = [
    path('M654 367 C666 365 679 366 690 373 L721 374 L719 378 L683 379 Q672 379 650 374 Z', c('shadow'), .66),
    path('M627 352 Q666 350 685 362 L719 368 L718 373 Q687 373 671 364 L629 359 Z', c('night')),
    path('M627 352 Q652 354 675 361 L679 364 Q652 360 628 357 Z', c('brass'), .8),
    path('M675 363 Q698 356 724 364 Q730 368 724 372 Q699 369 680 371 Z', c('bronze')),
    ink('M682 363 Q702 360 720 364', c('brassLit'), 1.4, .59),
    oval(675, 365, 4, 2.8, c('brass')),
    path('M621 351 Q611 348 610 344 L617 345 L627 350 L628 356 Q611 357 609 354 L614 351 Z', c('bronze')),
    ellipseRing(596, 387, 20, 5.2, c('bronze'), 5),
    ellipseRing(591, 394, 13, 3.2, c('brass'), 2.2),
    ink('M578 385 Q587 379 603 383', c('brassLit'), 1.3, .52),
    path('M135 390 L228 383 L251 400 L167 414 Z', c('shadow'), .69),
    path('M138 385 L225 379 L248 399 L168 410 Z', c('paper'), .93),
    path('M138 385 L167 406 L248 395 L248 399 L168 410 Z', c('endgrain'), .68),
    path('M182 398 Q186 392 199 391 Q195 398 182 398 Z M199 385 Q206 382 214 386 Q208 391 199 385 Z', c('bronze')),
    ink('M175 397 L188 404 M214 389 L221 395', c('endgrain'), 1, .6),
  ];
  return {
    paints: {
      wood: lin(52, 377, 618, 391, [0, 'sill'], [.25, 'table'], [.64, 'tableLit'], [1, 'table']),
      front: lin(402, 392, 410, 439, [0, 'night'], [.18, 'endgrain'], [.25, 'oak'], [1, 'night']),
      contact: rad(487, 358, 105, [0, 'shadow', .88], [.6, 'shadow', .37], [1, 'shadow', 0]),
    },
    layers: [
      layer('face', 'paint', [
        path(table, painted ? '@front' : c('oak')),
        path(tabletop, painted || wash ? '@wood' : c('table')),
        path('M0 396 L110 411 L768 386 L768 389 L109 416 L0 401 Z', c('endgrain'), .84),
        path('M0 361 Q192 354 330 353 Q485 351 609 344 L650 346 Q486 362 328 363 Q149 365 0 371 Z',
          c(painted ? 'tableLit' : 'sill'), .45),
      ]),
      layer('woodgrain', 'material', [
        ...['M0 376 Q85 380 205 372 Q305 364 372 367', 'M242 383 Q333 372 390 374 L541 366 Q630 361 750 367',
          'M2 388 Q46 384 135 385', 'M312 392 Q382 389 467 386 Q558 393 650 380 L761 378',
          'M2 402 Q36 400 99 405', 'M19 381 Q79 383 143 378', 'M566 375 Q642 373 687 376',
          'M292 395 Q392 398 467 389', 'M597 374 C614 366 630 370 623 373 Q611 376 597 374 Z',
        ].map((d, i) => ink(d, c(i % 3 ? 'night' : 'endgrain'), i % 3 ? .85 : 1.55, .43)),
        ...(wash ? [
          ink('M148 387 L168 410 L245 400 M146 386 L224 380 L244 396 M655 357 Q673 358 684 365 M683 375 L721 374',
            c('skinInk'), .82, .67),
          ink('M360 358 L367 366 M367 357 L375 366 M375 356 L384 366 M384 357 L391 366 M394 356 L400 365 M554 357 L560 362 M560 356 L568 363',
            c('skinInk'), .76, .52),
        ] : []),
      ], style === 'graphic' ? {} : {
        clip: { type: 'path', d: tabletop },
        details: [texture('dash', 'bench wood fibers', 490, [0, 347, 768, 69], ['night', 'endgrain', 'brassLit'], [1, 17], [.05, .24], [-3.6, 1.8])],
      }),
      layer('contactShadow', 'shadow', [
        path('M389 347 Q457 337 528 342 Q551 342 609 359 L550 373 Q454 378 382 361 Z', c('shadow'), painted ? .56 : .33),
        oval(480, 357, 91, 13, painted ? '@contact' : c('shadow'), .77),
        oval(485, 357, 71, 5.5, c('night'), .74),
      ], { edgeSoftness: painted ? 2.6 : wash ? 1.4 : 0 }),
      layer('tools', 'foreground', tools, { edgeSoftness: painted ? .6 : 0 }),
    ],
  };
}

function ellipseRing(cx, cy, rx, ry, stroke, strokeWidth) {
  return { type: 'ellipse', cx, cy, rx, ry, fill: 'none', stroke, strokeWidth };
}

export function setFor(style) {
  const assets = {
    coast: coast(style), window: glass(style), joinery: joinery(style), bench: workbench(style),
  };
  const actors = Object.keys(assets).map(id => ({
    id, asset: id,
    ...(id === 'window' ? {
      tracks: {
        'parts.drops.y': [
          { at: 0, value: -36 }, { at: .63, value: 32 }, { at: 1.24, value: 89 }, { at: 1.6, value: 134, ease: 'hold' },
          { at: 2.1, value: -36 }, { at: 3, value: 47 }, { at: 4.2, value: 150 },
        ],
        'parts.drops.opacity': [
          { at: 0, value: .42 }, { at: .6, value: .95 }, { at: 1.3, value: .19 }, { at: 1.6, value: 0, ease: 'hold' },
          { at: 2.1, value: 0 }, { at: 2.7, value: .85 }, { at: ignition(.65), value: .27 }, { at: 4.7, value: 0 },
        ],
      },
    } : {}),
  }));
  return { assets, actors };
}
