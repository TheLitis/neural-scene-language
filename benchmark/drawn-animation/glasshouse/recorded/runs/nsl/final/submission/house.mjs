import { path, ink, brush, ellipse, circle, rect, layer, linear, radial, grain, random } from './draw.mjs';

function frostFans() {
  const rng = random(3269);
  const marks = [];
  const clusters = [
    [6,126,-0.46,65],[48,159,-0.95,30],[48,198,-0.48,30],[47,239,-0.25,41],
    [46,279,-0.55,57],[46,305,-0.29,47],[52,333,-0.67,63],[77,335,-1.37,40],
    [117,335,-1.72,31],[150,299,-2.61,23],[145,121,-1.49,26],[181,75,-0.27,29],
    [210,41,-0.34,49],[258,16,0.28,41],[288,11,0.57,44],
    [693,309,-2.99,51],[692,257,-2.69,35],[694,222,-2.53,27],
    [765,313,-2.86,44],[763,289,-2.53,25],[759,241,-2.75,42],
    [749,170,-2.1,49],[734,142,-1.99,31],[698,111,-1.37,42],[658,83,-1.97,22],
  ];
  const grow = (x,y,angle,length,level,alpha) => {
    const c = Math.cos(angle), s = Math.sin(angle), arc = (rng()-0.5)*length*0.23;
    const tipX=x+c*length-s*arc, tipY=y+s*length+c*arc;
    const midX=x+c*length*0.55, midY=y+s*length*0.55;
    const width=level===0?0.86:level===1?0.52:0.31;
    const p=(a,b)=>a.toFixed(2)+' '+b.toFixed(2);
    marks.push(path('M '+p(x-s*width,y+c*width)+' Q '+p(midX-s*width,midY+c*width)+' '+p(tipX,tipY)+
      ' Q '+p(midX+s*width*0.49,midY-c*width*0.49)+' '+p(x+s*width,y-c*width)+' Z',
      level===0?'#d7e6ec':'#bddce1',{fillOpacity:alpha}));
    if(level===2) return;
    const count = level===0?9:4;
    for(let i=0;i<count;i++) {
      const step = 0.19+i*(0.72/count)+rng()*0.06;
      const bias = i%2===0 ? -1 : 1;
      const stemX = x+c*length*step-s*arc*step*step;
      const stemY = y+s*length*step+c*arc*step*step;
      grow(stemX,stemY,angle+bias*(0.37+rng()*0.61),length*(1-step)*(0.31+rng()*0.31),
        level+1,alpha*(0.64+rng()*0.31));
    }
    if(level===0) {
      for(let i=0;i<34;i++) {
        const run=rng()*length, scatter=(rng()-0.5)*length*0.63;
        marks.push({...circle(x+c*run-s*scatter,y+s*run+c*scatter,0.19+rng()*0.95,'#d7e8eb'),
          fillOpacity:alpha*rng()*0.55});
      }
    }
  };
  for(const [x,y,angle,length] of clusters) grow(x,y,angle,length,0,0.39+rng()*0.38);
  return marks;
}

function distantTrees() {
  const rng = random(9127);
  return Array.from({length:94},(_,i) => {
    const x=i*8.6+rng()*6-16;
    const height=7+rng()*26;
    const y=325+Math.sin(i*0.12)*7+Math.sin(i*0.34)*3;
    const w=2+height*(0.16+rng()*0.20);
    const right=x+w;
    return path('M '+x+' '+y+' Q '+(x-w)+' '+(y-height*0.17)+' '+(x+w*0.25)+' '+(y-height)+
      ' Q '+(right-w*0.1)+' '+(y-height*0.74)+' '+right+' '+y+' Z','#425769',{fillOpacity:0.18+rng()*0.20});
  });
}

