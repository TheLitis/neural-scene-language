import { layer, ink, path } from '../production/art.mjs';

const dark = '#272e3d';
const pencil = '#30364a';
const marine = '#4f6477';
const blue = '#5c7487';
const sky = '#9b9e91';
const shade = '#35485f';
const wash = '#6f8490';
const skin = '#cf9a7f';
const skinShade = '#a87064';
const skinLight = '#edbb93';

const brush = (fill, commands, stroke, strokeWidth, opacity) => ({
  type: 'rigPath', commands, fill, stroke, strokeWidth, opacity,
  strokeLinecap: 'round', strokeLinejoin: 'round',
});
const line = (stroke, width, opacity, commands) => brush('none', commands, stroke, width, opacity);
const p = id => (x, y) => [id, x, y];
const M = point => ['M', point];
const L = point => ['L', point];
const Q = (point, end) => ['Q', point, end];
const C = (a, b, end) => ['C', a, b, end];
const Z = ['Z'];
const outline = (fill, ...d) => brush(fill, d, dark, 1.65);

function pants(far) {
  const thigh = p(far ? 'farThigh' : 'thigh');
  const shin = p(far ? 'farShin' : 'shin');
  const ankle = p(far ? 'farBoot' : 'nearBoot');
  const hipTop = far ? -10 : -17;
  const hipWidth = far ? 14 : 20;
  const outer = [
    M(thigh(hipWidth, -8)), C(thigh(hipWidth + 5, 2), thigh(21, 18), thigh(16, 33)),
    Q(shin(16, -5), shin(14, 8)), Q(shin(14, 20), ankle(9, -15)),
    Q(ankle(9, -8), ankle(6, -1)), Q(ankle(-4, 3), ankle(-15, -1)),
    C(ankle(-17, -11), shin(-10, 26), shin(-14, 11)),
    Q(shin(-13, 4), shin(-15, -4)), Q(thigh(-15, 22), thigh(-19, 9)),
    Q(thigh(-22, -3), thigh(-13, hipTop)), Q(thigh(2, hipTop - 5), thigh(hipWidth, -8)), Z,
  ];
  return [
    outline(far ? '#3d5164' : marine, ...outer),
    brush(far ? '#32445a' : shade, [
      M(thigh(-17, hipTop + 7)), C(thigh(-19, 7), thigh(-9, 17), thigh(-9, 30)),
      Q(shin(-10, 4), shin(-6, 15)), Q(shin(-7, 27), ankle(-6, -14)),
      L(ankle(-4, -2)), L(ankle(-14, -2)), C(ankle(-17, -15), shin(-10, 27), shin(-14, 11)),
      Q(shin(-13, 4), shin(-15, -4)), Q(thigh(-16, 18), thigh(-19, 6)),
      Q(thigh(-21, 0), thigh(-17, hipTop + 7)), Z,
    ]),
    brush(far ? '#596c76' : wash, [
      M(thigh(10, -5)), Q(thigh(hipWidth, 7), thigh(11, 26)), Q(shin(16, -5), shin(12, 6)),
      Q(shin(14, 22), ankle(8, -15)), L(ankle(4, -9)),
      Q(shin(7, 20), shin(5, 14)), Q(shin(9, 7), shin(4, 2)),
      Q(thigh(6, 29), thigh(7, 14)), Q(thigh(12, 2), thigh(10, -5)), Z,
    ]),
    brush(far ? '#344457' : '#405367', [
      M(thigh(-8, 25)), Q(shin(1, -6), shin(12, -4)), Q(shin(3, -1), shin(1, 4)),
      Q(shin(-4, 7), shin(-11, 8)), Q(shin(-5, 3), shin(-4, 1)), L(thigh(-8, 25)), Z,
    ]),
    line(far ? '#748388' : '#98a69e', 1.02, .72, [
      M(thigh(17, 0)), Q(thigh(19, 11), thigh(13, 23)), M(thigh(13, 26)),
      Q(shin(15, -4), shin(13, 5)), M(shin(12, 10)), Q(shin(12, 23), ankle(8, -16)),
    ]),
    line('#283748', 1.25, .65, [
      M(thigh(-11, 23)), Q(thigh(-10, 27), shin(-2, -7)), M(shin(-8, 12)),
      Q(shin(-4, 7), shin(10, 7)), M(shin(-7, 15)), Q(shin(2, 11), shin(5, 12)),
      M(ankle(-13, -7)), Q(ankle(-6, -11), ankle(9, -9)),
    ]),
    line('#9a9886', .77, .48, [
      M(thigh(6, 15)), L(thigh(9, 9)), M(thigh(8, 20)), L(thigh(11, 16)),
      M(shin(6, 14)), L(shin(10, 12)), M(shin(4, 18)), L(shin(7, 15)),
      M(ankle(-4, -8)), L(ankle(-3, -5)), M(ankle(1, -8)), L(ankle(2, -5)),
      M(ankle(4, -8)), L(ankle(5, -5)),
    ]),
  ];
}

