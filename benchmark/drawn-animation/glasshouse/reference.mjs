import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { compileProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';

const width = 768;
const height = 432;
const path = (d, fill, opacity = 1) => ({ type: 'path', d, fill, opacity });
const clip = d => ({ type: 'path', d });
const rect = (x, y, width, height, fill, opacity = 1) => ({ type: 'rect', x, y, width, height, fill, opacity });
const ellipse = (cx, cy, rx, ry, fill, opacity = 1) => ({ type: 'ellipse', cx, cy, rx, ry, fill, opacity });
const brush = (fill, points, opacity = 1) => ({ type: 'brush', fill, points, opacity });
const line = (d, stroke, strokeWidth, opacity = 1) => ({
  type: 'path', d, fill: 'none', stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', opacity,
});
const layer = (id, role, shapes, controls = {}) => ({ id, role, shapes, ...controls });
const stops = (...keys) => keys.map(([offset, color, opacity = 1]) => ({ offset, color, opacity }));
const vertical = (...keys) => ({ type: 'linear', x1: '0%', y1: '0%', x2: '0%', y2: '100%', stops: stops(...keys) });
const diagonal = (...keys) => ({ type: 'linear', x1: '80%', y1: '0%', x2: '12%', y2: '100%', stops: stops(...keys) });
const glow = (...keys) => ({ type: 'radial', stops: stops(...keys) });
const grain = (seed, count, [x, y, width, height], colors, size, opacity, angle) => ({
  kind: 'grain', seed, count, bounds: { x, y, width, height }, colors, size, opacity, angle,
});

const coatShape = 'M63 432 C71 384 83 331 109 290 C124 270 146 248 178 234 C192 225 210 228 236 248 C256 265 285 283 290 312 C294 356 308 393 329 432 Z';
const sleeveShape = 'M152 260 C189 243 213 259 239 274 C269 294 293 294 319 279 C349 260 379 245 411 228 L433 263 C393 282 365 308 331 321 C287 338 259 334 231 320 C203 306 173 310 153 293 Z';
const hairShape = 'M105 235 C99 221 98 206 103 187 C91 169 99 138 110 126 C114 109 128 98 149 92 C160 76 189 78 205 83 C234 76 267 92 277 105 C291 112 293 127 284 142 C279 129 267 125 255 121 C251 139 239 150 220 159 C217 174 209 189 196 199 C183 217 174 232 156 238 C142 243 133 250 123 241 C116 244 111 241 105 235 Z';
const faceShape = 'M173 119 C195 103 232 99 255 115 C270 125 278 145 277 158 C282 168 294 170 297 178 C295 183 287 186 279 186 C280 192 284 196 280 201 C282 218 272 227 260 229 L235 228 C227 237 225 255 229 267 C203 278 188 264 174 247 C185 235 185 223 181 208 C159 208 149 181 152 157 C154 139 161 127 173 119 Z';

function greenhouse(warm) {
  const paints = {
    sky: vertical([0, '#183945'], [.49, '#416e71'], [.87, '#a3a99a'], [1, '#758889']),
    room: vertical([0, '#252d30', 0], [.65, '#223941', .18], [1, '#17282f', .78]),
    beam: diagonal([0, '#ffe0a2', .73], [.54, '#f4c27e', .32], [1, '#eab376', 0]),
    bench: diagonal([0, '#565047'], [.49, '#655c4f'], [1, '#25383e']),
  };
  const mullions = [
    'M29 0 L40 0 L88 301 L80 301 Z', 'M137 0 L144 0 L176 301 L169 301 Z',
    'M258 0 L265 0 L281 300 L274 301 Z', 'M387 0 L393 0 L388 300 L382 300 Z',
    'M530 0 L537 0 L505 299 L499 298 Z', 'M667 0 L675 0 L621 298 L613 298 Z',
    'M761 46 L768 52 L724 300 L717 301 Z',
  ].map(d => path(d, '#2f4b52', .89));
  const vegetation = [];
  for (let i = 0; i < 19; i++) {
    const x = 25 + i * 41;
    const top = 255 + (i * 43) % 38;
    vegetation.push(path(`M${x - 26} 324 Q${x - 12} ${top + 8} ${x + 4} ${top} Q${x + 12} ${top + 22} ${x + 32} 324Z`, i % 4 ? '#415f61' : '#567576', .58));
  }
  const glassMarks = [];
  for (let pane = 0; pane < 6; pane++) {
    for (let i = 0; i < 12; i++) {
      const x = 51 + pane * 126 + (i * 31 + pane * 13) % 36;
      const y = 33 + (i * 42 + pane * 27) % 222;
      const h = 2 + i % 8;
      glassMarks.push(brush('#b7c8c0', [[x + 2, y - h, 0], [x, y, .75], [x - 1, y + h, 0]], .17 + (i % 3) * .064));
    }
  }
  const light = warm ? [
    layer('beam', 'light', [path('M603 37 L717 34 L655 401 L439 381 Z', '@beam', .68)], { edgeSoftness: 6 }),
    layer('pool', 'light', [ellipse(602, 354, 136, 30, '#ffc578', .21)], { edgeSoftness: 12 }),
  ] : [];
  const shutter = warm ? [
    path('M519 12 L703 20 L692 36 L509 41 L496 30 Z', '#263239'),
    path('M505 35 L689 27 L692 36 L509 41Z', '#a69a6e', .77),
    brush('#fedfa7', [[604, 34, 0], [646, 31, 1.8], [683, 30, 0]], .8),
  ] : [
    path('M512 15 L708 25 L697 59 L491 50 Z', '#24343a'),
    path('M518 20 L702 29 L698 35 L510 27Z', '#547075'),
    line('M499 47 L693 55', '#152b34', 3),
  ];
  return { paints, layers: [
    layer('sky', 'background', [rect(0, 0, width, height, '@sky')]),
    layer('cloud', 'background', [
      path('M0 113 Q63 94 98 109 Q145 100 199 125 Q262 113 312 123 Q364 100 429 118 Q487 113 538 126 Q608 105 647 111 Q703 91 768 111 L768 141 Q702 127 654 140 Q557 141 526 147 Q448 152 390 137 Q319 150 249 148 Q164 133 111 139 Q47 132 0 152 Z', '#a9b5b0', .17),
      path('M0 202 Q83 180 130 188 Q188 172 263 196 Q326 179 374 186 Q433 163 498 181 Q550 160 604 172 Q694 151 768 169 L768 312 L0 312Z', '#213f47', .5),
    ], { edgeSoftness: 4.7 }),
    layer('foliage', 'background', vegetation, { edgeSoftness: 2.8 }),
    layer('glass', 'material', [
      path('M4 20 L108 3 L177 286 L111 294Z', '#a8c9c4', .11),
      path('M293 0 L346 0 L321 287 L296 287Z', '#b6d0c7', .09),
      path('M609 0 L668 0 L558 291 L532 292Z', '#a1c8b9', .105),
      ...glassMarks,
    ]),
    layer('frame', 'background', [
      ...mullions, path('M0 68 Q400 40 768 78 L768 84 Q400 50 0 83Z', '#293f47'),
      path('M0 170 Q413 152 768 178 L768 184 Q415 163 0 178Z', '#37545b', .85),
      path('M0 291 Q448 282 768 292 L768 310 Q457 299 0 311Z', '#213940'),
      line('M0 293 Q393 284 768 293', '#96a69a', 1.5, .47),
      path('M0 0 H768 L768 18 Q416 -14 0 41Z', '#192c36'),
      rect(0, 0, width, height, '@room'),
    ]),
    layer('shutter', 'background', shutter),
    layer('joinery', 'background', [
      path('M360 389 L389 394 L394 432 L373 432Z', '#283335'),
      path('M715 369 L741 368 L755 432 L737 432Z', '#253237'),
      line('M377 407 L390 432 M738 390 L750 432', '#66736b', 1.6, .52),
    ]),
    layer('worktop', 'background', [
      path('M299 342 L742 307 L768 380 L328 405Z', '@bench'),
      path('M328 397 L768 370 L768 390 L352 422Z', '#242e31'),
      brush('#a69a7f', [[335, 399, .2], [524, 386, 2.0], [754, 373, .35]], .65),
      line('M351 371 Q490 349 637 347 M385 379 Q462 371 518 368 M685 348 L741 345', '#bbb096', 1.2, .36),
    ], { clip: clip('M299 342 L742 307 L768 380 L768 390 L352 422Z'),
      details: [grain('timber marks', 240, [337, 325, 424, 83], ['#766951', '#252e30', '#8e8170'], [1, 13], [.08, .31], [-9, -5])] }),
    ...light,
  ] };
}

function keeper(warm) {
  const paints = {
    hair: diagonal([0, '#3a302e'], [.45, '#483934'], [1, '#1b2831']),
    skin: diagonal([0, warm ? '#e5af85' : '#cda78d'], [.53, '#af7f70'], [1, '#694a56']),
    lightSkin: diagonal([0, warm ? '#f8cc94' : '#dbb39b'], [1, '#c58e76']),
    wool: diagonal([0, '#965248'], [.56, '#713b43'], [1, '#3b3544']),
    sleeve: diagonal([0, warm ? '#aa5a49' : '#835054'], [.4, '#885057'], [1, '#593844']),
  };
  const paintedHand = 'M414 236 C428 225 445 224 456 220 C463 217 467 212 474 211 C479 209 484 208 489 210 C494 212 493 216 489 218 L479 221 Q474 224 477 226 C483 224 487 218 493 216 Q500 215 503 221 Q504 225 499 228 Q504 230 502 235 Q501 241 493 245 C475 254 456 251 443 256 L433 261Z';
  return { paints, layers: [
    layer('coat', 'color', [
      path(coatShape, '@wool'),
      path('M95 339 C119 317 146 316 189 324 C215 333 234 353 259 356 L328 432 H96Z', '#4b3744', .72),
      path('M112 305 Q141 275 175 266 Q170 300 183 321 Q147 314 112 330Z', '#be7662', .35),
      path('M212 308 C237 333 251 355 263 402 L244 398 C232 363 225 356 203 341Z', '#4e3540', .58),
      brush('#b87c69', [[112, 404, .2], [126, 374, 2.2], [145, 360, 1.25], [173, 357, 0]], .59),
      brush('#d59f83', [[152, 285, 0], [169, 272, 2], [188, 268, .3]], .67),
    ], { clip: clip(coatShape), details: [grain('wool diagonal', 510, [68, 238, 261, 194],
      ['#f5b291', '#2f2435', '#462e3d'], [.6, 4], [.08, .28], [-37, -16])] }),
    layer('face', 'color', [
      path(faceShape, '@skin'),
      path('M193 137 C209 121 236 121 253 127 C266 138 267 152 268 163 C270 172 285 175 291 178 L277 183 C274 187 268 188 268 193 C273 213 264 221 251 221 C232 217 217 207 213 193 C207 163 193 159 193 137Z', '@lightSkin'),
      path('M178 192 C193 198 201 213 225 222 L235 228 C225 238 223 247 226 261 C202 256 193 242 189 226Z', '#714b58', .66),
      path('M257 167 Q267 171 276 181 L270 185 Q258 181 253 175Z', '#d39e89', .86),
      ellipse(244, 188, 15, 8, '#d68f80', .31),
      ellipse(174, 178, 13, 17, '#bc8574'), ellipse(174, 178, 7, 11, '#8e5e5f', .48),
      brush('#efc09d', [[167, 174, 0], [169, 168, 2.1], [177, 170, 1.6], [178, 178, 0]], .72),
      brush('#eec9a8', [[271, 164, 0], [278, 172, 2], [289, 178, .35]], .77),
    ], { clip: clip(faceShape), details: [grain('cheek pigments', 138, [169, 116, 121, 112],
      ['#8c5c58', '#fed9a7'], [.5, 2.1], [.11, .26], [-42, -20])] }),
    layer('hair', 'color', [
      path(hairShape, '@hair'),
      path('M111 168 C123 141 147 130 172 121 C198 114 230 104 259 111 C247 99 227 96 205 99 C169 97 147 111 133 126 Q113 146 111 168 Z', '#685044', .54),
      path('M108 195 Q137 168 166 171 Q193 171 210 157 C194 186 179 190 166 213 C154 232 128 229 112 239Q122 218 108 195Z', '#222b32', .68),
      brush('#af7955', [[115, 150, 0], [137, 125, 3.3], [164, 116, 4.5], [198, 104, 3.0], [239, 106, 1.7], [262, 113, 0]], .67),
      brush('#c68f5b', [[146, 111, 0], [175, 100, 1.5], [200, 97, 1.9], [225, 99, 0]], .75),
      brush('#65717a', [[110, 211, 0], [122, 196, 1.6], [148, 188, 2.3], [158, 177, 0]], .61),
      brush('#62544d', [[116, 228, 0], [139, 218, 1.9], [150, 207, .8], [172, 195, 0]], .68),
    ]),
    layer('expression', 'ink', [
      brush('#594146', [[232, 149, 0], [242, 144, 3.4], [252, 144, 3], [261, 149, 0]], .92),
      path('M235 160 Q246 153 261 158 Q252 165 241 165Z', '#f4ceab'),
      ellipse(251, 159.6, 2.7, 3.7, '#324653'), ellipse(252, 158, 1, 1, '#fbe8c7'),
      brush('#523743', [[234, 161, 0], [241, 157, 2.25], [251, 156, 1.8], [261, 158, .35]], .97),
      brush('#714951', [[256, 200, 0], [264, 201, 1.8], [273, 198, 1.6], [277, 195, 0]], .94),
      brush('#f1b895', [[254, 206, 0], [262, 207, 1.3], [271, 202, 0]], .7),
      brush('#96625e', [[267, 183, 0], [273, 184, 1.6], [278, 182, 0]], .82),
    ]),
    layer('collar', 'color', [
      path('M151 232 C171 243 200 258 228 252 L237 269 Q222 290 195 280 L169 261 L155 281 L132 264 Z', '#58414b'),
      path('M153 233 Q191 259 227 254 L220 263 Q194 267 171 251 L147 250Z', '#c17d69'),
      path('M158 255 Q180 277 195 282 L178 291 L159 273Z', '#744553'),
      ellipse(197, 289, 4.1, 3.5, '#bda081'), ellipse(197, 288, 2.4, .9, '#e1c49b', .71),
    ]),
    layer('sleeve', 'color', [
      path(sleeveShape, '@sleeve'),
      path('M154 283 C184 279 202 287 229 299 Q281 332 323 293 C362 279 400 258 427 251 L433 263 C388 290 358 313 331 321 C271 341 250 327 228 317 C198 306 177 305 156 293Z', '#513640', .77),
      path('M157 267 C180 247 202 257 227 269 C252 286 272 285 278 289 C263 293 249 292 234 284 C199 266 180 268 164 280Z', '#b87867', .68),
      path('M313 281 Q369 249 411 228 L418 239 Q379 249 345 277 Q330 286 313 281Z', '#d58e72', .58),
      path('M188 278 Q204 289 228 300 Q247 309 270 311 Q246 305 219 287 Q206 280 188 278Z', '#583947', .52),
      brush('#d99877', [[176, 261, 0], [199, 262, 3.1], [221, 274, 2.8], [244, 287, .9], [256, 289, 0]], .81),
      brush('#754750', [[224, 299, 0], [251, 308, 2.5], [282, 311, 3.1], [307, 302, .2]], .79),
      brush('#edb187', [[347, 264, 0], [370, 253, 1.55], [394, 241, 2.3], [408, 237, 0]], .7),
    ], { clip: clip(sleeveShape), details: [grain('sleeve diagonal threads', 355, [151, 224, 277, 113],
      ['#d0987d', '#452b3c'], [.48, 3.8], [.08, .27], [-32, -19])] }),
    layer('wrist', 'color', [
      path('M396 234 L417 223 L439 261 L418 272 Q412 256 396 234Z', '#643c42'),
      path('M398 234 L417 225 L426 241 Q414 240 404 246Z', '#be7d66'),
      line('M404 240 L421 232 M415 258 L433 249', '#d1a183', 1, .63),
      path(paintedHand, '@skin'),
      path('M427 237 Q438 229 455 226 C466 225 466 216 478 214 Q487 210 490 214 Q489 217 481 219 C472 221 470 228 478 229 Q485 225 490 220 Q499 216 501 222 Q497 227 487 231 Q482 237 486 237 Q492 232 499 232 Q497 240 484 242 L463 242 Q446 240 437 249Z', '@lightSkin'),
      path('M457 245 Q476 243 487 239 Q497 233 501 235 Q498 243 487 247 Q470 253 452 251Z', '#80515b', .68),
      path('M471 219 Q478 214 490 213 Q491 215 487 217 Q476 218 474 223Z', '#d2a089', .64),
      brush('#7e4f55', [[470, 233, 0], [478, 231, 1.55], [485, 227, 1.8], [495, 222, .25]], .92),
      brush('#784951', [[475, 240, 0], [485, 238, 1.45], [493, 233, 1.55], [500, 229, 0]], .92),
      brush('#f8ceb1', [[467, 220, 0], [474, 215, 1.7], [483, 213, 2.05], [489, 214, 0]], .78),
    ]),
  ] };
}

function flower(warm) {
  const paints = {
    clay: diagonal([0, '#bd8d6b'], [.55, '#865a53'], [1, '#4d474e']),
    petals: diagonal([0, warm ? '#aec3fd' : '#7b8ac6'], [.55, '#53619d'], [1, '#393b6e']),
    leaf: diagonal([0, warm ? '#c1c18f' : '#85a699'], [.46, '#6d977e'], [1, '#354b50']),
    light: glow([0, '#f5cb91', .27], [.6, '#e7aa75', .08], [1, '#e7aa75', 0]),
  };
  const body = 'M559 322 Q600 337 646 316 L636 355 Q622 371 584 366 Q571 363 565 349Z';
  return { paints, layers: [
    ...(warm ? [layer('daylight', 'light', [ellipse(604, 251, 122, 145, '@light')])] : []),
    layer('contact', 'contact', [ellipse(608, 365, 51, 10, '#29282d', .73)], { edgeSoftness: 2.4 }),
    layer('pot', 'color', [
      path(body, '@clay'),
      path('M570 334 Q594 344 635 333 L633 342 Q598 353 574 343Z', '#dbb18b', .37),
      path('M580 357 Q604 370 637 351 Q630 372 585 369Z', '#52434a', .75),
      ellipse(602, 322, 47, 13, '#d2a183'), ellipse(602, 321, 39, 8.7, '#4e4143'),
      brush('#f4bd8d', [[559, 322, .4], [575, 327, 2.5], [602, 332, 3.2], [625, 327, 1.7], [646, 320, .5]], .85),
    ], { clip: clip(`${body} M552 322 A50 15 0 1 1 652 322 A50 15 0 1 1 552 322Z`),
      details: [grain('clay flecks', 190, [552, 310, 97, 60], ['#edc399', '#6f4a47'], [.45, 2.2], [.1, .38], [-50, 25])] }),
    layer('leaves', 'color', [
      brush('#73957c', [[600, 322, 4.4], [601, 303, 4], [596, 276, 3.1], [594, 254, 2.7], [600, 233, 1.5], [610, 224, 0]], .99),
      path('M600 304 C586 282 564 268 545 275 C561 291 574 305 599 309Z', '@leaf'),
      path('M598 282 Q615 259 642 255 C636 279 620 288 598 287Z', '@leaf'),
      path('M596 265 Q582 250 568 251 Q580 268 596 270Z', '#6c8c7b'),
      brush('#c2c595', [[598, 305, 0], [577, 288, 1.35], [558, 279, 0]], .63),
      brush('#b6c69d', [[599, 286, 0], [620, 271, 1.25], [636, 259, .0]], .79),
    ]),
    layer('petals', 'color', [
      path('M596 230 C585 220 580 208 584 202 C588 197 598 202 605 204 C607 189 617 188 622 192 C628 195 625 202 628 207 C637 201 646 207 647 214 Q648 229 625 241 L609 246Z', '@petals'),
      path('M596 230 Q590 213 584 204 Q602 200 611 223 C606 207 609 197 618 193 Q630 204 619 227 C627 215 636 210 644 214 Q644 228 624 240 Q614 236 608 245Z', '#b9ccf9', warm ? .82 : .48),
      path('M601 234 Q605 219 604 214 Q612 218 613 231 Q622 220 630 220 Q625 231 622 238 L609 246Z', '#435585', .77),
      brush('#dae7ff', [[592, 208, .15], [599, 212, 1.55], [604, 220, .8], [605, 226, 0]], warm ? .97 : .59),
      brush('#e0ecfc', [[616, 195, 0], [619, 201, 1.35], [618, 211, 1.4], [615, 220, 0]], .9),
      brush('#d6dfff', [[638, 214, 0], [631, 220, 1.7], [625, 226, 0]], .85),
      path('M598 243 Q603 240 609 244 Q615 237 625 236 Q620 248 607 251Z', '#698a77'),
    ]),
  ] };
}

function hardware() {
  const paints = { metal: diagonal([0, '#e5b489'], [.33, '#967754'], [.65, '#624d45'], [1, '#334247']) };
  return { paints, layers: [layer('lever', 'color', [
    path('M544 95 L560 102 L551 138 L530 128Z', '#293c43'),
    path('M547 111 L559 118 L479 244 L465 237Z', '@metal'),
    ellipse(551, 115, 8, 8, '@metal'), ellipse(551, 115, 2.4, 2.4, '#4d413c'),
    path('M466 209 C473 206 483 212 490 217 L481 249 C475 255 464 251 458 244Z', '@metal'),
    brush('#d2b798', [[546, 120, .25], [525, 153, 1.8], [492, 207, .3]], .84),
    brush('#ebc498', [[466, 212, .35], [470, 211, 2.3], [482, 216, .5]], .91),
  ])] };
}

function references(warm) {
  const assets = { set: greenhouse(warm), hardware: hardware(), keeper: keeper(warm), flower: flower(warm) };
  return compileProject({ width, height, fps: 24, duration: 1, events: {}, background: '#213641',
    shots: [{ id: 'key', start: 0 }], assets, actors: Object.keys(assets).map(id => ({ id, asset: id })) });
}

const target = process.argv[2];
if (!target) throw new Error('Provide a new output directory.');
const output = resolve(target);
const keys = [references(false), references(true)].map(scene => renderPng(scene.svg(0)));
mkdirSync(output);
writeFileSync(join(output, 'closed.png'), keys[0]);
writeFileSync(join(output, 'open.png'), keys[1]);
const panels = keys.map((png, index) => `<image x="${index * width}" y="0" width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/>`);
const spread = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height}">${panels.join('')}</svg>`;
writeFileSync(join(output, 'color-keys.png'), renderPng(spread));
console.log(output);
