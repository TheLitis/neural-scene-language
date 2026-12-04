const ink = '#483c44';
const seam = '#68505a';
const charcoal = '#554a57';
const russet = '#b77559';
const cream = '#f1d0a6';
const pale = '#ffe0b0';

const path = (d, fill, stroke, strokeWidth = 1, opacity = 1) => ({
  type: 'path', d, fill, opacity,
  ...(stroke && { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }),
});
const line = (d, stroke, width, opacity) => path(d, 'none', stroke, width, opacity);
const brush = (fill, points, opacity = 1) => ({ type: 'brush', fill, points, opacity });
export const oval = (cx, cy, rx, ry, fill, opacity = 1) => ({ type: 'ellipse', cx, cy, rx, ry, fill, opacity });

const rig = (commands, fill, stroke, strokeWidth = 1, opacity = 1) => ({
  type: 'rigPath', commands, fill, opacity,
  ...(stroke && { stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }),
});
const rigLine = (commands, color, width, opacity) => rig(commands, 'none', color, width, opacity);
const at = id => (x, y) => [id, x, y];
const both = (a, b, mix = .5) => ({ a, b, mix });
const stops = entries => entries.map(([offset, color, opacity = 1]) => ({ offset, color, opacity }));
const wash = (x1, y1, x2, y2, entries) => ({ type: 'linear', x1, y1, x2, y2, units: 'userSpaceOnUse', stops: stops(entries) });
const pigment = (seed, [x, y, width, height], colors, angle) => ({
  type: 'pigment', colors, seed, angle, bounds: { x, y, width, height },
  variation: .72, scale: .58, grain: .36, streak: .67,
});

export const paints = {
  coat: wash(20, -25, 27, 24, [[0, '#dbad86'], [.28, '#c79471'], [.69, '#a47968'], [1, '#755d64']]),
  shoulder: wash(5, -26, 13, 26, [[0, '#79717d'], [.37, '#605361'], [1, '#665567']]),
  flame: wash(71, -26, 95, 21, [[0, '#e8b183'], [.35, '#c98964'], [.75, '#b6745a'], [1, '#8e605c']]),
  bib: wash(-17, -19, 9, 25, [[0, '#ffdeb0'], [.35, '#f4d0a2'], [1, '#b88e7e']]),
  face: wash(-19, -25, 18, 24, [[0, '#e4b98e'], [.34, '#d6a078'], [.72, '#c28e71'], [1, '#9e7165']]),
  cheek: wash(-22, -9, -11, 24, [[0, '#ffe0b4'], [.56, '#f1cfa7'], [1, '#ceaa91']]),
  mask: wash(-6, -24, -16, 5, [[0, '#8b6763'], [.45, '#a06b61'], [1, '#be866c']]),
  ear: wash(6, -24, -3, 5, [[0, '#d39b7e'], [.48, '#976b6e'], [1, '#765465']]),
  shoulderPigment: pigment('back of the tortoiseshell coat', [-34, -35, 136, 68], ['#524451', '#676070', '#81747e'], -10),
  flamePigment: pigment('warm patch on the hindquarters', [55, -34, 57, 57], ['#a47060', '#c68b68', '#ecb484'], 48),
  facePigment: pigment('the warm cheek', [-44, -30, 80, 60], ['#a87368', '#d2a384', '#e7be99'], 21),
  shadow: { type: 'radial', stops: stops([[0, '#242330', .76], [.46, '#2b2c3b', .47], [1, '#272738', 0]]) },
};