export function house() {
  const ribs = [
    'M 45 438 L 45 220 C 42 100 177 18 330 -24',
    'M 151 436 L 151 192 C 152 81 259 8 372 -26',
    'M 693 440 L 693 206 C 690 101 575 21 431 -27',
    'M 761 437 L 761 193 C 758 88 621 15 502 -23',
  ];
  const rails = [
    'M -10 181 Q 276 147 457 137 Q 622 129 777 150',
    'M -15 313 Q 185 293 423 307 Q 625 304 777 310',
    'M 45 340 L 769 323',
    'M 384 -12 Q 358 83 389 139 L 390 260 L 391 333',
    'M 599 56 Q 602 91 587 135 L 587 290 L 587 330',
  ];
  return {
    paints: {
      dawn: linear(0, 7, 43, 395, [[0,'#203049'],[0.4,'#3e5a71'],[0.69,'#788599'],[0.84,'#b999a0'],[1,'#515976']]),
      horizon: radial(654, 281, 263, [[0,'#e8baa3',0.65],[0.40,'#c59eae',0.27],[1,'#7b869b',0]]),
      pane: linear(52, 50, 130, 286, [[0,'#839fb4',0.10],[0.7,'#a5c7d0',0.04],[1,'#749eab',0.18]]),
      iceLeft: radial(28,289,137,[[0,'#b1d5e0',0.28],[0.58,'#afcdd7',0.14],[1,'#bdd3e0',0]]),
      iceRight: radial(760,204,120,[[0,'#c3d6e1',0.30],[0.58,'#afcdd7',0.11],[1,'#bdd3e0',0]]),
      shade: linear(0, 319, 0, 432, [[0,'#354759'],[1,'#141e33']]),
      floor: linear(0,375,0,432,[[0,'#2d4051'],[0.56,'#243244'],[1,'#1c2638']]),
      vignette: radial(365, 233, 430, [[0,'#172337',0],[0.61,'#172337',0.02],[1,'#0e192c',0.67]]),
    },
    layers: [
      layer('morning', [
        rect(0,0,768,432,'@dawn'), rect(0,0,768,432,'@horizon'),
        path('M 0 301 Q 60 286 93 305 Q 133 287 168 300 Q 215 273 252 300 Q 281 289 314 302 Q 373 282 438 308 Q 485 292 526 305 Q 565 277 620 300 Q 662 281 703 291 Q 748 277 768 293 V 432 H 0 Z','#596578',{opacity:0.62}),
        path('M 0 322 Q 68 292 117 321 Q 166 306 198 317 Q 248 300 288 319 Q 344 303 392 324 Q 440 303 488 321 Q 545 298 590 323 Q 641 302 708 312 Q 736 302 768 305 V 432 H 0 Z','#45566e',{opacity:0.77}),
        ...distantTrees(),
        rect(0,0,768,432,'@pane'),
        rect(0,0,180,342,'@iceLeft'),
        rect(623,40,145,288,'@iceRight'),
        path('M 0 98 L 292 0 H 345 L 0 130 Z','#bed9dd',{opacity:0.045}),
        path('M 455 0 L 768 150 V 166 L 434 0 Z','#bed9dd',{opacity:0.08}),
        path('M 516 2 L 768 109 V 125 L 481 0 Z','#d9e3eb',{opacity:0.06}),
        path('M 179 194 L 245 177 L 188 249 L 158 254 Z M 593 175 L 668 169 L 606 232 L 566 236 Z','#afc6ce',{opacity:0.075}),
        path('M 14 306 L 43 281 L 43 286 L 13 311 Z M 53 273 L 120 208 L 137 204 L 54 284 Z M 706 185 L 716 200 L 745 262 L 735 254 Z','#cddfe9',{opacity:0.085}),
        ink('M 11 187 L 29 184 M 60 214 L 60 254 M 68 220 L 68 230 M 171 170 L 176 148 M 750 197 L 747 186 M 712 261 L 711 226 M 605 118 L 613 101 M 104 126 Q 119 110 139 96 M 608 37 L 638 52','#d4e4eb',1.2,0.33),
      ], { details: [grain('glass',0,0,768,432,['#b1d3d9','#3b3e60'],1500,[0.32,1.3],[0.07,0.21])] }),
      layer('crystals',frostFans(),{role:'frost'}),
      layer('panels', [
        ...rails.map(d => ink(d,'#526575',3.3)),
        ...rails.map(d => ink(d,'#a1aeb5',0.95,0.51)),
        ...ribs.map(d => ink(d,'#2b3d51',13)),
        ...ribs.map(d => ink(d,'#63798a',7)),
        ...ribs.map(d => ink(d,'#a4b9c3',1.25,0.7)),
        path('M -4 306 L 145 295 L 145 297 L -4 308 Z M 591 302 L 692 305 L 692 307 L 591 304 Z','#a6b9c3',{opacity:0.3}),
        ink('M 29 340 L 29 350 Q 29 355 35 355 H 60 Q 66 355 66 348 V 338 M 674 327 V 338 Q 676 344 690 343 H 702 Q 710 341 711 337 V 327','#17293c',2.4,0.7),
        path('M 0 340 L 768 326 V 432 H 0 Z','@shade'),
        ink('M 0 340 L 768 326','#9faeb5',2,0.55),
        ink('M 0 356 L 151 352 M 633 344 L 768 342','#748596',1.1,0.35),
        ...[[45,305],[45,334],[151,286],[151,331],[693,298],[693,326],[759,305],[759,325]].flatMap(([x,y])=>[
          circle(x+1,y+1,3.8,'#2e3e52'),circle(x+0.65,y+0.35,2.4,'#728795'),circle(x,y-0.65,0.7,'#acbac4'),
        ]),
        path('M 0 386 L 768 374 V 432 H 0 Z','@floor'),
        ink('M 0 386 L 768 374 M 0 419 Q 239 411 433 411 L 768 410','#617483',1,0.29),
        ink('M 75 419 L 117 386 M 332 413 L 348 381 M 428 431 L 428 411 M 13 431 L 30 419 M 218 431 L 227 414','#111f32',1.45,0.58),
        ink('M 16 402 L 127 399 M 325 398 L 390 396 M 345 425 L 424 424 M 83 430 L 132 427','#748593',0.8,0.25),
        rect(0,0,768,432,'@vignette'),
      ]),
    ],
  };
}