function boot(far) {
  return [
    path('M-16 -5 Q-11 -7 -1 -6 L7 -4 Q12 0 17 2 Q26 2 28 7 L27 11 Q18 13 5 12 L-15 12 Q-20 11 -19 6Z',
      far ? '#4e4b54' : '#695955'),
    path('M-16 -4 Q-7 -9 8 -3 L17 2 Q24 2 27 5 Q15 5 10 7 Q2 5 -12 7Z',
      far ? '#665e61' : '#92796a'),
    path('M-19 7 Q-8 9 2 8 Q18 10 28 7 L27 11 Q23 13 9 13 L-16 12 Q-20 11 -19 7Z',
      far ? '#32343f' : '#3f3940'),
    ink('M-16-5Q-4-9 7-4Q12 0 17 2Q26 2 28 7L27 11Q18 14 5 12L-16 12Q-21 11 -19 6Z', dark, 1.5),
    ink('M-14 3 Q-4 .5 7 3 M9 5 Q18 3 24 5 M-12 9 L-7 9 M1 10 L9 10', '#ae9a83', .86, far ? .42 : .73),
    ink('M-2 -3 L6 -2 M2 -1 L10 0 M6 1 L13 2 M-14 -1 L-14 5', '#d2ad87', 1.13, far ? .55 : .8),
  ];
}