export function bodyArt() {
  const head = at('head');
  const fore = at('shoulder');
  const loin = at('mass');
  const hip = at('hip');
  const shoulderPatch = [
    ['M', fore(4, -20)], ['C', fore(15, -24), loin(34, -20), loin(48, -19)],
    ['Q', loin(59, -17), hip(-12, -24)],
    ['C', hip(-12, -15), loin(57, -13), loin(57, -6)],
    ['L', loin(51, -5)], ['Q', loin(43, -5), loin(39, 2)],
    ['C', loin(29, -1), fore(17, 15), fore(9, 16)],
    ['C', fore(-1, 17), fore(-4, 8), fore(-8, 3)],
    ['Q', fore(-5, -13), fore(4, -20)], ['Z'],
  ];
  const flamePatch = [
    ['M', hip(-11, -24)], ['Q', hip(0, -28), hip(11, -22)],
    ['C', hip(20, -17), hip(23, -11), hip(19, -.5)],
    ['C', hip(18, 9), hip(10, 12), hip(2, 14)],
    ['Q', hip(6, 8), hip(1, 5)],
    ['C', hip(-5, 1), hip(-16, 1), hip(-14, -5)],
    ['Q', hip(-13, -9), hip(-18, -9)],
    ['C', hip(-20, -16), hip(-9, -15), hip(-11, -24)], ['Z'],
  ];
  return [
    rig([
      ['M', head(10, -7)], ['C', head(25, -5), fore(-7, -18), fore(7, -22)],
      ['C', fore(16, -26), loin(34, -22), loin(47, -20)],
      ['C', loin(60, -18), hip(-11, -32), hip(3, -27)],
      ['C', hip(18, -25), hip(23, -15), hip(21, -4)],
      ['C', hip(19, 8), hip(12, 15), hip(1, 16)],
      ['C', hip(-9, 17), hip(-12, 6), loin(57, 12)],
      ['Q', loin(43, 17), fore(23, 12)],
      ['C', fore(15, 11), fore(11, 25), fore(-1, 25)],
      ['C', fore(-9, 24), fore(-14, 18), fore(-16, 8)],
      ['C', fore(-16, -1), head(5, 22), head(4, 12)],
      ['Q', head(2, 3), head(10, -7)], ['Z'],
    ], '@coat', ink, 1.65),
    rig(shoulderPatch, '@shoulder'),
    rig(shoulderPatch, '@shoulderPigment', null, 1, .52),
    rig(flamePatch, '@flame'),
    rig(flamePatch, '@flamePigment', null, 1, .53),
    rig([
      ['M', head(7, 7)], ['C', head(18, 11), fore(-9, -15), fore(-6, -7)],
      ['Q', fore(-5, -3), fore(-7, 1)], ['Q', fore(-1, .5), fore(-3, 7)],
      ['Q', fore(3, 7), fore(1, 12)], ['Q', fore(10, 10), fore(9, 17)],
      ['C', fore(8, 21), fore(4, 24), fore(-1, 24)],
      ['C', fore(-9, 23), fore(-13, 17), fore(-15.3, 8)],
      ['C', fore(-15.3, -1), head(6.6, 22), head(4.6, 12)],
      ['Q', head(4, 9), head(7, 7)], ['Z'],
    ], '@bib'),
    rig([
      ['M', fore(18, 8)], ['C', loin(28, 4), loin(42, 8), loin(51, 4)],
      ['Q', hip(-21, -3), hip(-8, 5)], ['Q', hip(-15, 7), loin(57, 12)],
      ['Q', loin(43, 16), fore(21, 11)], ['Q', fore(14, 12), fore(18, 8)], ['Z'],
    ], '#d2a27e', null, 1, .64),
    rigLine([
      ['M', fore(8, -20)], ['C', fore(18, -25), loin(35, -20), loin(47, -19)],
      ['Q', loin(54, -18), loin(61, -20)],
      ['M', hip(-15, -24)], ['C', hip(-3, -29), hip(17, -24), hip(20, -10)],
      ['M', hip(18, -7)], ['Q', hip(17, 2), hip(14, 5)],
    ], '#f3bd8f', 1.5, .82),
    rigLine([
      ['M', fore(-4, 12)], ['Q', fore(0, 15), fore(7, 12)],
      ['M', fore(11, 6)], ['C', fore(18, 2), fore(17, -8), fore(18, -13)],
      ['M', fore(16, 8)], ['Q', fore(20, 6), fore(24, 5)],
      ['M', hip(-11, 5)], ['Q', hip(-13, -2), hip(-20, -4)],
    ], '#55444f', .95, .63),
    rigLine([
      ['M', fore(5, -14)], ['Q', fore(9, -16), fore(14, -17)],
      ['M', fore(14, -15)], ['Q', fore(16, -16), fore(18, -16)],
      ['M', loin(37, -15)], ['Q', loin(43, -15), loin(46, -14)],
      ['M', loin(44, -11)], ['L', loin(48, -11)],
      ['M', hip(6, -18)], ['Q', hip(12, -17), hip(15, -14)],
      ['M', hip(2, -15)], ['L', hip(7, -14)],
      ['M', hip(11, -12)], ['Q', hip(14, -11), hip(15, -8)],
      ['M', hip(9, 7)], ['Q', hip(13, 6), hip(14, 3)],
    ], '#ebbd97', .82, .64),
    rigLine([
      ['M', fore(6, -9)], ['L', fore(10, -11)],
      ['M', fore(15, -1)], ['L', fore(17, -4)],
      ['M', loin(36, -4)], ['L', loin(44, -6)],
      ['M', hip(-6, -13)], ['L', hip(-2, -15)],
      ['M', hip(-2, -9)], ['Q', hip(3, -12), hip(8, -9)],
      ['M', hip(6, -5)], ['Q', hip(10, -6), hip(13, -3)],
    ], '#53505f', .74, .55),
  ];
}

