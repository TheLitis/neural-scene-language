import { layer, path, line, ellipse } from './draw.mjs';

const arms = {
  fold:[
    'M 369 285 C 386 291 406 318 421 335 Q 446 342 485 335 L 493 352 Q 454 366 417 361 Q 389 355 350 317 Q 337 298 369 285 Z',
    'M 481 338 Q 488 331 500 333 L 518 326 Q 526 325 523 331 L 511 338 L 522 337 Q 528 339 523 343 L 508 351 Q 497 357 484 352 Z',
    'M 359 298 Q 383 307 411 342 Q 429 354 475 345',
  ],
  press:[
    'M 372 284 C 384 292 405 320 423 339 Q 451 344 485 338 L 492 354 Q 453 363 416 365 Q 388 354 351 319 Q 340 297 372 284 Z',
    'M 481 340 Q 489 331 501 336 L 518 334 Q 523 333 524 337 L 512 342 L 523 341 Q 529 343 522 346 L 507 354 Q 498 357 484 354 Z',
    'M 357 299 Q 383 308 411 347 Q 429 353 475 347',
  ],
  flinch:[
    'M 365 279 C 387 285 399 312 417 330 Q 441 340 461 322 L 468 335 Q 446 356 411 355 Q 380 342 345 312 Q 332 290 365 279 Z',
    'M 459 324 Q 457 314 466 305 L 472 292 Q 477 288 477 296 L 474 309 L 483 298 Q 488 297 486 304 L 479 321 Q 474 334 465 335 Z',
    'M 353 293 Q 374 297 406 336 Q 424 347 456 337',
  ],
  brace:[
    'M 415 286 C 425 295 429 320 435 347 Q 449 356 473 359 L 472 374 Q 437 383 415 367 Q 402 350 392 312 Q 389 295 415 286 Z',
    'M 469 360 Q 474 354 481 360 L 493 363 Q 500 364 500 369 L 488 369 L 497 371 Q 502 374 496 376 L 481 375 Q 475 376 469 374 Z',
    'M 405 299 Q 409 333 423 358 Q 437 368 463 365',
  ],
  settle:[
    'M 416 300 C 426 308 427 338 435 351 Q 449 361 468 361 L 468 375 Q 438 382 418 368 Q 405 355 394 322 Q 392 304 416 300 Z',
    'M 464 362 Q 469 355 478 361 L 487 365 Q 493 365 494 369 L 483 370 L 491 372 Q 495 375 489 377 L 478 375 Q 471 377 464 375 Z',
    'M 406 311 Q 409 343 426 360 Q 440 371 460 367',
  ],
};
const farShapes = ([sleeve, hand, seam]) => [
  path(sleeve,'#a96550',{stroke:'#6f4647',strokeWidth:1.75}),
  path(hand,'#cf8c71',{stroke:'#995a56',strokeWidth:1.1}),
  line(seam,'#e6a674',1.8,.74),
];
export const supportArm = {layers:[layer('sleeve',farShapes(arms.fold),{
  drawingInterpolation:'morph',
  drawings:Object.fromEntries(Object.entries(arms).slice(1).map(([id,geometry])=>[id,{shapes:farShapes(geometry)}])),
})]};

export const breeze = {layers:[layer('strokes',[
  path('M -89 2 Q -39 -16 37 -9 Q 73 -6 106 -19 Q 72 2 34 -4 Q -34 -13 -89 2 Z','#f6dfbb',{opacity:.66}),
  path('M -57 17 Q 1 1 44 12 Q 62 16 84 7 Q 64 21 41 16 Q 5 8 -57 17 Z','#eadcc8',{opacity:.47}),
  path('M -24 -20 Q 11 -32 51 -24 Q 17 -26 -24 -20 Z','#f9dbc2',{opacity:.63}),
])]};
export const scraps = [
  {layers:[layer('paper',[
    path('M -15 -3 L 1 -8 L 15 0 L 11 8 L -2 6 Z','#f2ca9d'),
    path('M -15 -3 L 3 2 L 15 0 L 1 -8 Z','#ffe0ac'),
    line('M 3 2 L 11 8','#ad806c',1),
  ])]},
  {layers:[layer('paper',[
    path('M -13 -8 L 12 -5 L 7 9 L -2 1 Z','#d38b83'),
    path('M -13 -8 L 12 -5 L -2 1 Z','#f2ad92'),
  ])]},
  {layers:[layer('paper',[
    path('M -14 2 L 2 -7 L 11 -1 L 4 5 L -3 8 Z','#9ab8b2'),
    path('M -14 2 L 2 -7 L 4 5 Z','#c3d6c3'),
  ])]},
];
export const paperShadow = {layers:[layer('shadow',[
  ellipse(0,0,81,8,'#412f40',{opacity:.12}),
  ellipse(0,0,67,5,'#412f40',{opacity:.18}),
])]};
export const motes = {layers:[layer('dust',[
  ...[[0,0,2],[22,32,1.9],[56,5,1.2],[77,-36,1.5],[149,-27,1.7],[158,16,1.15],
    [200,9,1.5],[209,-34,1.95],[264,-51,1.2],[271,21,1.8],[301,-20,1.1]].map(([x,y,r])=>
    ellipse(x,y,r,r*.75,'#ffe1a3',{opacity:.61})),
])]};
