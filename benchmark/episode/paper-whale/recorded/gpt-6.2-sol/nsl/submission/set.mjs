import { layer, rect, path, line, dot, ellipse, gradient, grain } from './draw.mjs';

const wall = 'M -38 -37 H 999 V 575 H -38 Z';
const opening = 'M 628 105 L 864 95 L 864 339 L 628 339 Z';
const deskTop = 'M 218 350 L 702 346 L 782 417 L 92 430 Z';

const exterior = [
  path(opening,'@sky'),
  dot(803,143,23,'#f4dda9',{opacity:.14}),
  dot(803,143,17,'#fde9bd',{opacity:.18}),
  dot(803,143,12,'#ffe9bd'),
  path('M 620 174 Q 657 165 686 171 T 742 172 Q 720 177 697 179 T 620 183 Z','#e0ada2',{opacity:.56}),
  path('M 740 192 Q 781 187 814 191 T 873 188 L 873 193 Q 828 203 789 197 T 740 195 Z','#ffc8ad',{opacity:.38}),
  path('M 625 239 L 666 217 L 690 224 L 718 206 L 757 224 L 802 204 L 827 218 L 872 210 V 348 H 620 Z','#6f929a'),
  path('M 621 251 L 674 241 L 717 259 L 756 246 L 795 246 L 841 226 L 875 231 V 348 H 620 Z','#4f7580'),
  path('M 622 280 L 657 266 L 687 269 L 727 282 L 754 275 L 803 289 L 842 266 L 868 267 V 345 H 619 Z','#466371'),
  path('M 630 332 V 308 L 652 289 L 675 307 V 337 H 696 V 317 L 717 301 L 742 314 V 338 H 753 L 754 302 L 776 283 L 799 300 V 338 H 824 L 824 317 L 849 299 L 870 313 V 344 H 630 Z','#384f60'),
  path('M 641 315 h 5 v 7 h -5 Z M 660 315 h 5 v 7 h -5 Z M 712 322 h 5 v 6 h -5 Z M 772 307 h 6 v 7 h -6 Z M 844 320 h 4 v 6 h -4 Z','#d7a47f',{opacity:.8}),
  line('M 646 203 q 4 -3 8 0 q 4 -4 8 -2 M 669 194 q 3 -2 6 0 q 3 -3 7 -2','#575e72',1.2,.72),
];

const windowFrame = [
  path('M 596 80 L 890 68 L 893 354 L 596 366 Z M 628 105 L 628 339 L 864 339 L 864 95 Z',
    '#262936',{fillRule:'evenodd'}),
  path('M 602 82 L 885 72 L 891 83 L 613 96 L 613 350 L 601 355 Z','@trim'),
  path('M 614 97 L 873 86 L 873 96 L 628 106 L 628 339 L 615 347 Z','#a38273'),
  path('M 866 97 L 883 84 L 887 350 L 865 341 Z','#63525a'),
  path('M 610 344 L 870 335 L 897 349 L 922 353 L 918 366 L 591 371 L 581 360 Z','#b78d74'),
  path('M 582 360 L 917 353 L 918 366 L 591 372 Z','#6b5053'),
  line('M 590 359 L 901 351 M 605 85 L 882 73','#dcb293',1.8,.85),
  // Both casements are swung out, leaving the center of the opening clear.
  path('M 628 106 L 583 126 L 582 311 L 629 339 L 624 327 L 590 306 L 592 132 L 625 118 Z','#b38b7b'),
  path('M 592 132 L 625 118 L 624 327 L 590 306 Z','#91a3ae',{opacity:.19}),
  line('M 588 221 L 626 222 M 591 132 L 590 304','#dac2ab',2,.8),
  path('M 865 96 L 911 120 L 918 308 L 865 339 L 869 326 L 908 302 L 903 128 L 868 108 Z','#b89385'),
  path('M 868 108 L 903 128 L 908 302 L 869 326 Z','#93b3bd',{opacity:.22}),
  line('M 868 218 L 905 216 M 910 123 L 916 305','#e5c4a4',2,.8),
  line('M 636 300 L 636 312 M 638 303 L 643 301 M 855 171 L 855 185','#dec19f',2.4,.78),
];