export function borders() {
  return {
    paints:{
      coldLeaf:linear(14,329,75,431,[[0,'#41596a'],[0.58,'#283e51'],[1,'#18273c']]),
    },
    layers:[
      layer('lowLeaves',[
        ink('M 45 434 Q 44 380 5 345 M 46 434 Q 63 397 104 375 M 36 432 Q 36 398 1 381','#344d5f',3),
        path('M 27 380 Q 4 371 -8 352 L -7 332 Q 15 336 22 357 Z M 30 404 Q 8 402 -6 385 L -5 369 Q 18 372 30 404 Z M 56 410 Q 58 392 72 382 Q 87 372 104 375 Q 91 384 81 396 Q 70 407 56 410 Z M 53 425 Q 64 411 91 411 Q 81 428 53 426 Z','@coldLeaf',{stroke:'#233348',strokeWidth:1.75}),
        ink('M -3 343 Q 13 357 25 376 M 59 408 Q 75 391 96 378 M 0 380 Q 15 388 22 397','#68838b',1.3,0.59),
        path('M 764 432 L 766 381 Q 757 365 750 349 Q 741 339 740 321 Q 759 326 767 342 Q 767 328 771 313 L 779 432 Z','@coldLeaf',{stroke:'#263548',strokeWidth:2}),
        path('M 770 400 Q 746 382 728 383 Q 713 378 709 366 Q 730 365 746 375 Q 760 379 772 392 Z','@coldLeaf',{stroke:'#22344b',strokeWidth:1.7}),
        ink('M 717 370 Q 738 376 749 384 M 745 328 Q 756 340 763 353','#73939c',1.1,0.58),
      ]),
    ],
  };
}

export function workstation() {
  return {
    paints: {
      top: linear(0,365,0,397,[[0,'#647582'],[0.5,'#4d626f'],[1,'#344a58']]),
      front: linear(0,395,0,431,[[0,'#2b3d50'],[1,'#172639']]),
      clay: linear(492,0,569,18,[[0,'#503d50'],[0.23,'#785258'],[0.62,'#a57067'],[1,'#58434e']]),
    },
    layers: [
      layer('bench',[
        path('M 489 366 L 768 366 L 768 397 L 453 398 Z','@top',{stroke:'#263247',strokeWidth:2}),
        path('M 453 395 L 768 395 V 410 L 456 413 Z','@front'),
        ink('M 458 398 L 658 396 L 768 397','#819099',1.6,0.65),
        ink('M 484 382 Q 568 379 653 381 M 582 389 L 738 389 M 652 373 L 767 375','#98a8aa',0.8,0.3),
        ink('M 501 376 L 529 375 M 584 370 Q 604 369 623 371 M 646 386 Q 665 383 697 385 M 532 391 L 574 391 M 466 402 L 580 401 M 692 405 L 759 405','#a6b0ae',0.7,0.43),
        circle(477,404,2.0,'#151f32'),circle(476.5,403.5,0.82,'#a89688'),
        circle(690,402,2.1,'#1d293b'),circle(689.6,401.5,0.88,'#9b9090'),
        path('M 474 412 H 500 L 490 432 H 470 Z M 705 409 H 726 L 729 432 H 713 Z','#233246'),
        ellipse(538,382,57,8,'#1a2a3e',0.49),
      ]),
      layer('pot',[
        path('M 497 343 L 568 343 L 558 374 Q 556 381 535 381 Q 514 381 507 375 Z','@clay',{stroke:'#323143',strokeWidth:2.5}),
        ink('M 508 361 L 513 372 Q 522 379 539 377','#d1a291',1.1,0.52),
        ink('M 515 362 Q 533 367 555 362 M 519 371 Q 540 374 553 370','#d49889',0.82,0.4),
        path('M 494 341 Q 495 331 532 330 Q 569 329 572 340 L 570 350 Q 535 358 496 350 Z','@clay',{stroke:'#333346',strokeWidth:2}),
        ellipse(533,339,36,7,'#382f3e'),
        ellipse(533,340,29,4.2,'#483941'),
        ink('M 497 344 Q 526 352 564 345','#c29383',1.4,0.74),
      ]),
    ],
  };
}