function workJacket() {
  const s = p('spine');
  const h = p('pelvis');
  const n = p('head');
  return [
    outline(marine,
      M(s(-2, -15)), Q(n(-7, -7), s(17, -12)), C(s(29, -9), s(32, -2), s(30, 12)),
      C(s(29, 21), s(24, 31), h(26, -17)), Q(h(25, -6), h(26, 3)),
      Q(h(23, 8), h(17, 8)), Q(h(9, 8), h(4, 11)), Q(h(-6, 12), h(-11, 8)),
      Q(h(-22, 12), h(-30, 5)), C(h(-31, -8), s(-28, 37), s(-27, 26)),
      C(s(-28, 16), s(-34, -1), s(-24, -9)),
      Q(s(-16, -14), s(-2, -15)), Z),
    brush(shade, [
      M(s(-23, -8)), C(s(-29, 10), s(-17, 26), h(-18, -12)),
      Q(h(-19, 2), h(-12, 8)), Q(h(-24, 10), h(-29, 4)),
      C(h(-30, -5), s(-27, 38), s(-27, 26)), C(s(-28, 15), s(-33, 1), s(-23, -8)), Z,
      M(s(7, 13)), Q(s(21, 19), s(14, 32)), C(h(10, -15), h(24, -6), h(21, 6)),
      L(h(8, 8)), Q(h(10, 3), h(1, -8)), Q(s(3, 30), s(7, 13)), Z,
    ]),
    brush(wash, [
      M(s(-20, -9)), Q(s(-9, -15), s(7, -11)), Q(s(18, -8), s(15, 0)),
      Q(s(3, 4), s(-4, 21)), Q(s(-10, 21), s(-14, 18)), C(s(-11, 8), s(-23, -1), s(-20, -9)), Z,
      M(s(25, 8)), Q(s(26, 19), s(19, 33)), Q(h(23, -9), h(25, 2)),
      L(h(19, 6)), Q(h(16, -12), s(18, 30)), L(s(25, 8)), Z,
      M(h(-17,-8)), Q(h(-6,-9), h(-4,-2)), L(h(4,9)), Q(h(-3,8), h(-9,5)), Z,
    ]),
    outline('#526a7c', M(s(-16, 24)), L(s(7, 26)), L(s(7, 44)), Q(s(3, 47), s(-6, 47)),
      Q(s(-14, 45), s(-16, 43)), Z),
    brush('#738694', [
      M(s(-16, 24)), Q(s(-6, 26), s(7, 26)), L(s(6, 31)), Q(s(-6, 33), s(-16, 29)), Z,
    ]),
    line('#a2a192', .91, .85, [
      M(s(-20, -8)), Q(s(-15, -12), s(-6, -11)), M(s(-21, -4)), Q(s(-25, 12), s(-20, 25)),
      M(s(-12, 34)), L(s(-12, 40)), M(s(-11, 42)), L(s(-5, 44)), M(s(-3, 44)), L(s(3, 43)),
      M(h(-26, 5)), Q(h(-22, 8), h(-14, 7)), M(h(4, 9)), Q(h(9, 7), h(14, 6)), M(h(16, 6)), L(h(21, 5)),
    ]),
    line('#293747', 1.08, .73, [
      M(s(-16, 13)), Q(s(-17, 15), s(-17, 24)),
      M(s(20, 34)), Q(h(19, -10), h(25, 3)), M(s(19, 37)), Q(h(13, -10), h(16, -5)),
      M(h(-20, -12)), Q(h(-14, -10), h(-10, -5)), M(h(-11, -7)), Q(h(-6, -7), h(-2, -3)),
      M(h(-7, 0)), Q(h(-3, 7), h(1, 10)), M(h(5, 9)), Q(h(10, 4), h(19, 5)),
      M(h(-12, 7)), Q(h(-15, 4), h(-19, 3)),
    ]),
    brush('#ac9780', [
      M(s(-4, 27)), Q(s(-2.2, 27), s(-2, 29)), Q(s(-2, 31), s(-4, 31)), Q(s(-6, 31), s(-6, 29)), Q(s(-6, 27), s(-4, 27)), Z,
      M(s(19, 32)), Q(s(21, 32), s(21, 34)), Q(s(20, 36), s(18, 36)), Q(s(17, 34), s(19, 32)), Z,
    ]),
    line('#7f999b', .73, .4, [
      M(s(-14, 4)), L(s(-8, 3)), M(s(-15, 6)), L(s(-11, 5)), M(s(-19, 33)), L(s(-17, 38)),
      M(s(-19, 39)), L(s(-16, 45)), M(s(-1, 22)), L(s(4, 22)), M(h(-23, 3)), L(h(-26, 4)),
      M(h(0, -6)), L(h(3, -5)), M(h(0, -3)), L(h(5, -2)), M(h(22, 5)), L(h(27, 4)),
      M(h(-12, -8)), Q(h(-8, -8), h(-6, -6)), M(h(-15, -3)), L(h(-10, -1)),
    ]),
  ];
}

function sleeve(far) {
  const upper = p(far ? 'farUpper' : 'upper');
  const elbow = p(far ? 'farForearm' : 'forearm');
  return [
    outline(far ? '#3e546b' : blue,
      M(upper(-17, 2)), Q(upper(-13, -14), upper(-1, -16)),
      Q(upper(17, -15), upper(18, 4)), C(upper(20, 18), upper(8, 22), elbow(10, -3)),
      Q(elbow(13, 1), elbow(10, 6)), C(elbow(5, 8), elbow(-3, 8), elbow(-11, 3)),
      C(elbow(-13, -7), upper(-12, 23), upper(-16, 15)),
      Q(upper(-19, 8), upper(-17, 2)), Z),
    brush(far ? '#32485d' : '#42596e', [
      M(upper(-11, -9)), Q(upper(-14, 4), upper(-6, 15)),
      Q(upper(-9, 25), elbow(-4, 4)), Q(elbow(-8, 4), elbow(-11, 3)),
      C(elbow(-12, -6), upper(-10, 26), upper(-16, 14)), Q(upper(-20, 2), upper(-11, -9)), Z,
    ]),
    brush(far ? '#566d7a' : '#82949a', [
      M(upper(1, -14)), Q(upper(16, -12), upper(17, 3)), Q(upper(18, 9), upper(13, 17)),
      Q(upper(12, 12), upper(11, 6)), Q(upper(4, 4), upper(6, -2)), Q(upper(11, -9), upper(1, -14)), Z,
    ]),
    brush(far ? '#536771' : '#657983', [
      M(elbow(-12, -4)), Q(elbow(-5, 1), elbow(2, 1)), Q(elbow(8, 0), elbow(11, -4)),
      Q(elbow(13, 1), elbow(10, 6)), C(elbow(5, 8), elbow(-3, 8), elbow(-11, 3)), Z,
    ]),
    brush(far ? '#6d7f83' : '#86969a', [
      M(elbow(-10, -1)), Q(elbow(-3, 3), elbow(4, 3)), Q(elbow(8, 2), elbow(11, -1)),
      Q(elbow(12, 2), elbow(9, 4)), Q(elbow(1, 7), elbow(-10, 2)), Z,
    ]),
    line(far ? '#839391' : '#b2ac93', .95, .75, [
      M(upper(-4, -13)), Q(upper(7, -14), upper(12, -8)), M(upper(13, -6)), Q(upper(17, 0), upper(16, 5)),
      M(elbow(-9, 1)), Q(elbow(-2, 5), elbow(2, 4.5)), M(elbow(4, 4)), Q(elbow(7, 4), elbow(9, 1.5)),
    ]),
    line('#344b5d', 1.09, .81, [
      M(upper(-7, -7)), Q(upper(-3, -1), upper(-5, 6)), M(upper(-3, 12)),
      Q(upper(2, 9), upper(6, 11)), M(upper(7, 20)), Q(upper(5, 23), elbow(3, -9)),
      M(upper(-7, 25)), Q(upper(-5, 28), elbow(-8, -7)), M(elbow(-7, -6)), Q(elbow(-2, -1), elbow(3, -2)),
      M(elbow(5, -5)), Q(elbow(7, -4), elbow(9, -6)),
    ]),
  ];
}

