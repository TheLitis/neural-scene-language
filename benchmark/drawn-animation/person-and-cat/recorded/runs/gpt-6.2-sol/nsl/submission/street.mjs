import { box, brush, layer, line, linear, oval, path, radial, random, xy, show, poses } from './drawing.mjs';

const ink = '#202b32';
const warmInk = '#805f45';
const canopy = 'M212 63 Q507 59 805 60 L858 141 Q529 147 165 146 Z';

function scuff(x, y, length, width, tilt, color, opacity) {
  const point = (fraction, rise) => `${(x + fraction * length).toFixed(2)} ${(y + rise).toFixed(2)}`;
  return path(
    `M${point(0, 0)} Q${point(.28, -.8 * width)} ${point(.60, -.38 * width)}
     Q${point(.84, tilt - .38 * width)} ${point(1, tilt)}
     Q${point(.74, tilt + .34 * width)} ${point(.57, .41 * width)}
     Q${point(.26, .63 * width)} ${point(0, 0)} Z`,
    color, null, 1, opacity,
  );
}

const paints = {
  sky: linear(0, 0, 0, 468, [[0, '#293747'], [1, '#625f65']]),
  wall: linear(0, 108, 0, 432, [[0, '#263c40'], [0.30, '#3c514d'], [0.75, '#495952'], [1, '#293e42']]),
  door: linear(0, 139, 0, 409, [[0, '#304245'], [0.54, '#3f5754'], [1, '#293b41']]),
  glass: linear(0, 146, 0, 365, [[0, '#8a7658'], [0.45, '#be925e'], [0.8, '#d6a769'], [1, '#a97d57']]),
  glow: radial([[0, '#ffe4a0', 0.94], [0.47, '#efbc7c', 0.65], [1, '#edaf70', 0]]),
  shade: linear(0, 120, 0, 250, [[0, '#15292d', 0.94], [0.53, '#283536', 0.58], [1, '#565048', 0]]),
  darkGlass: linear(0, 187, 0, 406, [[0, '#27333a'], [0.48, '#3d4d47'], [1, '#263841']]),
  awning: linear(0, 63, 0, 159, [[0, '#3f5860'], [0.65, '#426260'], [1, '#31494c']]),
  awningStripe: linear(0, 63, 0, 162, [[0, '#6d827c'], [0.62, '#536d67'], [1, '#3f5756']]),
  walk: linear(0, 421, 0, 479, [[0, '#2e3e42'], [0.52, '#525b57'], [1, '#344851']]),
  road: linear(0, 462, 0, 540, [[0, '#293a47'], [0.57, '#364753'], [1, '#242f40']]),
  spill: radial([[0, '#ffcb84', 0.67], [0.38, '#ddaa70', 0.45], [1, '#ddaa70', 0]]),
  puddle: linear(0, 459, 0, 540, [[0, '#7b7f71', 0.25], [0.48, '#768b89', 0.49], [1, '#4d6170', 0.16]]),
  goldWater: linear(285, 0, 701, 0, [[0, '#bc9672', 0], [0.32, '#d0a179', 0.47],
    [0.58, '#eab883', 0.56], [0.86, '#ba936c', 0.34], [1, '#a47a58', 0]]),
  corners: radial([[0, '#192737', 0], [0.64, '#182533', 0], [1, '#161e2d', 0.47]]),
};