export function flower() {
  return {
    paints: {
      petal: linear(-15,-16,11,20,[[0,'#d7e8ff'],[0.22,'#95bef6'],[0.56,'#5e78ce'],[0.78,'#4850a3'],[1,'#39357e']]),
      under: linear(0,-11,0,21,[[0,'#657fd1'],[1,'#353375']]),
      leaf: linear(500,288,541,332,[[0,'#8eacac'],[0.56,'#607e84'],[1,'#3f5b69']]),
      litPetal: radial(-13,-10,28,[[0,'#ffdea8',0.63],[0.44,'#ffd9a8',0.32],[1,'#edc0b9',0]]),
    },
    layers: [
      layer('stalk',[
        ink('M 534 340 C 534 320 548 289 537 265 Q 531 253 517 257 Q 509 259 506 268','#273f54',7),
        ink('M 534 339 C 535 321 546 289 536 266 Q 530 255 518 258 Q 511 260 506 268','#80a39d',3.3),
        ink('M 534 332 Q 541 308 540 289 M 532 265 Q 525 254 515 260','#bed0c4',0.95),
        path('M 537 317 C 531 298 516 299 502 290 C 503 307 517 323 537 321 Z','@leaf',{stroke:'#2d4d60',strokeWidth:1.55}),
        path('M 541 312 C 542 295 558 287 576 285 C 572 304 556 310 541 315 Z','@leaf',{stroke:'#2d4d60',strokeWidth:1.55}),
        ink('M 505 294 Q 516 305 533 318 M 543 311 Q 556 297 570 289','#bfd2c5',1.05,0.85),
        ink('M 509 298 L 512 303 L 519 304 M 515 304 L 519 309 L 526 310 M 549 305 L 550 299 L 558 299 M 558 297 L 561 291','#b4c7c5',0.82,0.69),
        ink('M 501 291 L 504 296 L 509 296 M 572 286 L 575 285 L 574 289 M 535 276 L 538 276 M 537 281 L 540 280','#d5e1dc',0.85,0.82),
        circle(552,295,0.72,'#e1e9df'),circle(518,306,0.65,'#d7e2db'),circle(523,311,0.63,'#e4e6e2'),
      ]),
      layer('corolla',[
        path('M -1 -4 C 10 -16 21 -10 24 -5 Q 26 6 13 12 Q 13 23 3 26 Q -5 26 -11 17 Q -22 22 -28 12 Q -33 4 -24 -2 Q -14 -9 -1 -4 Z','@under',{stroke:'#272f61',strokeWidth:1.8}),
        path('M 2 -4 C 14 -14 24 -11 27 -3 Q 29 6 15 11 Q 9 11 0 3 Z','@petal',{stroke:'#45539e',strokeWidth:1.2}),
        path('M 1 1 C 13 0 17 10 14 20 Q 12 27 5 31 Q 1 29 -3 25 Q -9 19 -8 7 Z','@petal',{stroke:'#45469c',strokeWidth:1.2}),
        path('M -5 1 C -13 -10 -27 -7 -31 1 Q -37 11 -25 17 Q -13 21 -5 10 Z','@petal',{stroke:'#424f9c',strokeWidth:1.4}),
        path('M -1 -4 C -5 -12 -15 -15 -21 -7 Q -25 3 -13 10 Q -4 15 1 9 Q 4 4 -1 -4 Z','@petal',{stroke:'#5366af',strokeWidth:1.2}),
        path('M -9 0 C -7 -5 0 -7 5 -4 Q 10 0 6 4 Q 0 11 -7 7 Z','#243765'),
        ink('M -3 -12 Q 0 -3 8 -6 M -6 -11 Q -14 -8 -16 -12','#c5d6d3',1.1),
        ink('M -24 -1 Q -30 2 -29 8 M -18 -9 Q -15 -12 -11 -11 M 11 -9 Q 19 -11 23 -6','#d9e5ff',1.4,0.78),
        brush('#a8b7ef',[[2,6,0],[6,12,0.7],[8,19,1.3],[6,26,0]],0.83),
        ink('M 0 9 Q 2 17 4 22 M -12 7 Q -18 13 -25 12 M 9 2 Q 16 1 21 -3','#a6b0e9',0.8,0.69),
        brush('#c5d8ff',[[-29,11,0],[-24,14,1.25],[-18,14,0.70],[-13,11,0]],0.73),
        brush('#353e93',[[6,7,0],[4,13,0.88],[3,18,0.7],[1,21,0]],0.55),
        ink('M -18 -8 L -18 -10 M -13 -10 L -10 -9 M 19 -9 L 21 -10 M 24 -7 L 25 -8','#e3edff',0.75,0.89),
        ink('M -6 0 Q -1 4 4 1','#8c8bc0',1.15,0.8),
        circle(-5,0,1.38,'#b4bae1'),circle(-2,2,0.83,'#d8d2ea'),circle(1,2,1.06,'#d7cfeb'),circle(4,0,0.94,'#b9beeb'),
      ], { transform: { x: 506, y: 274, rotation: 18 }, role: 'petals' }),
      layer('petalRim',[
        path('M -30 1 Q -27 -6 -21 -4 Q -18 -14 -10 -12 Q -2 -12 0 -5 Q 11 -13 21 -10 Q 27 -9 27 -3 Q 28 3 19 8 Q 11 10 7 6 Q 1 10 -6 7 Q -11 18 -25 16 Q -34 12 -30 1 Z','@litPetal'),
        brush('#fff5d5',[[-31,7,0],[-29,3,1.9],[-25,-1,2.1],[-22,-2,0]],0.95),
        brush('#fff1cc',[[-21,-6,0],[-17,-10,2.05],[-12,-11,1.7],[-8,-10,0]],0.93),
        brush('#ffe4b1',[[9,-7,0],[15,-10,1.4],[20,-9,1.45],[24,-6,0]],0.89),
        circle(-5,0,1.05,'#ffd488'),circle(-2,2,0.73,'#ffe8b6'),circle(4,0,0.76,'#ffd496'),
      ],{parent:'corolla',transform:{opacity:0},role:'petals'}),
    ],
  };
}