const roof = [
  path('M -38 -37 H 678 L 530 64 L 62 321 L -38 358 Z','#282631'),
  path('M 19 201 L 467 -25 L 487 -19 L 1 257 L -22 260 Z','#3a2f3b'),
  path('M -20 324 L 577 -14 L 625 -14 L 7 367 L -20 373 Z','@beam'),
  path('M -13 345 L 602 -14 L 619 -14 L -11 365 Z','#292937'),
  line('M -16 336 L 582 -11 M 43 314 L 193 225 M 353 132 L 523 33',
    '#b28171',2.4,.53),
  path('M -13 206 L 52 172 L 54 575 H 9 L -8 477 Z','#322c38'),
  path('M 17 197 L 29 190 L 35 575 H 22 Z','#674c53'),
  path('M 535 67 L 573 45 L 1010 42 V 67 L 561 82 Z','#3a303c'),
  line('M 558 74 L 992 61','#947165',1,.42),
];
const pegboard = [
  path('M 103 236 L 282 221 L 289 286 L 103 297 Z','#865b52'),
  path('M 103 236 L 282 221 L 284 232 L 103 247 Z','#ab7863'),
  line('M 112 262 L 276 248 M 111 282 L 278 268','#b48068',1,.52),
  ...[116,155,194,233,272].map((x,i)=>dot(x,250-i*2.7,3.8,'#ce9e7a')),
  // Bent awl, tailor's scissors and folded paper templates.
  path('M 130 256 L 138 299 L 134 306 L 129 302 L 124 257 Z','#503941'),
  path('M 133 287 L 140 287 L 145 315 L 140 320 L 135 318 Z','#c68763'),
  line('M 172 273 L 192 306 L 167 284 M 173 280 L 159 311','#c7aa91',2.7),
  ellipse(165,272,5,7,'none',{stroke:'#d29373',strokeWidth:3}),
  ellipse(178,270,5,7,'none',{stroke:'#d29373',strokeWidth:3}),
  path('M 216 242 L 239 231 L 263 267 L 225 280 Z','#dfb28b'),
  path('M 220 252 L 252 245 L 264 277 L 235 287 Z','#acaaa0'),
  line('M 226 257 L 251 252 L 257 273 L 234 282 Z M 237 255 L 245 277','#626a72',.85),
  dot(233,246,2.4,'#e5b68b'),
  path('M 255 245 L 277 241 L 280 269 L 262 270 Z','#b17b73'),
  dot(271,245,2,'#dab083'),
  path('M 87 312 L 291 296 L 318 303 L 314 317 L 94 331 Z','#58404a'),
  path('M 87 312 L 289 295 L 316 301 L 315 306 L 92 323 Z','#9c6d5f'),
  path('M 107 327 L 114 327 L 118 352 L 108 358 Z M 279 317 L 287 317 L 290 342 L 281 349 Z','#493641'),
];

const floor = [
  path('M -30 410 L 997 389 V 585 H -30 Z','@floor'),
  path('M -30 424 L 994 398 L 994 411 L -30 451 Z','#493a46'),
  line('M 16 548 L 304 427 M 237 575 L 483 421 M 510 577 L 643 414 M 767 571 L 789 410 M 960 539 L 915 408','#67505a',2,.48),
  path('M 862 425 L 954 417 L 972 473 L 886 485 Z','#443644'),
  path('M 889 433 L 940 428 L 949 462 L 898 470 Z','#654953'),
  path('M 822 430 L 932 422 L 962 478 L 848 490 Z','#684a4f'),
  path('M 821 426 L 934 416 L 950 430 L 831 443 Z','#98685b'),
  path('M 833 444 L 846 443 L 871 489 L 855 490 Z','#966f60'),
  path('M 919 434 L 930 433 L 956 478 L 946 479 Z','#9d7462'),
  line('M 845 453 L 948 444 M 850 470 L 954 459','#322c3a',1.7,.58),
];