function forearm(far) {
  const e = p(far ? 'farForearm' : 'forearm');
  const w = p(far ? 'lapHand' : 'reach');
  const end = far ? -14 : -18;
  return [
    outline(far ? '#b18479' : skin, M(e(-11, -4)), Q(e(0, -8), e(11, -4)),
      C(e(13, 6), e(10, 18), e(7.5, 25)), Q(e(5.5, 34), w(end - 1, -4)), Q(w(end + 1, -6), w(end + 4, -3)),
      Q(w(end + 6, 2), w(end + 2, 6)), C(w(end - 4, 7), e(-7, 26), e(-9, 19)),
      Q(e(-13, 10), e(-11, -4)), Z),
    brush(far ? '#946b6c' : skinShade, [
      M(e(-10, 2)), Q(e(-6, 19), e(-1, 24)), Q(w(end - 10, 5), w(end + 2, 3)),
      L(w(end + 2, 5)), Q(e(-9, 27), e(-9, 19)), Q(e(-12, 10), e(-10, 2)), Z,
    ]),
    brush(far ? '#c29c88' : skinLight, [
      M(e(7, 3)), Q(e(9, 11), e(4, 22)), Q(w(end - 7, -3), w(end + 1, -4)),
      L(w(end + 3, -2)), Q(w(end - 6, -1), e(4, 26)),
      Q(e(1, 19), e(5, 12)), L(e(7, 3)), Z,
    ]),
    line('#795250', .93, .61, [
      M(e(-5, 8)), Q(e(-1, 11), e(3, 10)), M(e(-6, 11)), Q(e(-3, 15), e(1, 15)),
      M(w(end + 1, 3)), L(w(end - 5, 4)),
    ]),
    line('#eac4a0', .71, .72, [
      M(e(5, 10)), L(e(3, 15)), M(e(3, 17)), L(e(1, 21)), M(e(7, 21)), Q(e(5.5, 26), e(3.9, 29)),
    ]),
  ];
}

