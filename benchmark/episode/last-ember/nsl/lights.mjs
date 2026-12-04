import { path, ink, shape, ellipse, dot, layer, linear, radial, grain, key, after, wick } from './drawing.mjs';

const frame = '#28283a';
const vessel = 'M -53 -52 L -43 34 Q 0 52 43 34 L 54 -52 Q 0 -29 -53 -52 Z';
const flame = 'M 0 2 C -23 -2 -17 -19 -10 -27 Q -6 -37 -11 -46 Q 10 -41 11 -22 Q 21 -34 17 -38 C 36 -20 20 2 0 2 Z';
const anchored = (at, to, ease) => ({ at, to, anchor: 'point', ease });

export function makeLights(retake = false) {
  const pulse = [key(0, 0), key(after(0.5), 0), key(after(0.62), 0.96), key(after(0.72), 0.69),
    key(after(0.83), 0.87), key(after(1.13), 0.74)];
  return {
    assets: {
      bloom: { paints: {
        air: radial([[0, '#ffc477', 0.46], [0.27, '#ffb77a', 0.23], [0.64, '#ff9560', 0.075], [1, '#ed906a', 0]]),
        slate: radial([[0, '#ffd393', 0.5], [0.4, '#df9264', 0.28], [1, '#c3876f', 0]]),
      }, layers: [layer('scatter', [
        ellipse(-33, -29, 290, 244, '@air'), ellipse(-10, 78, 239, 51, '@slate'),
      ])] },
      lantern: {
        anchors: { seat: { layer: 'shell', x: 0, y: 0 } },
        paints: {
          glass: linear([[0, '#778d9e', 0.34], [0.54, '#657d8a', 0.24], [1, '#ad9f8c', 0.42]]),
          copper: linear([[0, '#d4a686'], [0.31, '#886b6c'], [0.58, '#514759'], [1, '#353447']]),
          light: radial([[0, '#ffe4a0', 0.84], [0.52, '#ffbd72', 0.58], [1, '#ef855b', 0.25]]),
          fire: linear([[0, '#ff9862'], [0.54, '#ffca76'], [1, '#fff0b0']]),
        },
        layers: [
          layer('shadow', [ellipse(2, 65, 87, 12, '#20273b', 0.73)]),
          layer('lid', [
            shape('M 45 -47 L 61 -58 L 70 -55 L 64 -46 L 47 -40 Z', '#876973', frame),
            ink('M 97 -67 Q 110 -112 131 -102 Q 153 -88 114 -56', frame, 7),
            ink('M 101 -68 Q 113 -104 127 -100 Q 139 -97 136 -87', '#9c8180', 2.8),
            shape('M 61 -53 Q 66 -72 84 -77 L 108 -84 L 124 -79 L 133 -60 Q 120 -49 101 -42 Q 82 -37 61 -53 Z', '@copper', frame, 3.8),
            shape('M 89 -78 L 93 -87 Q 102 -94 116 -88 L 120 -81 Z', '#685464', frame),
            ink('M 68 -55 Q 90 -42 126 -62 M 80 -69 Q 86 -71 90 -72 M 98 -74 L 108 -77', '#c69983', 2.5),
          ]),
          layer('shell', [
            shape('M -45 31 Q -54 43 -61 49 L -63 58 Q -56 65 0 65 Q 53 64 62 56 L 61 48 L 44 31 Z', '@copper', frame, 4),
            ink('M -55 49 Q -3 63 55 49 M -51 59 Q -33 62 -11 61', '#b08b80', 2.4),
            shape(vessel, '@glass', frame, 2.8),
            path('M -40 -40 L -28 -33 L -31 28 L -37 24 Z M 17 -38 L 34 -43 L 26 33 L 12 35 Z', '#beccd0', { opacity: 0.26 }),
            ink('M -30 -26 L -32 0 M 29 -15 L 26 11 M 22 17 L 21 24', '#c4ccd0', 2, 0.48),
            ellipse(0, 32, 28, 8, '#674d56'),
            shape('M -11 26 L -7 8 L 7 8 L 12 25 Q 2 33 -11 26 Z', '#373242', frame, 2),
            ink('M 0 10 Q -5 1 0 0', '#aa8570', 4),
          ]),
          layer('litGlass', [path(vessel, '@light'), ellipse(0, 28, 29, 8, '#ffd183', 0.63)], {
            transform: { opacity: 0 },
            clip: { type: 'path', d: vessel },
            details: [grain('glass soot', 115, -51, -50, 105, 93, ['#83505a', '#fff2aa'], [0.8, 3.5], [0.16, 0.41])],
          }),
          layer('ribbing', [
            ink('M -49 -45 L -39 31 M 49 -46 L 40 33 M -14 -40 L -11 39 M 28 -43 L 24 38', frame, 5),
            ink('M -48 -40 L -38 28 M 48 -40 L 41 25 M -13 -35 L -10 32 M 28 -37 L 25 33', '#a69591', 1.7),
            shape('M -57 -51 C -52 -62 49 -63 57 -52 L 57 -45 C 44 -34 -44 -33 -57 -45 Z', '@copper', frame, 3.6),
            ellipse(0, -53, 51, 8, '#56475b'),
            ellipse(0, -52, 43, 5, '#333140'),
            ink('M -53 -50 Q -30 -41 8 -44 Q 37 -45 52 -51', '#c8a188', 2.5),
            ink('M -44 35 Q 0 50 44 35', '#c5a48e', 2.3),
            dot(-48, 47, 2.8, '#d7b093'), dot(47, 47, 2.8, '#d7b093'),
          ]),
          layer('brassLight', [
            ink('M -47 -48 Q -29 -43 -9 -43 M 9 -43 Q 37 -44 52 -50 M -38 34 Q -17 40 6 41 M 19 41 L 35 38 M -11 -22 L -10 12 M 26 -20 L 25 1', '#ffcf88', 2.7),
            ink('M -40 52 Q -6 61 27 54', '#efad7d', 2),
          ], { transform: { opacity: 0 } }),
          layer('flame', [
            shape(flame, '@fire', '#ec9b65', 1.4),
            path('M 0 0 Q -11 -5 -5 -16 Q 0 -24 -2 -30 Q 8 -25 7 -13 Q 15 -18 15 -22 Q 21 -7 8 -1 Z', '#fff4bd'),
            ellipse(1, 0, 20, 7, '#ffd879', 0.62),
          ], { transform: { opacity: 0 } }),
        ],
      },
      coal: {
        anchors: { point: { layer: 'cinder', x: 0, y: 0 } },
        paints: { glow: radial([[0, '#ffac63', 0.68], [0.25, '#ff9e68', 0.35], [0.58, '#fd9864', 0.13], [1, '#ff9c6a', 0]]) },
        layers: [layer('halo', [ellipse(0, 0, 50, 47, '@glow')]), layer('cinder', [
          shape('M -10 3 Q -13 -3 -7 -8 Q -4 -11 -3 -15 L 0 -10 L 5 -11 L 10 -4 L 10 5 L 2 9 L -5 8 Z', '#f69456', '#723e48', 2),
          path('M -9 0 L -3 -5 L -2 -11 L 2 -6 L 7 -7 L 7 1 L 2 7 L -4 5 Z', '#ffe1a0'),
          path('M -1 -4 L 4 -4 L 5 0 L 1 4 L -3 2 Z', '#fff7c9'),
          dot(-12, -9, 1.4, '#ffcc84'), dot(10, -13, 1.1, '#fbae71'),
        ])],
      },
      sparks: { layers: [layer('trails', [
        ink('M -8 -34 L -12 -30 M 15 -48 L 14 -44 M -38 -57 L -40 -51 M -64 -24 L -69 -21 M 38 -32 L 35 -28', '#ffd58d', 2.2),
        dot(-24, -45, 1.6, '#ffd899'), dot(-55, -34, 1.4, '#f9a672'), dot(22, -24, 1.7, '#ffcf8a'),
      ])] },
    },
    behind: [{
      id: 'bloom', asset: 'bloom', transform: wick, tracks: { opacity: pulse },
    }, {
      id: 'lantern', asset: 'lantern', transform: wick, tracks: {
        'parts.litGlass.opacity': pulse, 'parts.brassLight.opacity': pulse,
        'parts.flame.opacity': [key(0, 0), key(after(0.5), 0), key(after(0.56), 1)],
        'parts.flame.scaleY': [key(after(0.5), 0.18), key(after(0.61), 1.23), key(after(0.73), 0.78), key(after(0.91), 0.97)],
      }, performance: { poses: {}, beats: [], secondary: [
        { channel: 'parts.flame.rotation', amplitude: 8, period: 0.32, start: after(0.5) },
        { channel: 'parts.flame.scaleY', amplitude: 0.075, period: 0.24, start: after(0.5) },
      ] },
    }],
    front: [{
      id: 'ember', asset: 'coal',
      path: [anchored(0, 'character.grasp'), anchored('shelter', 'character.grasp'),
        anchored('release', 'character.grasp', retake ? 'linear' : 'in'),
        anchored(after(0.24), 'drift', 'linear'),
        anchored(after(0.41), 'mouth', 'in'), anchored(after(0.5), 'lantern.seat')],
      tracks: { opacity: [key(0, 1), key(after(0.5), 1), key(after(0.59), 0)],
        rotation: [key('release', 0, 'linear'), key(after(0.5), 95)],
        'parts.cinder.scaleY': [key(0, 1), key(after(0.22), 1), key(after(0.4), 1.45), key(after(0.5), 0.73)] },
    }, {
      id: 'flecks', asset: 'sparks', transform: wick, tracks: {
        opacity: [key(0, 0), key(after(0.5), 0), key(after(0.58), 0.94), key(after(0.97), 0)],
        x: [key(after(0.5), 822), key(after(0.97), 750)],
        y: [key(after(0.5), 520), key(after(0.97), 449)],
      },
    }],
  };
}


