// Frozen pilot briefs and pixel oracle. Draw order is back to front.
const width = 320, height = 180;
const times = [0, 0.5, 1, 1.5, 2, 2.5, 3];
const common = 'Make a flat 320 by 180 animation, 3 seconds at 20 fps. ' +
  'Coordinates are pixels from the top left, y grows downward. All fills are opaque. ' +
  'Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses.';

function rect(color, x, y, w, h) {
  return { color, contains: (u, v) => u >= x && u < x + w && v >= y && v < y + h };
}
function circle(color, x, y, r) {
  return { color, contains: (u, v) => (u - x) ** 2 + (v - y) ** 2 < r ** 2 };
}
function polygon(color, points, x, y) {
  return { color, contains(u, v) {
    u -= x;
    v -= y;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [x0, y0] = points[j], [x1, y1] = points[i];
      if ((y0 > v) !== (y1 > v) && u < (x1 - x0) * (v - y0) / (y1 - y0) + x0) inside = !inside;
    }
    return inside;
  } };
}
function linear(t, keys) {
  for (let i = 1; i < keys.length; i++) {
    const [end, b] = keys[i];
    if (t <= end) {
      const [start, a] = keys[i - 1];
      return a + (b - a) * (t - start) / (end - start);
    }
  }
  return keys.at(-1)[1];
}

// Each check requires every listed color mask to pass at every listed time.
// Ignore a 1px band at ideal edges for antialiasing. On the remaining pixels
// use both false positives and false negatives. An absent/occluded object
// therefore cannot pass just by leaving some of its paint elsewhere.
function makeScorer(palette, shapesAt, checks) {
  const colors = palette.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  return (pixelFrames, edited) => {
    const status = new Map();
    for (const t of times) {
      const pixels = pixelFrames.get(t);
      if (!pixels || pixels.length !== width * height * 3) {
        status.set(t, colors.map(() => false));
        continue;
      }
      const shapes = shapesAt(t, edited);
      const ideal = new Uint8Array(width * height);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const index = y * width + x;
        for (const shape of shapes) if (shape.contains(x + 0.5, y + 0.5)) ideal[index] = shape.color;
      }
      const area = colors.map(() => 0), errors = colors.map(() => 0);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = y * width + x, k = ideal[i];
        let edge = false;
        for (let v = Math.max(0, y - 1); v <= Math.min(height - 1, y + 1) && !edge; v++) {
          for (let u = Math.max(0, x - 1); u <= Math.min(width - 1, x + 1); u++) {
            if (ideal[v * width + u] !== k) { edge = true; break; }
          }
        }
        if (edge) continue;
        const rgb = i * 3;
        const seen = colors.findIndex(([r, g, b]) =>
          Math.abs(r - pixels[rgb]) <= 12 && Math.abs(g - pixels[rgb + 1]) <= 12 && Math.abs(b - pixels[rgb + 2]) <= 12);
        area[k]++;
        if (seen !== k) {
          errors[k]++;
          if (seen >= 0) errors[seen]++;
        }
      }
      status.set(t, errors.map((count, k) => count <= Math.max(2, area[k] * (k === 0 ? 0.002 : 0.04))));
    }
    return checks.map(([name, labels, poses]) => ({
      name, pass: poses.every(t => labels.every(k => status.get(t)[k])),
    }));
  };
}

const liftPalette = ['#F3EEE3', '#435569', '#CD532F', '#A3DADA', '#F3C54C'];
const lift = {
  id: 'lift', title: 'Грузовой лифт',
  brief: common + ' Draw a cargo lift on background #F3EEE3. ' +
    'Behind the cabin draw two stationary rails #435569 at (94,16) and (218,16), each 8 wide by 148 tall. ' +
    'The cabin is a solid #CD532F rectangle 94 wide by 40 tall. Its top-left x stays 113; ' +
    'its top-left y is 116 at 0s, 32 at 1.5s, then 116 at 3s. ' +
    'Inside it a #A3DADA window is 46 by 16, top-left offset (10,8) from the cabin. ' +
    'A #F3C54C signal is a radius-5 circle, center offset (78,16) from the cabin. Both fittings travel with it.',
  edit: 'Increase the cabin height to 52, holding its bottom edge at the same original start, turnaround and finish heights (156,72,156). ' +
    'Arrive at the top at 1s, wait there until 2s, then descend to finish at 3s. Both fittings keep their offsets from the new top-left. Keep the rest.',
  score: makeScorer(liftPalette, (t, edited) => {
    const y = linear(t, edited ? [[0, 104], [1, 20], [2, 20], [3, 104]] : [[0, 116], [1.5, 32], [3, 116]]);
    return [rect(1, 94, 16, 8, 148), rect(1, 218, 16, 8, 148), rect(2, 113, y, 94, edited ? 52 : 40),
      rect(3, 123, y + 8, 46, 16), circle(4, 191, y + 16, 5)];
  }, [
    ['Фон', [0], times], ['Направляющие', [1], times], ['Кабина в крайних позах', [2], [0, 1.5, 3]],
    ['Кабина между крайними позами', [2], [0.5, 1, 2, 2.5]], ['Окно', [3], times], ['Сигнальная лампа', [4], times],
  ]),
};

