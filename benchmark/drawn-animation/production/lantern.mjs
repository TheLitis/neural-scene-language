import { at, brush, ignition, ink, layer, lin, oval, path, rad, slot as c, texture } from './art.mjs';

const vessel = 'M457 210 C461 223 457 229 435 245 C416 260 409 284 410 308 C411 326 427 338 456 341 C476 345 519 345 541 336 C562 328 566 310 562 284 C559 263 542 248 525 238 C510 229 508 223 513 211 Z';
const copperFoot = 'M416 324 Q447 336 486 336 Q534 336 555 323 L557 334 Q555 350 534 356 Q481 367 434 354 Q416 349 415 339 Z';
const belly = 'M423 312 Q415 280 444 252 Q458 241 463 226 L509 226 Q513 242 533 257 Q552 274 549 313 Q545 333 485 335 Q437 334 423 312 Z';
const scratches = [
  'M449 293 Q448 304 451 309', 'M433 276 L432 283', 'M444 263 Q448 258 451 256',
  'M511 245 Q520 250 523 256', 'M518 290 L520 299', 'M541 299 L539 308',
  'M464 317 Q467 319 473 318', 'M501 318 L507 316',
];

function lanternBack(style) {
  const painted = style === 'painted';
  const wash = style === 'wash';
  return {
    anchors: {
      crest: { layer: 'glass', x: 485, y: 210 },
      hearth: { layer: 'cradle', x: 485, y: 298 },
      footing: { layer: 'cradle', x: 485, y: 356 },
    },
    paints: {
      glass: lin(405, 292, 565, 273, [0, 'dusk'], [.19, 'pane'], [.43, 'paneInk'], [.70, 'oak'], [.87, 'pane'], [1, 'dusk']),
      belly: lin(445, 222, 480, 331, [0, 'paneInk'], [.37, 'pane', .32], [.68, 'night', .49], [1, 'bronze', .71]),
      copper: lin(411, 320, 562, 333, [0, 'shadow'], [.2, 'brass'], [.37, 'bronze'], [.68, 'brass'], [.86, 'oak'], [1, 'shadow']),
      cavity: lin(480, 201, 480, 224, [0, 'bronze'], [1, 'night']),
      inward: rad(483, 290, 75, [0, 'paneWarm', .46], [.51, 'paneWarm', .24], [1, 'paneWarm', 0]),
    },
    layers: [
      layer('glass', 'paint', [
        path(vessel, painted || wash ? '@glass' : c('pane'), painted ? .96 : .9),
        path(belly, painted || wash ? '@belly' : c('dusk'), painted ? .78 : .51),
        path('M456 218 Q483 225 514 216 L515 230 Q506 236 513 242 Q490 234 458 243 Q461 231 456 218 Z',
          c('pane'), painted ? .61 : .67),
        path('M460 223 Q466 226 474 226 Q473 234 462 241 L454 245 Q462 234 460 223 Z',
          c('paneLight'), painted ? .65 : .49),
        path('M502 225 L510 223 Q509 232 521 244 L516 244 Q505 236 502 225 Z',
          c('paneWarm'), painted ? .77 : .63),
        path('M430 274 Q434 260 455 246 Q465 236 467 224 L471 226 Q469 242 453 254 Q438 271 437 281 Z',
          c('paneLight'), painted ? .49 : .64),
        path('M529 263 Q550 284 546 307 L540 315 Q546 285 530 273 Z', c('paneWarm'), painted ? .30 : .39),
        ...(painted || wash ? [oval(485, 287, 72, 47, '@inward')] : []),
        path('M453 214 Q482 196 517 213 L512 222 Q478 230 457 222 Z', painted ? '@cavity' : c('night')),
        path('M451 212 Q475 196 511 205 L519 209 L517 214 Q486 202 454 217 Z', c('brass'), .91),
        ink('M455 211 Q477 200 502 205', c('brassLit'), 2, .78),
      ]),
      layer('copper', 'paint', [
        path(copperFoot, painted ? '@copper' : c('bronze')),
        path('M418 333 Q474 352 554 331 L553 338 Q488 364 422 343 Z', c('brass'), painted ? .78 : .94),
        path('M422 346 Q482 365 551 344 L546 351 Q481 373 431 352 Z', c('shadow'), .78),
        path('M430 338 Q478 348 507 344 L504 346 Q466 353 434 342 Z', c('brassLit'), .65),
        ...(wash ? scratches.map((d, i) => ink(d, c('bronze'), 1.25, .6 + .04 * i)) : []),
      ], style === 'graphic' ? {} : {
        clip: { type: 'path', d: copperFoot },
        details: [texture('dash', 'aged copper stipple', 180, [416, 322, 143, 49], ['shadow', 'brassLit'], [.6, 6], [.13, .52], [-8, 8])],
      }),
      layer('cradle', 'shadow', [
        oval(485, 317, 35, 7, c('night'), .91),
        path('M451 316 L460 307 Q484 310 508 306 L519 315 Q487 324 451 316 Z', c('bronze')),
        path('M463 310 Q477 304 493 305 L506 302 L509 308 Q492 315 472 313 Z', c('brass'), .94),
        ink('M467 311 Q491 312 506 305', c('brassLit'), 1.3, .64),
      ]),
      ...(wash ? [layer('dryContour', 'ink', [
        ink('M457 221 Q457 232 439 249 Q409 269 411 312 M435 237 Q419 249 415 264 M521 238 Q560 263 562 297',
          c('skinInk'), .85, .61),
        ink('M424 344 Q449 355 483 356 Q515 356 540 347 M446 357 Q484 366 520 357',
          c('skinInk'), .73, .67),
        ink('M431 333 L434 339 M437 334 L441 342 M446 335 L450 344 M454 337 L457 345 M465 339 L467 347 M521 336 L526 341 M529 335 L535 338',
          c('skinInk'), .73, .49),
      ])] : []),
    ],
  };
}