function fingers(kind) {
  const curl = { rest: .1, open: .58, contact: 1 }[kind];
  const thumbY = -7 - curl * 6;
  const ringY = 3.8 + curl * 5.2;
  const shape = `M-21 -4 Q-18 -6 -16 -7 Q-13 ${thumbY + .6} -9 ${thumbY}
    Q-7 ${thumbY} -7.3 ${thumbY + 2.5} Q-8.3 ${thumbY + 3.5} -11 -4
    Q-7 -4.8 -4 -3.4 Q-1 -3.9 0 -1.6 Q.7 -.35 0 0
    Q-1.6 .8 -4.15 -.2 Q-2.7 .5 -1.15 2.7 Q-.6 4.1 -2.05 4.9
    Q-3.1 5.1 -6.1 3.6 Q-3.4 5.6 -4.3 ${ringY}
    Q-4.9 ${ringY + 1} -6.1 ${ringY + .1} L-9.25 ${ringY - 2.5}
    Q-7.9 ${ringY - .1} -8.7 ${ringY + .45} Q-10.2 ${ringY + 1.1} -11.9 ${ringY - .7}
    Q-13.2 7.8 -16.3 7 Q-20 6.8 -22 5`;
  return [
    path(`${shape} Z`, skin),
    path(`M-21 2.5 Q-16 1.5 -12 2.5 Q-8 3.9 -6 ${ringY - 2.6} L-5.3 ${ringY - 1}
      L-6 ${ringY - .2} L-9.4 ${ringY - 2.5} Q-8.2 ${ringY - .75} -9 ${ringY + .1}
      Q-10.4 ${ringY + .6} -11.7 ${ringY - .7} Q-13.2 7.8 -16.3 7 Q-20 6.8 -22 5Z`, skinShade, .8),
    path(`M-20 -4 Q-15 -6 -12 ${thumbY + 4} Q-10 ${thumbY} -8.1 ${thumbY + 1.5}
      Q-9 ${thumbY + 3} -12 -3 Q-8 -3.6 -4 -2.8 Q-1.3 -3.3 -.5 -1.2
      Q-2 -1.1 -4 -1.7 Q-8 -.7 -10 -1 Q-17 2 -21 1Z`, skinLight, .9),
    ink(shape, '#5b4650', .93),
    ink(`M-11 -4 Q-10 -2 -12 .5 M-4.15 -.2 Q-7.2 -1.6 -9.5 -.55
      M-6.1 3.6 Q-8 2.2 -10.6 2.3 M-9.25 ${ringY - 2.5} Q-10.6 4.6 -12.5 4.5`, '#794e4d', .77, .87),
    ink(`M-4.4 -2.5 Q-1.6 -3.15 -.55 -1.5 M-2.9 2.1 L-1.85 3.3 M-9.2 ${thumbY + 1.3} L-10.4 ${thumbY + 2.2}`,
      '#f9d1ac', .82, .9),
  ];
}

function neckAndScarf() {
  const h = p('head');
  const s = p('spine');
  const t = p('scarfTail');
  return [
    outline(skinShade, M(h(-19, -16)), Q(h(-7, -14), h(4, -6)), Q(h(-1, -2), s(16, -10)),
      Q(s(13, -2), s(-1, -4)), L(s(-13, -9)), Q(h(-14, -4), h(-19, -16)), Z),
    outline('#784d5c', M(s(-16, -13)), Q(s(-12, -16), s(-4, -12)), Q(s(13, -8), s(21, -13)),
      Q(s(25, -13), s(27, -8)), Q(s(21, -1), s(24, 4)), Q(s(21, 17), s(16, 20)),
      Q(s(9, 16), s(3, 8)), Q(s(-6, 6), s(-13, 1)), Q(s(-18, -2), s(-16, -13)), Z),
    brush('#a66a69', [
      M(s(-13, -12)), Q(s(4, -6), s(19, -11)), Q(s(26, -16), s(25, -8)),
      Q(s(11, -1), s(6, 4)), L(s(17, 11)), L(s(18, 17)), Q(s(10, 12), s(3, 6)),
      Q(s(-9, 4), s(-13, -2)), Z,
    ]),
    brush('#bf8e77', [M(s(-8, -9)), Q(s(9, -4), s(18, -9)), L(s(22, -10)),
      Q(s(12, -3), s(0, -4)), Q(s(-8, -5), s(-8, -9)), Z]),
    outline('#8c5562', M(s(-15, -11)), Q(s(-20, -13), s(-25, -10)), Q(t(-7, 3), t(-15, 3)),
      Q(t(-14, 9), t(-7, 10)), Q(s(-21, 1), s(-15, -3)), Q(s(-11, -8), s(-15, -11)), Z),
    outline('#965f66', M(s(-17, -11)), Q(s(-21, -13), s(-22, -8)), Q(s(-23, -4), s(-19, -2)),
      Q(s(-17, -1), s(-14, -4)), Q(s(-10, -9), s(-17, -11)), Z),
    line('#d5a28a', .9, .71, [
      M(t(-13, 4)), Q(t(-8, 7), s(-24, -7)), M(s(-20, -8)), L(s(-16, -8)),
      M(s(-10, -5)), Q(s(-7, -1), s(-2, 1)), M(s(6, 5)), Q(s(10, 9), s(12, 10)),
      M(s(13, 11)), L(s(16, 14)), M(s(19, 7)), L(s(21, 5)),
    ]),
    line('#634657', .92, .8, [M(s(2, 0)), Q(s(11, -5), s(17, -5)), M(s(-10, -3)), L(s(-13, -7)),
      M(s(13, 8)), Q(s(17, 5), s(22, 2))]),
  ];
}