export function tailArt() {
  const root = at('tailRoot');
  const bend = at('tailBend');
  const arc = at('tailArc');
  const tip = at('tailTip');
  return [
    rig([
      ['M', root(-4, -5.7)],
      ['C', root(10, -6.5), root(20, -5.8), both(root(24, -5.4), bend(0, -5.8))],
      ['C', bend(10, -5.3), bend(16, -5.2), both(bend(25, -5), arc(0, -5.2))],
      ['C', arc(9, -5.2), arc(16, -4.8), both(arc(22, -4.5), tip(0, -4.5))],
      ['C', tip(7, -4.5), tip(12, -4.3), tip(15, -1.6)],
      ['Q', tip(19, 2), tip(13, 3.8)],
      ['Q', tip(7, 5), both(tip(0, 4.2), arc(22, 4.5))],
      ['C', arc(15, 5), arc(9, 5.2), both(arc(0, 5.2), bend(25, 5.2))],
      ['C', bend(17, 5.3), bend(12, 5.5), both(bend(0, 5.8), root(24, 5.8))],
      ['C', root(18, 6), root(10, 6.7), root(-4, 5.8)], ['Z'],
    ], '#815e61', ink, 1.5),
    rig([
      ['M', arc(6, -5)], ['Q', arc(14, -4.7), both(arc(22, -4.5), tip(0, -4.5))],
      ['C', tip(7, -4.4), tip(12, -4.2), tip(15, -1.6)],
      ['Q', tip(18, 2), tip(13, 3.7)], ['Q', tip(7, 4.9), both(tip(0, 4.1), arc(22, 4.4))],
      ['Q', arc(12, 5.1), arc(6, 4.9)], ['Q', arc(10, .1), arc(6, -5)], ['Z'],
    ], charcoal),
    rigLine([
      ['M', root(2, -3.8)], ['C', root(12, -5.2), root(18, -4), both(root(25, -3), bend(1, -3.8))],
      ['Q', bend(16, -3.4), both(bend(25, -3.3), arc(0, -3.1))],
      ['M', arc(8, -3.2)], ['Q', arc(15, -3.1), tip(3, -2.7)],
    ], '#ce9b7d', 1.4, .83),
    rigLine([
      ['M', bend(8, -4)], ['Q', bend(13, 1), bend(10, 4)],
      ['M', bend(18, -4)], ['Q', bend(22, -.2), bend(20, 4)],
      ['M', arc(2, -4)], ['Q', arc(4, -1), arc(3, 2)],
    ], '#594553', 1.9, .8),
  ];
}