export function mechanism() {
  return {
    paints: {
      brass: linear(-21,0,21,7,[[0,'#5e4948'],[0.17,'#ac7953'],[0.29,'#e9b875'],[0.42,'#fff0b8'],[0.52,'#d5a467'],[0.64,'#96704f'],[0.85,'#dcac72'],[1,'#6a5050']]),
      rod:linear(-4,0,4,0,[[0,'#75564e'],[0.29,'#dfad70'],[0.46,'#ffdea0'],[0.65,'#bf8c5a'],[1,'#987150']]),
    },
    layers: [
      layer('rod',[
        path('M -4 -238 H 4 L 4 -22 L 9 -15 L 7 -10 H -8 L -9 -15 L -4 -22 Z','@rod',{stroke:'#2c2d42',strokeWidth:2}),
        ink('M -1 -170 V -123 M -1 -105 V -23 L -5 -16','#fff1b7',0.9,0.70),
        rect(-3,-111,6,6,'#a1856e',0.5),
        rect(-3,-113,6,2,'#e5bf8d',0.4),
      ]),
      layer('handle',[
        ink('M -14 0 Q -19 0 -19 -6 L -18 -11 Q -17 -16 -12 -16 H 12 Q 17 -16 18 -11 L 19 -6 Q 19 0 14 0 Z','#2a293c',7.4),
        ink('M -14 0 Q -19 0 -19 -6 L -18 -11 Q -17 -16 -12 -16 H 12 Q 17 -16 18 -11 L 19 -6 Q 19 0 14 0 Z','@brass',4.7),
        rect(-15,-3,30,6,'@brass',2),
        ink('M -15 -11 Q -14 -15 -10 -15 H 8 M 11 -16 Q 15 -16 16 -13 M -12 -1 H 9','#fff0bc',1.25,0.92),
        ink('M -18 -3 Q -18 1 -13 1 H 12','#8d583f',1.3,0.91),
        circle(15,-13,1.27,'#fff2c7',0.96),
      ]),
    ],
    anchors: { handle: { layer: 'handle', x: 0, y: 0 } },
  };
}