function neighboringBuildings() {
  return [
    box(0, 0, 960, 442, '@sky'),
    path('M0 17 L87 5 L176 34 L176 430 L0 445 Z', '#333f4a'),
    path('M0 82 L116 70 L167 80 L167 436 L0 438 Z', '#34454b'),
    path('M0 110 L110 101 L111 427 L0 439 Z', '#2b3945'),
    path('M0 129 L86 122 L85 411 L0 422 Z', '#23343e'),
    path('M2 142 L70 137 L68 403 L2 412 Z', '#2e404a'),
    path('M11 174 L64 168 L62 344 L11 356 Z', '#344955', '#20313a', 3),
    path('M13 180 L33 178 L23 341 L12 345 Z', '#55707b', null, 1, 0.23),
    line('M36 178 L35 350 M11 310 L62 303 M5 376 L70 366 M1 404 L71 393', '#62767b', 1, 0.37),
    path('M94 118 L120 116 L119 424 L89 429 Z', '#465555'),
    line('M96 124 L91 420 M113 122 L112 419', '#65706a', 1, 0.42),
    path('M845 26 L960 12 L960 442 L842 430 Z', '#35434a'),
    path('M870 89 L960 78 L960 430 L871 428 Z', '#3f4b51'),
    path('M890 128 L960 118 L960 397 L888 402 Z', '#24333f', '#566266', 3),
    path('M898 138 L960 131 L960 384 L896 389 Z', '#354552'),
    box(910, 159, 50, 6, '#2c3c48'),
    line('M900 322 L958 318 M907 146 L906 382 M881 418 L955 418', '#667b80', 1.4, 0.5),
    path('M848 97 L960 86 L960 95 L848 107 Z', '#222f3a'),
    path('M167 0 L844 0 L847 428 L164 430 Z', '@wall'),
    path('M167 18 L842 17 L843 37 L169 41 Z', '#30444b'),
    path('M160 35 Q477 33 853 35 L852 48 Q466 46 159 50 Z', '#263740', ink, 2),
    line('M176 40 Q441 39 606 39 T841 39', '#748079', 1, 0.6),
    line('M175 57 Q332 54 519 56 T831 54', '#22353c', 2, 0.7),
    line('M128 94 L148 92 M124 152 L149 151 M125 218 L152 218 M125 375 L154 373 M882 116 L956 107 M884 409 L952 405',
      '#657476', 1, 0.56),
    path('M149 93 Q149 79 157 76 L168 75 L169 84 L161 85 Q157 85 157 94 L157 414 L147 415 Z',
      '#303f43', '#253239', 1.7),
    line('M154 100 Q154 205 152 288 L152 398', '#79837b', 1.5, 0.46),
    line('M147 128 L159 128 M147 277 L158 277 M147 389 L158 389', '#1d333b', 3),
    path('M856 115 L871 113 L872 426 L853 428 Z', '#34464b', '#24343b', 2),
    line('M865 122 L864 419', '#607474', 1.8, 0.7),
  ];
}

function bouquet(x, y, stems, scheme) {
  const [leaves, leafLight, bloom, bloomLight] = scheme;
  const shapes = [];
  for (const [dx, dy, arc, tilt, kind] of stems) {
    const tx = x + dx;
    const ty = y - dy;
    const midX = x + dx * 0.58 + arc;
    const midY = y - dy * 0.53;
    shapes.push(line(`M${x + tilt} ${y + 3} Q${midX} ${midY} ${tx} ${ty + 3}`, leaves, 1.4, 0.8));
    shapes.push(path(`M${midX} ${midY + 5} q${-9 - arc} -12 ${-16 - arc} -11 q2 8 ${16 + arc} 11 Z`, leaves, null, 1, 0.64));
    shapes.push(path(`M${midX - 1} ${midY + 10} q8 -13 15 -14 q-1 8 -15 14 Z`, leafLight, null, 1, 0.76));
    if (kind === 'spray') {
      shapes.push(line(`M${tx} ${ty + 6} q-4 -1 -9 -7 M${tx} ${ty + 5} q8 -2 9 -10`, leaves, 1));
      shapes.push(oval(tx - 9, ty - 1, 3.2, 2.8, bloom), oval(tx, ty - 4, 3, 3.2, bloomLight),
        oval(tx + 9, ty - 5, 3.1, 2.5, bloom), oval(tx + 3, ty + 2, 2.3, 2.4, bloomLight));
    } else {
      shapes.push(path(`M${tx - 6} ${ty + 2} q-5 -3 -5 -8 q4 -4 7 0 q0 -6 5 -5 q4 1 4 5 q4 -3 6 1 q0 6 -5 9 q-6 4 -12 -2 Z`, bloom));
      shapes.push(line(`M${tx - 7} ${ty - 4} q4 -1 5 4 M${tx - 1} ${ty - 7} q4 0 4 5 M${tx + 7} ${ty - 4} q0 3 -3 5`,
        bloomLight, 1.35, 0.8));
      shapes.push(oval(tx, ty + 1, 2.5, 1.4, warmInk, 0.69));
    }
  }
  return shapes;
}