function lanternFront(style) {
  const painted = style === 'painted';
  const wash = style === 'wash';
  return {
    paints: {
      brass: lin(406, 287, 560, 295, [0, 'bronze'], [.16, 'brass'], [.37, 'bronze'], [.7, 'brassLit'], [.95, 'bronze']),
      reflect: lin(437, 239, 441, 316, [0, 'paneLight', .1], [.25, 'paneLight', .52], [.61, 'paneLight', .26], [1, 'paneLight', 0]),
    },
    layers: [
      layer('ribs', 'foreground', [
        path('M456 223 Q464 225 465 226 Q458 241 439 253 Q416 270 417 300 Q416 321 433 330 L426 333 Q407 323 408 299 Q407 270 431 249 Q449 236 456 223 Z', painted ? '@brass' : c('bronze')),
        path('M512 225 Q536 245 550 259 Q566 274 565 302 Q568 322 548 335 L542 331 Q558 315 555 299 Q558 281 543 266 Q524 242 507 229 Z', painted ? '@brass' : c('bronze')),
        path('M421 330 Q445 338 480 338 Q528 340 552 327 L553 333 Q527 347 481 344 Q447 343 420 336 Z', painted ? '@brass' : c('brass')),
        path('M452 210 Q483 220 517 208 L519 216 Q506 227 481 227 Q465 226 452 220 Z', painted ? '@brass' : c('brass')),
        brush([[454, 215, 0], [469, 219, 1.8], [487, 220, 2.4], [501, 217, 1.5], [513, 214, 0]], c('brassLit'), .9),
        brush([[410, 291, 0], [414, 275, 1.4], [423, 259, 1.5], [440, 246, 1.5], [454, 232, 0]], c('brassLit'), .83),
        brush([[519, 239, 0], [534, 252, 1.8], [550, 274, 1.7], [555, 285, 0]], c('brassLit'), .76),
        brush([[431, 333, 0], [460, 340, 1.7], [482, 340, 2], [507, 341, 1.5], [534, 335, 0]], c('brassLit'), .79),
        ...[430, 448, 523, 542].map((x, i) => oval(x, 336 + (i % 3 ? 5 : -.3), 1.55, .93, c('shadow'), .66)),
      ]),
      layer('reflections', 'light', [
        path('M446 253 C434 273 427 293 432 319 L438 321 Q432 293 451 252 Z', painted ? '@reflect' : c('paneLight'), .63),
        path('M533 260 Q543 283 541 309 L544 302 Q546 278 536 259 Z', c('paneLight'), painted ? .31 : .42),
        brush([[444, 268, 0], [439, 285, 1.5], [438, 301, 1.4], [440, 313, 0]], c('paneLight'), .76),
        ...scratches.map(d => ink(d, c(wash ? 'paneInk' : 'paneLight'), wash ? .82 : .69, wash ? .58 : .34)),
      ]),
    ],
  };
}

function seed(style) {
  return {
    paints: {
      wake: rad(0, 0, 20, [0, 'catchLight', .91], [.24, 'flame', .63], [.64, 'cherry', .17], [1, 'cherry', 0]),
      shell: lin(-5, 6, 5, -8, [0, 'cherry'], [.59, 'flame'], [1, 'catchLight']),
    },
    anchors: { grip: { layer: 'grain', x: 0, y: 0 } },
    layers: [
      layer('shine', 'light', [oval(0, 0, 22, 21, style === 'graphic' ? c('flame') : '@wake', style === 'graphic' ? .17 : .84)]),
      layer('grain', 'paint', [
        path('M-3 9 C-9 5 -9 0 -7 -3 C-5 -7 0 -6 6 -11 C9 -6 8 2 5 7 C3 10 0 11 -3 9 Z', style === 'graphic' ? c('flame') : '@shell'),
        path('M-3 7 Q-5 2 0 -2 Q4 -4 5 -7 Q7 3 2 6 Z', c('catchLight'), .88),
        brush([[-7, 0, 0], [-4, 4, .75], [-1, 5, 1], [4, 3, 0]], c('cherry'), .88),
      ]),
    ],
  };
}