export function legArt(id, hind, distant, first, second) {
  const u = at(`${id}Upper`);
  const low = at(`${id}Lower`);
  const paw = at(id);
  const top = hind ? 14 : 9.5;
  const flank = hind ? 15 : 12;
  const joint = both(u(first, -5.2), low(0, -5.4));
  const returnJoint = both(u(first, 5.6), low(0, 5.4));
  const color = distant ? '#967687' : hind ? '#c08b68' : '#9d766f';
  return [
    rig([
      ['M', u(-13, -top + 2)],
      ['C', u(1, -top - 2), u(first * .66, -top + 1), joint],
      ['C', low(second * .28, -5.7), low(second * .69, hind ? -9.5 : -5.1), low(second * .81, hind ? -7.5 : -4.5)],
      ['Q', low(second * .91, -6), paw(4, -4.5)], ['L', paw(-5.3, -4.6)],
      ['C', low(second * .88, 3.5), low(second * .73, 4.4), low(second * .60, 3.9)],
      ['Q', low(second * .28, 4.6), returnJoint],
      ['C', u(first * .70, flank - 3), u(3, flank), u(-9, flank - 3)],
      ['Q', u(-15, flank - 8), u(-13, -top + 2)], ['Z'],
    ], color, ink, distant ? 1.15 : 1.42),
    rig([
      ['M', both(u(first, -3.2), low(.5, -3.2))],
      ['Q', low(second * .65, hind ? -7.2 : -3.9), low(second * .81, hind ? -5.3 : -3.3)],
      ['Q', low(second * .92, -4), paw(3.5, -4.4)], ['L', paw(-4.9, -4.4)],
      ['C', low(second * .88, 3.5), low(second * .73, 4.3), low(second * .59, 3.8)],
      ['Q', low(second * .28, 4.5), both(u(first, 4.9), low(0, 4.8))],
      ['Q', low(1, .6), both(u(first, -3.2), low(.5, -3.2))], ['Z'],
    ], distant ? '#a0888d' : hind ? '#b37e66' : '#dab893'),
    rigLine([
      ['M', u(5, -top + 2)], ['Q', u(first * .62, -top + 3), joint],
      ['Q', low(second * .53, hind ? -7 : -4.9), low(second * .73, hind ? -6.8 : -3.5)],
      ['M', low(second * .67, 1.2)], ['Q', low(second * .81, 2.4), paw(-3.4, -5.8)],
    ], distant ? '#be9d97' : '#ebc59a', .95, .68),
    rigLine([
      ['M', u(first * .48, flank - 5)], ['Q', u(first * .73, flank - 6), returnJoint],
      ['M', low(second * .52, 1.9)], ['L', low(second * .65, 1.8)],
    ], seam, .89, .66),
  ];
}

export function pawArt(hind, distant) {
  const color = distant ? hind ? '#afa099' : '#cab0a2' : hind ? '#ddac86' : '#f2d5b1';
  const silhouette = distant
    ? 'M-2.2 -8.1 Q.1 -9 3.9 -8.1 Q4.8 -7.3 5.2 -5.3 Q6 -.6 3.7 -.19 Q.3 .4 -3.4 0 L-7.9 -.23 Q-10.1 -.7 -9.45 -3 Q-8.3 -5 -5.2 -6 Z'
    : 'M-3.5 -8.6 C-.9 -8.9 1.6 -8.8 4 -8.3 Q5 -7.5 5.3 -5.5 L6 -2 Q6 -.2 4.5 0 L-8.8 0 Q-11 -.4 -10.8 -2.1 Q-10.4 -4.7 -7.2 -5.7 Q-4.9 -6.2 -3.5 -8.6 Z';
  return [
    path(silhouette, color, ink, distant ? 1.05 : 1.25),
    line('M-7.5 -3.7 Q-8.7 -2.8 -8.1 -.7 M-4.6 -3.5 Q-5.8 -2.6 -5.1 -.65', '#8e706f', .76, .9),
    line('M-2.7 -6.8 Q.5 -7.2 2.8 -7', distant ? '#d2b0a1' : '#fee0b4', .87, .87),
  ];
}

export function earArt(far) {
  if (far) return [
    path('M-11 5 Q-14 -7 -12 -24 Q-11.6 -29.8 -8.9 -27.1 C-1 -23.2 7 -14.6 10 -6 Q12 -2 9.2 4 Z', '#a97d6e', ink, 1.46),
    path('M-9.1 -23.4 Q-2.7 -20.2 3.1 -11.2 L4.9 -5.5 Q-1 -7.8 -7.9 -4.8 Q-10.6 -11.9 -9.1 -23.4 Z', '#86616a'),
    line('M-9.3 -24.2 Q-4.8 -22.1 -2.6 -18.4 M-10 -17 L-10 -13', '#d2a086', .99, .85),
  ];
  return [
    path('M-13 7 C-15 -1 -14.2 -12.7 -10.6 -24.8 Q-9.2 -30.4 -6.4 -29.2 C1 -24.1 8.6 -16.3 14.2 -7.1 Q16 -3.5 13.4 4.2 L7.8 9.1 Z', charcoal, ink, 1.58),
    path('M-11.1 -1.4 Q-12.6 -10.7 -8 -25.7 C-2.4 -22.7 5.6 -14.6 8.5 -6 Q-.6 -7.3 -5.4 -1.6 Q-9.8 .8 -11.1 -1.4 Z', '@ear'),
    path('M-8.1 -24.7 Q-5.6 -20.9 -5.1 -17 Q-4.1 -11.9 -5.2 -8.2 L-9.5 -5.6 Q-10.9 -13.1 -8.1 -24.7 Z', '#d89c82', null, 1, .8),
    line('M-10.8 -20.5 Q-9.8 -25.4 -8.1 -27.5 Q-4.7 -25.8 -2.1 -22.8 M-11.4 -17.7 L-11.9 -13.9 M3.1 -11.9 Q-.1 -13.4 -2.5 -11.8', '#e4ab88', .83, .91),
    line('M2.4 -7.9 Q-2.8 -10.4 -5.3 -7.1 M-.1 -5.6 L-3.4 -4.5', '#68505e', .89, .8),
  ];
}