function vase(x, y, width, height, paint, edge) {
  return [
    path(`M${x - width * .42} ${y} q${width * .42} -3 ${width * .84} 0 l${width * .14} ${height * .38} q2 ${height * .45} ${-width * .22} ${height * .59} q${-width * .3} 4 ${-width * .65} -1 q${-width * .22} -4 ${-width * .23} ${-height * .57} Z`,
      paint, edge, 1.2),
    oval(x, y, width * .42, 2.2, edge, 0.78),
    line(`M${x - width * .34} ${y + 5} q-4 ${height * .30} -1 ${height * .55}`, '#f8d7a3', 1.25, 0.36),
  ];
}

function shopfront() {
  const flowers = [
    ...bouquet(327, 302, [[-26, 34, 3, -4, 'spray'], [-13, 61, 0, -6], [3, 64, -6, 1, 'spray'],
      [18, 46, 1, 4], [28, 27, -2, 9], [-4, 40, 4, 0]], ['#62644f', '#797d5a', '#b57a65', '#e4a77d']),
    ...vase(327, 302, 29, 41, '#8a8b70', '#68634e'),
    ...bouquet(371, 318, [[-18, 20, -3, -6, 'spray'], [-8, 42, -4, 1, 'spray'],
      [10, 52, 4, -1, 'spray'], [15, 33, -2, 6, 'spray']], ['#777459', '#9c8b62', '#d2a176', '#ebc38d']),
    ...vase(372, 316, 29, 28, '#b07861', '#89604f'),
    ...bouquet(606, 293, [[-24, 39, 3, -5], [-10, 56, -3, 1], [6, 65, 3, 4, 'spray'],
      [22, 43, -4, 7], [28, 31, 0, 3, 'spray'], [-18, 53, -2, 2, 'spray']],
      ['#767451', '#82875e', '#ad765b', '#e9b288']),
    ...vase(607, 292, 34, 52, '#a78260', '#775b49'),
    ...bouquet(649, 319, [[-18, 29, -1, 0], [4, 49, 2, -3], [15, 30, -2, 4, 'spray']],
      ['#747952', '#939266', '#c0936f', '#efc898']),
    ...vase(649, 315, 25, 30, '#8f8867', '#755f4b'),
  ];
  return [
    path('M188 141 L838 139 L836 415 Q567 412 187 421 Z', '#314547', ink, 2.8),
    box(291, 147, 384, 225, '#695b46'),
    box(299, 154, 368, 211, '@glass'),
    oval(490, 260, 182, 111, '@glow'),
    path('M301 234 Q401 223 520 230 T669 224 L669 234 Q597 238 488 235 T301 245 Z', '#8e7359', null, 1, 0.43),
    path('M299 346 Q441 338 668 343 L668 365 L299 365 Z', '#997552'),
    line('M300 345 Q465 341 667 343 M304 355 Q437 350 669 353', '#e2b47c', 1.1, 0.52),
    line('M397 232 L395 337 M570 234 L571 337', '#96774f', 1.1, 0.51),
    path('M452 342 L451 325 Q454 319 462 319 L474 319 Q479 322 481 341 Z', '#b98861', null, 1, 0.63),
    path('M552 341 L551 324 Q553 319 552 311 L560 309 Q557 319 563 323 L566 342 Z', '#c59167', null, 1, 0.67),
    ...flowers,
    line('M487 153 L488 190', '#645342', 1.5, 0.85),
    oval(488, 212, 47, 42, '@glow', 0.81),
    path('M475 193 Q487 186 498 191 L510 204 Q488 210 466 204 Z', '#846f51', '#716048', 1.6),
    path('M467 205 Q488 200 509 205 Q503 211 488 211 Q473 211 467 205 Z', '#f8d9a2'),
    box(298, 153, 371, 121, '@shade'),
    line('M302 157 L668 155 M303 156 L301 365 M668 155 L667 364', '#c59164', 1.7, 0.86),
    path('M307 177 L325 177 L304 292 L302 291 Z M500 157 L526 157 L498 300 L491 302 Z M634 158 L642 158 L626 227 L623 228 Z',
      '#edce99', null, 1, 0.13),
    line('M313 183 Q313 210 311 225 M661 218 L659 272 M660 283 L660 297 M317 242 L317 253', '#f0d7a6', 1, 0.25),
    path('M390 155 L397 155 L396 367 L389 366 Z M582 154 L590 154 L591 367 L583 367 Z', '#574f41', '#665640', 1.2),
    line('M398 156 L397 362 M590 157 L591 363', '#e3b57d', 1.3, 0.69),
    path('M293 363 Q449 365 672 363 L676 371 L673 378 Q536 375 290 379 L287 372 Z', '#615445', ink, 1.9),
    line('M293 369 Q445 371 670 368', '#c99763', 1.8, 0.87),
    path('M195 155 L283 153 L281 415 L195 417 Z', '@door', '#20353c', 3),
    path('M209 170 L268 168 L267 361 L208 362 Z', '#344849', '#4d6257', 1.6),
    path('M208 377 L268 375 L267 403 L208 406 Z', '#425650', '#253d43', 2),
    line('M214 382 L261 381 M213 175 L212 352', '#74826b', 1, 0.57),
    outlineFlower(),
    path('M296 385 Q452 383 674 382 L671 412 Q494 412 297 416 Z', '#3c4f4b', '#263c40', 2.2),
    oval(501, 392, 217, 37, '@spill', 0.61),
    line('M305 389 Q480 387 667 387 M302 411 L666 407', '#b49a70', 1, 0.53),
    line('M345 388 L345 408 M425 387 L426 408 M509 388 L509 407 M589 387 L589 407',
      '#293e40', 1.3, 0.75),
    path('M685 149 L829 147 L828 416 L683 416 Z', '@door', ink, 3),
    path('M697 166 L816 165 L814 357 L696 357 Z', '#212f37', '#5b6b60', 1.8),
    path('M705 174 L809 173 L806 349 L703 350 Z', '@darkGlass'),
    path('M715 187 L736 183 L712 300 L705 302 Z M787 186 L799 181 L787 232 L782 233 Z',
      '#83978c', null, 1, 0.18),
    line('M703 343 L805 342 M704 268 L807 266 M705 271 L807 269', '#627970', 1.5, 0.55),
    path('M697 372 L815 371 L814 405 L696 406 Z', '#3b504e', '#273c41', 2),
    line('M703 377 L809 376 M702 378 L701 400', '#6c7967', 1, 0.71),
    path('M806 307 Q811 304 813 308 L812 328 Q808 331 805 328 Z', '#a9926b', '#293d41', 1),
    line('M806 314 Q815 312 818 314', '#c3a77a', 2.5, 0.85),
    ...closedSign(),
    path('M680 416 L831 415 L837 424 L677 425 Z', '#52605a', '#27383e', 1.9),
    line('M685 419 L830 418', '#96a198', 1.3, 0.69),
    line('M190 422 Q456 419 679 416', '#202f39', 3),
  ];
}