export const room = {
  paints:{
    wall:gradient('#463843','#67606a',true),
    floor:gradient('#51424e','#282b38'),
    sky:gradient('#5495ad','#edbba2'),
    trim:gradient('#977065','#5c484f',true),
    beam:gradient('#705051','#47343f'),
    afternoon:{type:'radial',cx:'48%',cy:'46%',r:'58%',stops:[
      {offset:0,color:'#e6ab8e',opacity:.23},{offset:1,color:'#f0b495',opacity:0}]},
    corners:{type:'radial',cx:'62%',cy:'48%',r:'69%',stops:[
      {offset:.42,color:'#192333',opacity:0},{offset:1,color:'#171827',opacity:.54}]},
  },
  layers:[
    layer('plaster',[path(wall,'@wall'),rect(70,13,860,493,'@afternoon'),
      path('M 629 342 L 513 508 L 354 464 L 629 232 Z','#e7c7ae',{opacity:.09}),
      ...[342,402,463,524,565,927].map((x,i)=>line('M '+x+' '+(95+i*7)+' L '+(x+2)+' 403','#352f3f',1.35,.27)),
      line('M 312 174 L 590 151 M 295 243 L 573 217 M 54 374 L 593 341','#c09a8d',1.15,.18),
    ],{details:[grain('limewash',690,-15,-15,985,560,['#f2c7a8','#222333'],[.075,.18],[1,4.1])]}),
    layer('exterior',exterior,{clip:{type:'path',d:opening},
      details:[grain('evening sky',165,629,100,235,240,['#ffe0b6','#466e8b'],[.09,.21],[.7,2.7])]}),
    layer('casements',windowFrame),
    layer('rafters',roof),
    layer('tools',pegboard),
    layer('floor',floor),
    layer('shade',[rect(-30,-30,1020,600,'@corners')]),
  ],
};

const lamp = [
  ellipse(213,389,60,8,'#4e3b46',{opacity:.36}),
  path('M 174 386 Q 174 375 197 372 Q 224 372 228 385 L 225 391 H 180 Z','#513b42'),
  ellipse(201,382,24,7,'#ad7662'),
  line('M 199 380 Q 207 359 199 339 L 179 292 Q 174 279 185 265 L 215 235',
    '#493640',10),
  line('M 198 377 Q 205 357 197 338 L 177 292 Q 173 281 186 267 L 216 236',
    '#ba855e',4.5),
  dot(216,236,8,'#9b6754'),
  dot(218,235,3.4,'#edb580'),
  path('M 207 240 Q 204 225 223 218 Q 249 211 260 231 L 277 264 Q 246 288 207 282 Z','@shade'),
  path('M 215 246 Q 219 230 230 226 Q 233 224 241 225 L 258 265 L 226 279 Z','#d69966'),
  path('M 207 282 Q 232 261 277 264 Q 262 283 229 288 Q 215 288 207 282 Z','#f5c082'),
  path('M 232 275 Q 242 257 255 271 Q 250 280 234 282 Z','#ffdc9d'),
  line('M 210 281 Q 237 265 274 265','#ffe3a2',2.4),
];
const tools = [
  // A jar of brushes and spooled red paper give the bench a working edge.
  ellipse(283,383,30,5,'#433844',{opacity:.43}),
  path('M 265 350 L 267 379 Q 282 390 300 380 L 305 350 Z','#698189'),
  path('M 272 355 L 275 379 Q 279 382 285 382 L 283 356 Z','#a09888'),
  ellipse(285,350,20,6,'#465961',{stroke:'#a4a89a',strokeWidth:1.9}),
  line('M 276 353 L 268 317 M 285 351 L 286 309 M 294 352 L 306 323 M 287 350 L 297 315','#d19a68',3.3),
  path('M 265 322 Q 259 313 265 307 Q 272 308 271 320 Z M 283 316 Q 278 306 287 299 Q 294 307 289 316 Z M 296 320 Q 292 313 301 307 Q 306 311 300 319 Z','#473e4a'),
  path('M 308 395 L 374 379 L 439 396 L 368 417 Z','#695660'),
  path('M 307 392 L 375 373 L 438 391 L 369 412 Z','#d6ae88'),
  path('M 313 388 L 375 372 L 431 388 L 366 405 Z','#f0c99a'),
  line('M 322 390 L 371 378 L 411 390 L 367 399 Z M 343 385 L 390 395 M 374 379 L 367 400','#a17871',1,.78),
  path('M 110 414 L 145 396 L 173 404 L 145 417 Z','#6c8082'),
  path('M 139 422 L 171 410 L 187 418 L 172 421 L 168 428 Z','#bd745f'),
  path('M 215 400 L 241 394 L 262 402 L 239 408 Z','#dbab85'),
  ellipse(628,393,30,5,'#4f3d48',{opacity:.33}),
  path('M 618 365 L 618 386 Q 631 393 645 385 L 646 366 Z','#99626c'),
  path('M 620 370 Q 632 377 645 369 L 645 382 Q 632 387 620 382 Z','#b85c63'),
  ellipse(632,365,14,4.8,'#dca187'),
  dot(633,365,3,'#765765'),
  line('M 646 381 Q 665 387 660 397 Q 649 408 674 408 Q 687 407 693 402','#b75d66',2.5),
  path('M 679 390 L 705 391 L 725 404 L 708 405 L 705 400 L 690 400 Z','#83a1a0'),
  path('M 689 371 L 704 372 L 713 385 L 691 378 Z','#ba806e'),
];