export function ceiling(handleDx, handleDy) {
  const lidDrawings = [
    [
      path('M 467 18 L 582 30 L 641 69 L 513 58 Z','@lid',{stroke:'#2b384b',strokeWidth:2.4}),
      path('M 513 58 L 641 69 L 636 75 L 509 63 Z','#344153'),
      ink('M 470 19 L 580 31 L 629 65 M 513 57 L 638 68','#a4b5bc',1.45,0.8),
      ink('M 494 33 L 601 46 M 503 44 L 617 56','#9babb4',1.05,0.54),
      circle(516,60,1.6,'#b4b4aa'),circle(631,71,1.5,'#b4b4aa'),
    ],
    [
      path('M 467 18 L 560 -9 L 610 21 L 513 58 Z','@lid',{stroke:'#2b384b',strokeWidth:2.4}),
      path('M 513 58 L 610 21 L 611 26 L 509 63 Z','#344153'),
      ink('M 470 19 L 560 -7 L 600 19 M 513 57 L 608 21','#a4b5bc',1.45,0.8),
      ink('M 480 30 L 571 3 M 498 44 L 594 12','#9babb4',1.05,0.54),
      circle(516,60,1.6,'#b4b4aa'),circle(604,25,1.5,'#b4b4aa'),
    ],
  ];
  return {
    paints: {
      slit: linear(0,21,0,73,[[0,'#ffe4a3'],[0.64,'#ffecb7'],[1,'#e9a372']]),
      lid: linear(0,21,0,89,[[0,'#6c7889'],[0.5,'#465968'],[1,'#25364b']]),
    },
    layers: [
      layer('frame',[
        path('M 457 12 L 583 24 L 653 78 L 511 63 Z','#213448',{stroke:'#14283e',strokeWidth:3}),
        path('M 472 19 L 579 31 L 635 69 L 516 57 Z','#33435b'),
        ink('M 459 13 L 581 26 L 650 77 L 513 62 Z','#a1b0b8',1.7,0.59),
        ink('M 461 13 Q '+(441+handleDx*0.53)+' 32 '+(422+handleDx)+' '+(61+handleDy*0.22)+
          ' M 466 16 Q '+(445+handleDx*0.53)+' 33 '+(424+handleDx)+' '+(62+handleDy*0.22),'#2b3b50',4),
      ]),
      layer('aperture',[path('M 474 20 L 580 32 L 635 68 L 516 57 Z','@slit')],{transform:{opacity:0}}),
      layer('lid',lidDrawings[0],{drawings:{raised:{shapes:lidDrawings[1]}}}),
      layer('hinges',[
        path('M 461 19 L 471 16 L 477 22 L 467 26 Z M 499 54 L 510 51 L 518 58 L 508 62 Z','#655257',{stroke:'#2a3045',strokeWidth:1.55}),
        ink('M 463 20 L 471 18 M 502 55 L 510 53','#c4a684',1.5,0.9),
      ]),
      layer('guide',[
        path('M 414 -14 H 430 L 428 54 L 414 55 Z','#394c61',{stroke:'#293c51',strokeWidth:2}),
        ink('M 416 -8 L 416 46','#697f90',1.2,0.84),
        ink('M 426 -5 Q 429 19 425 53','#253449',1.4),
        path('M 402 52 L 437 55 L 437 73 L 415 72 L 400 65 Z','#35485a',{stroke:'#28374c',strokeWidth:2}),
        ink('M 404 53 L 434 56 L 433 68','#a0a9ad',1.3,0.82),
        circle(407,58,2,'#9b8b7b'), circle(430,60,1.7,'#b7a18d'),
      ]),
    ],
  };
}