function outlineFlower() {
  return line('M237 248 C224 246 220 235 228 233 C226 223 238 220 241 229 C248 224 256 234 249 239 C256 246 246 252 239 248 M238 248 Q237 264 244 284 M240 269 Q226 268 226 258 Q236 259 240 269 M241 275 Q249 263 256 264 Q251 272 241 275',
    '#a79b73', 1.65, 0.52);
}

function closedSign() {
  return [
    line('M726 223 L751 201 L779 219', '#afad8c', 1, 0.68),
    oval(751, 201, 1.6, 1.6, '#b8af87'),
    path('M723 222 L782 218 L783 241 L723 244 Z', '#293b3e', '#b2a380', 1.1),
    line('M734 229 q-4 -1 -4 4 q0 4 4 3 m3 -8 v8 l4 -1 m6 -8 q-4 0 -4 4 q0 5 3 4 q3 -1 3 -5 q0 -3 -2 -3 m8 0 q-5 -2 -4 2 q0 1 2 2 q4 2 0 4 l-2 -1 m10 -8 l-4 0 v8 l4 -1 m-4 -3 l3 0 m4 -4 v8 q6 -1 6 -5 q0 -3 -6 -3',
      '#dbca9e', 0.95),
  ];
}

function canvasAwning() {
  const shapes = [
    path(canopy, '@awning', '#20343a', 2.8),
    path('M241 63 L283 62 L257 145 L208 146 Z M333 62 L377 61 L366 144 L316 145 Z M426 61 L470 60 L475 144 L425 144 Z M520 60 L565 60 L586 143 L535 143 Z M615 60 L660 60 L697 142 L646 143 Z M710 60 L755 60 L807 142 L757 143 Z',
      '@awningStripe'),
    path('M213 63 Q548 57 804 60 L805 65 Q500 63 210 68 Z', '#93a196', null, 1, 0.61),
    line('M168 142 Q499 142 856 137', '#a2a795', 1.65, 0.59),
    path('M218 68 Q234 101 216 135 Q224 104 212 83 L213 68 Z M379 64 Q352 101 360 134 Q354 112 357 101 L370 64 Z M694 67 Q702 103 731 134 Q710 117 699 111 L678 65 Z',
      '#243d42', null, 1, .30),
    line('M240 66 Q236 105 208 141 M431 65 Q430 104 426 140 M567 65 Q576 99 585 136 M751 64 Q768 102 802 137',
      '#b2b2a1', .85, .27),
  ];
  for (let i = 0; i < 13; i++) {
    const x = 166 + i * 53.1;
    const y = 144 - i * .35;
    const dip = i % 4 === 1 ? 21 : 18;
    shapes.push(path(`M${x} ${y} l53 -.35 l.7 12 q-5 8 -24 9 q-22 0 -29 ${12 - dip} Z`,
      i % 2 ? '#49615b' : '#354e4e', '#293d40', 1.25));
    shapes.push(line(`M${x + 6} ${y + 14} q19 8 40 0`, '#a1a48e', 0.9, 0.43));
  }
  shapes.push(
    line('M173 147 Q494 147 853 142', '#8a9382', 1.12, 0.52),
    brush('#a9b5ad', [[175, 140, 0], [192, 140, 1.6], [219, 140, 1.25], [225, 141, 0]], 0.55),
    brush('#a9b5ad', [[603, 139, 0], [626, 139, 1.2], [664, 138, .8], [675, 138, 0]], 0.61),
    brush('#a9b5ad', [[783, 138, 0], [806, 138, 1.1], [849, 136, .85], [854, 136, 0]], 0.63),
  );
  return shapes;
}