const barsPalette = ['#172A38', '#598099', '#F29754', '#75CFBE'];
const bars = {
  id: 'wave', title: 'Волна индикаторов',
  brief: common + ' Background #172A38. Draw one horizontal baseline #598099 at (26,145), width 268, height 4. ' +
    'Six vertical rectangles sit on it, their bottom edges always at y=145. Number them 0 through 5 from left to right. ' +
    'Bar i has left x=40+42*i, width 24. Even indices are #F29754, odd indices #75CFBE. ' +
    'Rest height is 20. Each bar starts rising at time i*0.25 seconds, reaches height 92 after 0.5s, ' +
    'and returns to height 20 in the next 0.5s. It stays at rest before and after that one pulse.',
  edit: 'Send the wave from right to left instead, so bar i starts at (5-i)*0.25 seconds. ' +
    'Set peak height to 112 for even indices and 72 for odd indices. Preserve the rise and fall durations, baseline, spacing, colors and rest height.',
  score: makeScorer(barsPalette, (t, edited) => {
    const shapes = [rect(1, 26, 145, 268, 4)];
    for (let i = 0; i < 6; i++) {
      const dt = t - (edited ? 5 - i : i) * 0.25;
      const peak = edited ? (i % 2 ? 72 : 112) : 92;
      const h = 20 + (peak - 20) * Math.max(0, 1 - 2 * Math.abs(dt - 0.5));
      shapes.push(rect(2 + i % 2, 40 + 42 * i, 145 - h, 24, h));
    }
    return shapes;
  }, [
    ['Фон', [0], times], ['Опорная линия', [1], times], ['Чётные столбцы в покое', [2], [0, 2.5, 3]],
    ['Нечётные столбцы в покое', [3], [0, 2.5, 3]], ['Движение чётных столбцов', [2], [0.5, 1, 1.5, 2]],
    ['Движение нечётных столбцов', [3], [0.5, 1, 1.5, 2]],
  ]),
};

const planePalette = ['#C8E6EA', '#BA4B32', '#EB9250', '#FFFAE9'];
const plane = {
  id: 'plane', title: 'Бумажный самолёт',
  brief: common + ' A paper airplane crosses a cloud against the #C8E6EA sky. ' +
    'In local coordinates the red #BA4B32 body is a closed polygon (-18,-8),(20,0),(-18,10),(-9,0). ' +
    'On top draw the orange #EB9250 wing triangle (-9,0),(20,0),(-18,10). ' +
    'Translate both shapes together without rotation. The local origin visits (44,124) at 0s, (160,64) at 1.5s, and (276,104) at 3s. ' +
    'In front of the airplane draw a stationary #FFFAE9 cloud, the union of a rectangle at (120,56) of size 80 by 24 ' +
    'and two circles with centers (144,55) and (169,50) and radii 18 and 23 respectively.',
  edit: 'Reroute the plane below the cloud. Keep its start, finish, local artwork and draw order. Replace its single middle waypoint ' +
    'with two waypoints: (124,112) at 1s and (196,112) at 2s. Interpolate each leg linearly. Keep the cloud fixed.',
  score: makeScorer(planePalette, (t, edited) => {
    const x = linear(t, edited ? [[0, 44], [1, 124], [2, 196], [3, 276]] : [[0, 44], [1.5, 160], [3, 276]]);
    const y = linear(t, edited ? [[0, 124], [1, 112], [2, 112], [3, 104]] : [[0, 124], [1.5, 64], [3, 104]]);
    return [polygon(1, [[-18, -8], [20, 0], [-18, 10], [-9, 0]], x, y),
      polygon(2, [[-9, 0], [20, 0], [-18, 10]], x, y), rect(3, 120, 56, 80, 24),
      circle(3, 144, 55, 18), circle(3, 169, 50, 23)];
  }, [
    ['Небо', [0], times], ['Облако', [3], times], ['Корпус в начале и конце', [1], [0, 3]],
    ['Крыло в начале и конце', [2], [0, 3]], ['Путь самолёта', [1, 2], [0.5, 1, 2, 2.5]],
    ['Положение относительно облака в середине', [1, 2, 3], [1.5]],
  ]),
};

export const cases = [lift, bars, plane];