function face(kind) {
  const turns = {
    default: { temple: 12, nose: 22, eye: 3, farEye: .67, eyeTop: -25.5, eyeBottom: -21.5, mouth: -7.5, lip: -8.5, brow: -30 },
    watch: { temple: 15, nose: 25, eye: 8, farEye: 0, eyeTop: -23, eyeBottom: -19.3, mouth: -8, lip: -8, brow: -29 },
    blink: { temple: 15, nose: 25, eye: 8, farEye: 0, eyeTop: -20, eyeBottom: -19.9, mouth: -8, lip: -8, brow: -29.5 },
    tender: { temple: 14.5, nose: 24, eye: 7, farEye: .08, eyeTop: -22, eyeBottom: -20, mouth: -5.9, lip: -8.6, brow: -28.5 },
  };
  const { temple, nose, eye, farEye, eyeTop, eyeBottom, mouth, lip, brow } = turns[kind];
  const eyeMid = (eyeTop + eyeBottom) / 2;
  const contour = `M-20 -33 Q-10 -44 4 -39 Q12 -39 ${temple} -32 Q${temple + 2.2} -28 ${temple + 1} -23
    Q${temple + 4.7} -19 ${nose - 1} -17 Q${nose + .7} -15.75 ${nose - 1} -14
    L${temple + 3} -13.1 Q${temple + 2} -11.2 ${temple + 3.4} -10 Q${temple + 4.7} -8.6 ${temple + 2.2} -7.5
    Q${temple + 3.5} -6.3 ${temple + 1} -5.4 Q${temple + 2.9} -2 14 -.2 Q7.5 2 3 1
    Q-5 -.4 -10 -4 Q-14 -7 -18 -14 Q-27 -25 -20 -33Z`;
  return [
    path(contour, skin),
    path(`M-17 -32 Q-9 -32 -3 -28 Q-6 -22 -3 -15 Q1 -12 7 -12 Q${temple} -11 ${temple + 1} -7
      Q${temple - 4} -6 15 -2 Q11.5 1 4 .5 Q-3 0 -10 -4 Q-14 -7 -17 -14 Q-23 -23 -17 -32Z`, '#ac756e'),
    path(`M-9 -10 Q-7 -4 1 -1 Q10 2 15 -1 Q13 1 9 2 Q-2 2 -10 -3 Q-15 -6 -17 -11Z`, '#84616a', .75),
    path(`M3 -38 Q11 -40 ${temple - 1} -33 Q${temple + 1} -28 ${temple} -24
      Q${temple + 4} -19 ${nose - 1} -17 L${nose - 1} -15 Q${temple + 2} -16 ${temple + .2} -17
      Q${temple - 4} -18 ${temple - 5} -16 Q${temple - 1} -13 ${temple - 4} -11
      Q${temple - 7} -9 ${temple - 9} -11 Q${temple - 12} -13 ${temple - 10} -16
      Q${temple - 5} -21 ${temple - 5} -25 Q${temple - 3} -30 3 -38Z`, skinLight),
    path('M-3 -15 Q3 -18 8 -16 Q9 -13 7 -11 Q1 -10 -3 -13Z', '#c48275', .78),
    ink(contour, '#604951', 1.24),
    path('M-11 -20 Q-14 -25 -17 -22 Q-21 -20 -18 -14 Q-15 -10 -12 -12 Q-9 -15 -11 -20Z', '#c58a76'),
    ink('M-11 -20 Q-14 -25 -17 -22 Q-21 -20 -18 -14 Q-15 -10 -12 -12 Q-9 -15 -11 -20Z', '#70505a', 1.06),
    ink('M-16 -20 Q-13 -21 -13 -18 Q-16 -19 -15 -16 L-13 -15', '#98605e', .91),
    ink('M-18 -16 Q-17 -12 -14 -12', '#eac0a0', .85, .86),
    path(`M${eye - 7} ${brow + 2} Q${eye - 4} ${brow - 1.5} ${eye + 2} ${brow - .8}
      Q${eye + 4} ${brow - .1} ${eye + 5.3} ${brow + .6}
      Q${eye + 3} ${brow + 1} ${eye + 1} ${brow + .8}
      Q${eye - 2} ${brow + .6} ${eye - 7} ${brow + 2.65} Z`, '#4d3e48'),
    path(`M${eye - 4.6} ${eyeMid + .35} Q${eye} ${eyeTop - 1.9} ${eye + 5} ${eyeMid}
      Q${eye + .8} ${eyeBottom + 1} ${eye - 4.6} ${eyeMid + .35}Z`, '#ecceb0'),
    path(`M${eye + 1} ${eyeTop} Q${eye + 4.7} ${eyeTop - 1} ${eye + 4.1} ${eyeMid + .1}
      Q${eye + 3.1} ${eyeBottom + .6} ${eye + 1.4} ${eyeBottom - .1}
      Q${eye + .4} ${eyeMid} ${eye + 1} ${eyeTop}Z`, '#454451'),
    ink(`M${eye - 4.6} ${eyeMid + .35} Q${eye} ${eyeTop - 1.9} ${eye + 5} ${eyeMid}
      M${eye - 2.7} ${eyeBottom + .5} Q${eye + 1} ${eyeBottom + 1.8} ${eye + 3.9} ${eyeMid + 1}`, '#4d3e48', .89),
    ink(`M${eye + 2.8} ${eyeTop + .6} L${eye + 3.45} ${eyeTop + .63}`, '#fce5b5', .68),
    ink(`M${temple + 1} -26 Q${temple + 2 * farEye} ${-26 - farEye} ${temple + 1 + 3 * farEye} -26 M${temple + 1} -24 L${temple + 1 + 2.7 * farEye} ${-24 + .3 * farEye}`,
      '#62505a', .9, .67),
    ink(`M${temple + 1.8} -15 Q${temple + .4} -15.8 ${temple - 1.2} -14.6
      M${temple + 2.8} -9 Q${temple - 1.8} ${mouth} ${temple - 6.7} ${lip}
      M${temple} -5.7 Q${temple - 2.9} ${mouth + 2.7} ${temple - 5.2} ${mouth + 2.3}`, '#754c54', .96),
    ink(`M${temple - 1} -11.6 L${temple + .6} -11.9 M${temple + .1} -3.2 Q${temple - 2} -2.6 ${temple - 3.9} -3.2`, '#ecc4a5', .78, .88),
    path('M-21 -16 L-24 -20 Q-29 -29 -26 -37 Q-26 -40 -22 -46 L-23 -42 Q-18 -49 -10 -48 L-13 -45 Q-4 -50 1 -47 L0 -44 Q9 -45 15 -41 Q19 -38 17 -31 L14 -34 Q14 -31 12 -30 L9 -35 Q4 -33 1 -37 Q-2 -34 -8 -33 Q-5 -31 -7 -27 Q-8 -25 -10 -23 L-10 -19 L-13 -21 Q-17 -26 -20 -21 L-20 -16 Q-18 -13 -19 -10 L-22 -13Z', '#353546'),
    path('M-25 -37 Q-24 -41 -19 -44 L-22 -39 Q-14 -45 -8 -46 L-10 -42 Q0 -47 5 -43 Q12 -44 16 -39 L17 -34 Q13 -38 9 -38 Q6 -39 2 -41 Q-2 -39 -9 -40 Q-17 -38 -20 -32 L-23 -26 Q-26 -33 -25 -37Z', '#585365'),
    path('M-24 -31 Q-20 -37 -14 -39 Q-17 -36 -16 -33 Q-12 -36 -9 -37 Q-12 -32 -10 -28 Q-13 -27 -14 -23 Q-21 -25 -21 -18 Q-25 -22 -24 -31Z', '#292e40'),
    path('M-12 -45 Q-3 -48 1 -45 Q8 -45 13 -42 Q17 -40 17 -36 Q13 -39 10 -39 L5 -42 Q2 -43 -3 -42 Q-7 -43 -12 -45Z', '#786774', .82),
    ink('M-20-17L-24-20Q-29-29 -26-37Q-26-41 -22-46L-23-42Q-18-49 -10-48L-13-45Q-4-50 1-47L0-44Q10-45 15-41Q19-38 17-31L14-34Q14-31 12-30L9-35Q4-33 1-37Q-2-34 -8-33Q-5-31 -7-27Q-8-25 -10-23L-10-19L-13-21Q-17-26 -20-21L-20-16Q-18-13 -19-10L-22-13Z', pencil, 1.04),
    ink('M-26-32Q-25-38 -19-41 M-22-34Q-18-38 -14-39 M-19-33L-17-35 M-13-41Q-9-44 -4-44 M-11-40L-5-42 M-5-39Q-2-40 1-42 M4-43Q8-42 10-41 M11-41Q14-40 16-37 M10-38L13-36 M-10-33L-13-30 M-22-27L-22-24', '#a99185', .68, .68),
    ink('M-25 -25 Q-25 -20 -22 -17 M-16 -29 Q-14 -32 -10 -34 M-2 -37 L1 -39 M7 -38 L10 -36', '#242b3d', .87, .78),
    ink('M-15 -12 Q-12 -9 -9 -8 M-8 -6 L-5 -4 M3 -2 L6 -1.5 M2 -12 L4 -11.7 M4 -13 L7 -12.5 M-4 -14 L-1 -13', '#775663', .68, .53),
  ];
}