function bloom(style) {
  const painted = style === 'painted';
  return {
    paints: {
      haze: rad(485, 282, 105, [0, 'catchLight', .71], [.21, 'flame', .47], [.63, 'cherry', .145], [1, 'cherry', 0]),
      inner: rad(486, 279, 55, [0, 'catchLight', .85], [.24, 'flame', .56], [.69, 'cherry', .13], [1, 'cherry', 0]),
      tongue: lin(485, 302, 492, 242, [0, 'catchLight'], [.43, 'flame'], [.75, 'flame', .83], [1, 'cherry', .17]),
    },
    layers: [
      layer('halo', 'light', [
        oval(485, 281, 107, 104, painted ? '@haze' : c('flame'), painted ? .79 : .13),
        oval(486, 276, 53, 55, painted ? '@inner' : c('flame'), painted ? .77 : .21),
      ]),
      layer('tongue', 'effects', [
        path('M483 307 Q466 302 467 288 Q468 278 479 271 Q491 262 487 250 Q505 264 497 278 Q508 282 506 293 Q503 304 491 308 Z',
          painted ? '@tongue' : c('flame')),
        path('M487 301 Q477 296 481 287 Q485 282 489 277 Q490 287 495 291 Q496 297 487 301 Z', c('catchLight')),
        brush([[486, 290, 0], [487, 277, 1.6], [493, 263, 2.8], [490, 250, 1.5], [485, 245, 0]], c('catchLight'), .87),
      ], { transform: { pivotX: 486, pivotY: 304 } }),
      layer('motes', 'effects', [
        ...[[462, 274, 1.7], [502, 251, 2.1], [473, 235, 1.6], [511, 268, 1.2], [488, 220, 1.1],
          [450, 249, 1.1], [493, 244, .9], [506, 280, 1.3], [466, 261, 1.2]]
          .map(([x, y, size]) => oval(x, y, size, size * 1.38, c('catchLight'), .81)),
      ]),
    ],
  };
}

export function lanternFor(style) {
  return {
    assets: {
      lanternBack: lanternBack(style), lanternFront: lanternFront(style), seed: seed(style), bloom: bloom(style),
    },
    back: { id: 'lantern', asset: 'lanternBack' },
    prop: {
      id: 'seed', asset: 'seed',
      path: [
        { at: 0, to: 'keeper.grip', anchor: 'grip' },
        { at: 'drop', to: 'keeper.grip', anchor: 'grip', ease: 'in' },
        { at: at('drop', .125), to: 'throat', anchor: 'grip', ease: 'in' },
        { at: at('drop', .36), to: 'lantern.hearth', anchor: 'grip' },
        { at: at('drop', .43), x: 485, y: 291, ease: 'in' },
        { at: at('drop', .54), to: 'lantern.hearth', anchor: 'grip' },
      ],
      tracks: {
        rotation: [{ at: 0, value: -24 }, { at: 'arrive', value: 9 }, { at: 'drop', value: 12, ease: 'in' },
          { at: at('drop', .36), value: 74 }, { at: at('drop', .54), value: 104 }],
        'parts.shine.opacity': [{ at: 0, value: .65 }, { at: .45, value: 1 }, { at: 'arrive', value: .85 },
          { at: 'drop', value: 1 }, { at: at('drop', .32), value: .7 }, { at: at('drop', .49), value: 0 }],
        opacity: [{ at: 0, value: 1, ease: 'hold' }, { at: at('drop', .36), value: 1 }, { at: at('drop', .58), value: 0 }],
      },
    },
    front: { id: 'cage', asset: 'lanternFront' },
    light: {
      id: 'bloom', asset: 'bloom',
      tracks: {
        'parts.halo.opacity': [
          { at: 0, value: 0, ease: 'hold' }, { at: ignition(-.05), value: 0, ease: 'out' },
          { at: ignition(.15), value: .96, ease: 'smooth' }, { at: ignition(.54), value: .67 },
          { at: ignition(.9), value: .76 }, { at: 5.2, value: .71 },
        ],
        'parts.tongue.opacity': [
          { at: 0, value: 0, ease: 'hold' }, { at: ignition(), value: .13, ease: 'out' },
          { at: ignition(.14), value: .93 }, { at: ignition(.5), value: .79 }, { at: 5.2, value: .83 },
        ],
        'parts.tongue.scaleY': [
          { at: 0, value: .04, ease: 'hold' }, { at: ignition(), value: .1, ease: 'out' },
          { at: ignition(.18), value: 1.27, ease: 'smooth' }, { at: ignition(.56), value: .9, ease: 'smooth' },
          { at: ignition(1.04), value: 1.04, ease: 'smooth' }, { at: 5.2, value: .96 },
        ],
        'parts.motes.opacity': [
          { at: 0, value: 0, ease: 'hold' }, { at: ignition(), value: .12 }, { at: ignition(.14), value: .86 },
          { at: ignition(.57), value: .41 }, { at: ignition(1.26), value: 0 },
        ],
        'parts.motes.y': [{ at: ignition(), value: 45, ease: 'out' }, { at: ignition(1.26), value: -54 }],
      },
      performance: { secondary: [{
        channel: 'parts.tongue.rotation', amplitude: 5, period: .81, fadeIn: .28, start: ignition(), end: 5.25,
      }] },
    },
  };
}