export const cheekAnchor = { x: -30.5, y: 12.5 };

export function headArt(turn = 0, pressure = 0) {
  const brow = -24.4 + turn * 2.8;
  const nose = -34 + turn * 5 - pressure * 3.2;
  const cheek = -31.4 - pressure * .8 + turn * 1.8;
  const jaw = -21.2 + turn * 3 - pressure * 1.4;
  const n = -32.9 + turn * 5 - pressure * 3.2;
  const silhouette = `M${brow} -11.1 C-23 -17.8 -15.7 -23 -6.1 -23.6 Q1.6 -25.7 10.1 -21.2 C18.3 -19 24.9 -15.1 26.1 -8.2 Q27.1 -4.5 25.9 .1 Q28.7 3.8 27.1 9.3 L25.2 12.8 L25.6 16.3 L21.2 16.2 L19.7 19.8 L15.6 19.2 Q8.1 25.3 -.1 24.4 C-9.4 24.1 -15 21.8 ${jaw} 19.6 Q${cheek} 17.5 ${cheek} 11.6 Q${nose} 9.3 ${nose} 4.3 Q${nose - .7} 1.9 ${nose + 2.4} -.1 Q${brow - 5} -2.6 ${brow} -11.1 Z`;
  return [
    path(silhouette, '@face', ink, 1.68),
    path(silhouette, '@facePigment', null, 1, .42),
    path('M-.2 -22.9 Q6 -23.1 10 -21.1 C19 -18.1 26 -14.4 25.5 -5.2 Q24.9 -.4 26.6 3.1 C20.8 6.2 18.5 3.7 12.7 5.1 Q5.6 7.3 4.4 2.6 Q8.2 -2.2 3.5 -7.1 Q-.3 -12.6 -.2 -22.9 Z', charcoal),
    path(`M${brow + .6} -11.2 C-20.4 -20.1 -11.4 -24.3 -4.1 -23.1 Q-7.5 -17.6 -5.1 -13.5 C-3.2 -9.2 -8.2 -7.5 -7.6 -4 Q-8 .3 -12.9 3.6 Q-15.5 6.5 -20.8 6.2 Q${nose + 4.4} 6 ${nose + 3.4} 1.4 Q${brow - 4.3} -2.9 ${brow + .6} -11.2 Z`, '@mask'),
    path(`M${nose + .3} 3.7 Q${nose + 1.9} -.1 ${nose + 5.9} .8 Q-23.7 6.4 -17.7 5.2 Q-12.8 3.4 -8.6 6.1 C-7.4 8.1 -4.1 7.7 -5.5 11 Q-2.8 11.4 -3.8 14.4 Q-6.2 19.1 -9.4 20.2 Q-17.5 22 ${jaw} 19.1 Q${cheek + .3} 17.4 ${cheek + .2} 11.7 Q${nose + .1} 9.1 ${nose + .3} 3.7 Z`, '@cheek'),
    path('M-14.8 20.7 Q-8.5 19.3 -5.6 17 Q.1 19.8 5.9 17.1 Q8.5 15.9 10.9 15.9 Q14.4 16.9 19.5 14.7 Q17.2 20.4 10.6 21.5 Q.4 26.1 -14.8 20.7 Z', '#956968', null, 1, .54),
    brush('#f6cba3', [[-20.3, -15.6, 0], [-14.5, -19.2, 1.5], [-8.7, -20.7, 1.7], [-5.4, -20.7, 0]], .91),
    brush('#eab98f', [[2.3, -21.1, 0], [8.8, -18.6, 1.4], [16.4, -15.3, 1.25], [21.5, -10.8, 0]], .67),
    line('M23.1 -5.4 Q23.1 -.3 25.6 3.5 M24.5 6.2 Q24.1 9 21.5 10.5 M20.5 12.9 L17.6 14.4 M8.7 19.7 L5.3 21.1', '#dbad93', .86, .68),
    path(`M${n - .6} 2.8 Q${n + 2.4} 1.5 ${n + 6.9} 3.7 Q${n + 7.1} 6.2 ${n + 2.4} 7.8 Q${n + .1} 7.5 ${n - .5} 5.5 Z`, '#795463', '#583f4a', 1.02),
    line(`M${n + .9} 3.7 Q${n + 2.6} 3.3 ${n + 4.9} 4.2`, '#ecaa98', .79, .9),
    line(`M${n + 2.3} 7.8 Q${n + 2.1} 11 ${n + 6.1} 12.2 Q${n + 9.6} 13.6 ${n + 12.5} ${11.6 - pressure * 1.3}`, '#78555a', 1.02, .91),
    oval(n + 11, 7.4, .73, .67, '#b27c69'),
    oval(n + 14.4, 8.6, .63, .56, '#a8756c'),
    oval(n + 12.4, 10.7, .57, .51, '#a8756c'),
    line('M-18.2 -15.8 L-15.7 -17.2 M-12.1 -18.2 L-9.3 -18.7 M4 -15.8 Q7.9 -15.4 10.1 -13.6 M11.2 -15.8 L13.4 -14.4 M14.5 -11.5 L17.3 -9.7', '#d1a183', .74, .69),
    line('M-16 17.6 L-13.6 16.2 M-10.2 16.5 L-7.8 14.9 M-8.9 18.5 L-6 16.9', pale, .75, .85),
  ];
}