function wetStreet() {
  const shapes = [
    path('M0 434 Q143 432 263 422 Q665 417 960 429 L960 480 L0 484 Z', '@walk'),
    oval(526, 444, 273, 34, '@spill', 0.88),
    path('M0 472 Q177 468 299 466 Q617 465 960 463 L960 540 L0 540 Z', '@road'),
    path('M0 470 Q214 465 316 465 Q677 464 960 460 L960 469 Q562 470 310 473 Q156 473 0 479 Z',
      '#65736e', ink, 1.6),
    path('M0 479 Q135 475 340 471 Q681 472 959 468 L960 476 Q592 474 327 477 L0 486 Z',
      '#23353f'),
    path('M100 494 Q147 481 272 482 Q369 487 484 480 Q573 476 649 485 Q760 494 894 484 Q941 485 960 491 L960 540 L60 540 Q92 529 159 522 Q94 521 70 516 Q65 509 100 494 Z',
      '@puddle'),
    path('M321 477 Q356 478 385 474 Q452 469 503 474 Q579 476 633 479 L692 490 Q696 496 620 499 Q594 505 644 508 Q669 516 618 520 Q505 520 412 532 Q347 537 292 526 Q259 520 335 507 Q381 500 323 500 Q284 497 283 493 Q284 482 321 477 Z',
      '@goldWater'),
    path('M393 475 L402 474 L395 486 L405 490 L397 495 L400 500 L389 504 L380 502 L389 496 L386 488 Z M382 510 L395 509 L388 515 L391 518 L374 523 L369 520 Z M581 475 L588 475 L585 486 L594 490 L586 496 L595 502 L581 500 L580 495 L584 490 L578 485 Z M588 507 L599 508 L597 514 L602 518 L591 519 Z',
      '#394650', null, 1, .35),
    path('M455 475 Q478 475 507 476 L525 480 Q490 481 454 479 L441 478 Z M464 486 Q486 484 519 486 L510 489 L468 489 Z M472 493 L525 493 L517 495 L477 496 Z',
      '#f2cb9a', null, 1, .32),
    path('M444 420 L510 419 Q509 433 566 434 L630 437 Q647 444 590 449 Q496 448 457 461 L390 461 Q397 455 430 449 Q469 438 415 439 Q367 436 393 429 Z',
      '@goldWater', null, 1, 0.52),
    line('M17 449 Q147 445 287 437 Q610 433 945 446 M62 463 Q178 456 254 454 M750 453 Q856 455 949 455',
      '#233943', 1.1, 0.61),
    line('M114 433 L97 446 L68 466 M231 425 L213 441 L200 459 M329 421 L319 434 M603 420 L612 432 L639 447 M748 423 L764 440 L785 460 M875 427 L914 455',
      '#263b42', 1.15, 0.74),
    line('M106 471 Q285 466 381 468 M411 467 L474 467 M513 467 Q579 466 621 467 M675 465 L725 465 M815 465 L888 463',
      '#b0aca0', 1.25, 0.55),
    line('M0 515 Q150 500 211 505 T329 505 M774 511 Q842 501 958 506', '#243848', 2.4, 0.57),
  ];

  const rng = random(5039);
  for (let n = 0; n < 180; n++) {
    const x = Math.round(rng() * 960);
    const y = Math.round(422 + rng() * 118);
    const length = Math.round(2 + rng() ** 2 * (y > 471 ? 92 : 36));
    const warm = x > 300 && x < 684;
    const color = warm ? ['#d3a477', '#edbf8b', '#6e6058'] : ['#a0adb0', '#728d98', '#233741'];
    const brightness = 0.10 + rng() * 0.29;
    const width = 0.38 + rng() * (y >= 477 ? 1.52 : 0.76);
    shapes.push(scuff(x, y, length, width, .25, color[n % 3], brightness));
  }
  shapes.push(
    line('M373 489 Q415 486 452 488 M484 486 L529 486 M498 492 Q561 487 599 491 M351 499 Q374 496 396 497',
      '#e0b78d', 1.65, 0.48),
    line('M449 505 Q476 502 503 503 M514 505 L560 504 M382 518 Q418 513 459 515 M483 521 Q514 519 548 520',
      '#eac29a', 1.35, 0.49),
    brush('#bcc3b5', [[677, 486, 0], [696, 484, 1.3], [720, 483, 1.0], [751, 484, 0]], 0.64),
    brush('#9cadac', [[62, 512, 0], [106, 509, 1.3], [140, 509, 1.0], [168, 511, 0]], 0.54),
    brush('#dbad82', [[316, 527, 0], [356, 523, 1.2], [391, 524, 0.9], [416, 525, 0]], 0.65),
  );
  return shapes;
}