function spareHand() {
  return [
    path('M-17 -4 Q-12 -5 -8 -6 Q-5 -7 -2 -5 Q-5 -4 -6 -3 Q-2 -3 1 -1 Q3 0 .5 1.8 L-2 1.7 Q-1 3.6 -4 4.4 Q-6 7 -10 6 Q-13 6 -17 5Z', '#c4917d'),
    path('M-16 2 Q-10 4 -5 1 Q-2 2 -2 3 Q-6 8 -11 6 L-16 5Z', '#956777'),
    ink('M-17 -4 Q-12 -5 -8 -6 Q-5 -7 -2 -5 Q-5 -4 -6 -3 Q-2 -3 1 -1 Q3 0 .5 1.8 L-2 1.7 Q-1 3.6 -4 4.4 Q-6 7 -10 6 Q-13 6 -17 5 M-2 1.7 L-8 1.3 M-4 4 L-9 3.4',
      '#644f59', .95),
    ink('M-13 -3 L-8 -4 M-4 -1 L-1 -.5', '#e9b995', .75, .85),
  ];
}

export function humanArtwork() {
  return {
    layers: [
      layer('farBoot', 'leather', boot(true)), layer('farTrousers', 'denim', pants(true)),
      layer('nearBoot', 'leather', boot(false)), layer('nearTrousers', 'denim', pants(false)),
      layer('farSkin', 'skin', forearm(true)), layer('lapHand', 'skin', spareHand()),
      layer('farSleeve', 'denim', sleeve(true)), layer('jacket', 'denim', workJacket()),
      layer('scarf', 'kerchief', neckAndScarf()),
      layer('head', 'portrait', face('default'), {
        drawings: { watch: { shapes: face('watch') }, blink: { shapes: face('blink') }, tender: { shapes: face('tender') } },
      }),
      layer('reachSkin', 'skin', forearm(false)), layer('nearSleeve', 'denim', sleeve(false)),
      layer('reach', 'skin', fingers('rest'), {
        drawings: { open: { shapes: fingers('open') }, contact: { shapes: fingers('contact') } },
      }),
      ...['farThigh', 'farShin', 'thigh', 'shin', 'spine', 'pelvis', 'scarfTail', 'farUpper', 'farForearm', 'upper', 'forearm']
        .map(id => layer(id, 'joint', [])),
    ],
    anchors: {
      fingertip: { layer: 'reach', x: 0, y: 0 },
      nearAnkle: { layer: 'nearBoot', x: 0, y: 0 },
      farAnkle: { layer: 'farBoot', x: 0, y: 0 },
      nearSole: { layer: 'nearBoot', x: 11, y: 12 },
      farSole: { layer: 'farBoot', x: 11, y: 12 },
      shoulder: { layer: 'upper', x: 0, y: 0 },
      elbow: { layer: 'forearm', x: 0, y: 0 },
      gaze: { layer: 'head', x: 10, y: -21 },
    },
  };
}