export function eyeArt(openness, turn, looking) {
  const x = turn * 3;
  const pupil = -17.6 + x + looking * 3;
  const y = value => -5.25 + (value + 5.25) * openness;
  const upper = `M${-22.1 + x} -5.25 Q${-16.2 + x} ${y(-10.6)} ${-7.7 + x} ${y(-5.6)}`;
  return [
    line(`M${-21.2 + x} -8.9 Q${-16.9 + x} ${-10.55 - 3.6 * openness} ${-9.2 + x} ${-8.1 - 2.3 * openness}`, '#76515a', 1.15, .84),
    path(`${upper} Q${-12.15 + x} ${y(.75)} ${-17.5 + x} ${y(.1)} Q${-21.1 + x} ${y(-.1)} ${-22.1 + x} -5.25 Z`, '#b8bc87', '#633f48', .96),
    path(`M${pupil} ${y(-7.57)} Q${pupil + 2.1} ${y(-7)} ${pupil + 1.48} ${y(-3.86)} Q${pupil + .72} ${y(-2.65)} ${pupil - .02} ${y(-2.74)} Q${pupil - 1.28} ${y(-5.35)} ${pupil} ${y(-7.57)} Z`, '#343841'),
    oval(pupil - .4, y(-6.37), Math.max(.02, .87 * openness), Math.max(.02, .68 * openness), '#fcebc1'),
    line(upper, '#58404a', 1.43, .99),
    line(`M${-22.05 + x} -5.35 Q${-20.95 + x} -4.7 ${-20.25 + x} -3.25`, '#65454f', .8, .93),
    line(`M${-7.8 + x} -5.55 Q${-9.35 + x} -4.75 ${-10.3 + x} -3.7`, '#604550', .85, .86),
  ];
}

export function whiskerArt(splay = 0) {
  return [
    brush('#fff1ce', [[-22, 7, .6], [-29.4, 4.8 - splay, .95], [-39, 1.5 - splay * 1.4, .58], [-47.5, 2.4 - splay * 2, 0]], .9),
    brush('#fce0bd', [[-21, 9, .58], [-32, 7.8 + splay, .77], [-41.3, 8.5 + splay * 1.2, .48], [-48.3, 11.7 + splay * 1.25, 0]], .89),
    brush('#dcae9c', [[-19.4, 11.3, .46], [-28.3, 12.8, .72], [-34.9, 16.9 + splay, .48], [-38, 21.3 + splay * 1.35, 0]], .88),
    brush('#f8dfb2', [[-19.4, -11.6, .15], [-22.1, -15.7, .64], [-25.9, -18.9, .37], [-27, -20, 0]], .62),
  ];
}