function weathering() {
  const shapes = [];
  const rng = random(812);
  for (let i = 0; i < 95; i++) {
    const left = i % 3 === 0;
    const x = left ? 102 + rng() * 66 : 840 + rng() * 118;
    const y = 40 + rng() * 376;
    const length = 2 + rng() ** 2 * 15;
    shapes.push(scuff(x, y, length, 1.2, .1, i % 2 ? '#2b3944' : '#818475', .26 + rng() * .24));
  }
  return shapes;
}

function moisture() {
  const actors = [];
  const layers = [];
  const channels = [];
  const falling = [
    { x: 218, start: 0.12, hit: 0.96, y: 450 },
    { x: 780, start: 0.97, hit: 1.86, y: 455 },
    { x: 218, start: 3.87, hit: 4.71, y: 450 },
    { x: 780, start: 4.56, hit: 5.42, y: 455 },
  ];
  for (const [i, { x, start, hit, y }] of falling.entries()) {
    const id = `drop${i}`;
    const ring = `ring${i}`;
    layers.push(layer(id, [
      brush('#c4c9b0', [[0, -6.5, 0], [.35, -2.2, .75], [0, .4, 1.15], [-.3, 1.5, 0]], .73),
    ], { transform: { x, y: 159, opacity: 0 } }));
    layers.push(layer(ring, [
      line('M-16 0 Q-11 -3 2 -2.8 Q13 -2.7 16 0 M-15 .6 Q-9 3 1 3 Q11 3 15 1', '#a7b5b1', .85, .62),
    ], { transform: { x, y, opacity: 0 } }));
    const scale = (amount) => ({
      [`parts.${ring}.scaleX`]: amount, [`parts.${ring}.scaleY`]: amount,
    });
    channels.push(
      [start, `form${i}`, { ...xy(id, [x, 159]), ...show(id, 0) }],
      [start + .18, `release${i}`, { ...xy(id, [x, 169]), ...show(id, .74) }, 'in'],
      [hit - .11, `fall${i}`, { ...xy(id, [x - 1.5, y - 79]) }, 'in'],
      [hit - .012, `fallEnd${i}`, { ...xy(id, [x, y]), ...show(id, .85) }, 'linear'],
      [hit, `land${i}`, { ...show(id, 0), ...show(ring, 0), ...scale(.22) }],
      [hit + .075, `crest${i}`, { ...show(ring, .84), ...scale(.38) }, 'out'],
      [hit + .51, `dissolve${i}`, { ...show(ring, 0), ...scale(1.13) }, 'out'],
    );
  }
  channels.sort((a, b) => a[0] - b[0]);
  actors.push({ id: 'runoff', asset: 'runoffDrawing', performance: poses(channels) });
  return { layers, actors };
}