export const desk = {
  paints:{
    top:gradient('#b17e65','#6e5053',true),
    face:gradient('#75504d','#483441'),
    shade:gradient('#ad7460','#694853',true),
    pool:{type:'radial',cx:'32%',cy:'47%',r:'63%',stops:[
      {offset:0,color:'#ffca8d',opacity:.69},{offset:.56,color:'#eabd87',opacity:.27},
      {offset:1,color:'#f3b180',opacity:0}]},
  },
  layers:[
    layer('underneath',[
      path('M 92 431 L 773 418 L 762 448 L 100 461 Z','@face'),
      path('M 113 447 L 151 448 L 131 567 H 91 Z M 707 436 L 747 432 L 781 567 H 743 Z','#493744'),
      path('M 114 453 L 126 451 L 110 562 L 99 560 Z M 711 447 L 721 445 L 759 563 L 749 563 Z','#866258'),
      path('M 137 507 L 747 488 L 752 507 L 133 532 Z','#463744'),
      path('M 145 511 L 742 493 L 747 499 L 143 519 Z','#77555a'),
      line('M 106 451 L 760 437 M 119 458 L 759 445','#ba7f65',1.3,.52),
      ...[120,238,371,504,640,747].map((x,i)=>dot(x,442-i*1.6,2.6,'#483642')),
    ]),
    layer('worktop',[
      path(deskTop,'@top'),
      rect(121,345,606,88,'@pool'),
      path('M 623 348 L 698 346 L 775 415 L 628 419 L 496 360 Z','#bab5a6',{opacity:.21}),
      line('M 195 363 L 721 363 M 160 379 L 748 378 M 122 402 L 771 399','#533c48',1.5,.58),
      line('M 131 398 Q 195 394 227 396 T 321 391 M 440 371 Q 470 365 540 368 M 563 404 Q 623 401 654 406',
        '#f3bd8f',1.4,.52),
      line('M 96 427 L 779 415','#edab7c',2.5,.81),
      line('M 462 399 L 480 395 M 459 403 L 472 400 M 547 366 L 571 366 M 619 412 L 650 409','#f0c09a',1,.55),
    ],{clip:{type:'path',d:deskTop},
      details:[grain('oiled maple',430,92,346,688,86,['#ffe0aa','#432e3d'],[.08,.24],[.6,3.3])]}),
    layer('tools',tools),
    layer('lamp',lamp),
  ],
};