export function makeStreet() {
  const runoff = moisture();
  return {
    assets: {
      streetDrawing: {
        paints,
        layers: [
          layer('facades', [...neighboringBuildings(), ...weathering()]),
          layer('shop', shopfront()),
          layer('canvasDrop', canvasAwning()),
          layer('canvasGrain', [], {
            clip: { type: 'path', d: canopy },
            details: [{
              kind: 'dash', seed: 'awning-canvas', count: 1000,
              bounds: { x: 169, y: 58, width: 690, height: 91 },
              colors: ['#b2b5a2', '#1d333e', '#828b7c'], size: [.6, 2.8], angle: [0, 7], opacity: [.12, .31],
            }],
          }),
          layer('street', wetStreet()),
          layer('paper', [box(0, 0, 960, 540, '@corners')], {
            details: [{
              kind: 'dash', seed: 'paper-tooth', count: 2600,
              bounds: { x: 1, y: 1, width: 958, height: 538 },
              colors: ['#c5b7a1', '#121e2c'], size: [.35, 1.8], angle: [-25, 18], opacity: [.045, .15],
            }],
          }),
        ],
      },
      runoffDrawing: { layers: runoff.layers },
    },
    actors: [{ id: 'street', asset: 'streetDrawing' }, ...runoff.actors],
  };
}
