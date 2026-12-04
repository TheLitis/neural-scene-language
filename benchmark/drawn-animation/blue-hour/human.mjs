import { humanArtwork } from './human-ink.mjs';
import { at as time } from './timing.mjs';

const loadEase = [[0, 0], [.21, .08], [.52, .43], [.79, .84], [1, 1]];
const reachEase = [[0, 0], [.21, .04], [.48, .42], [.73, .8], [.92, .975], [1, 1]];
const radians = 180 / Math.PI;
const downAxis = ([x, y], [toX, toY]) => Math.atan2(x - toX, toY - y) * radians;
const upAxis = ([x, y], [toX, toY]) => Math.atan2(toX - x, y - toY) * radians;

function samplePose({
  hip, backHip, jacket, head, nearKnee, farKnee, shoulders, elbow, hand, farShoulder, farElbow, lap,
  scarf,
}) {
  const nearBoot = [364, 389.5];
  const farBoot = [309, 389.5];
  const wrist = ([x, y, roll], length) => {
    const turn = roll / radians;
    return [x - length * Math.cos(turn), y - length * Math.sin(turn)];
  };
  return {
    farBoot: [...farBoot, 0],
    nearBoot: [...nearBoot, 0],
    farThigh: [...backHip, downAxis(backHip, farKnee)],
    farShin: [...farKnee, downAxis(farKnee, farBoot)],
    thigh: [...hip, downAxis(hip, nearKnee)],
    shin: [...nearKnee, downAxis(nearKnee, nearBoot)],
    spine: [...jacket, upAxis(hip, jacket)],
    pelvis: [...hip, upAxis(hip, jacket) * .32],
    head,
    scarfTail: [...scarf, 0],
    farUpper: [...farShoulder, downAxis(farShoulder, farElbow)],
    farForearm: [...farElbow, downAxis(farElbow, wrist(lap, 15))],
    lapHand: lap,
    upper: [...shoulders, downAxis(shoulders, elbow)],
    forearm: [...elbow, downAxis(elbow, wrist(hand, 19))],
    reach: hand,
  };
}

function poseTracks(rows) {
  return Object.fromEntries(Object.keys(rows[0].pose).flatMap(part => ['x', 'y', 'rotation'].map((property, i) => [
    `parts.${part}.${property}`,
    rows.map(({ at, ease, pose }) => ({ at, value: pose[part][i], ease })),
  ])));
}

const standing = {
  hip: [349, 279], backHip: [330, 278], jacket: [352, 217], head: [368, 201, -5],
  nearKnee: [358, 337], farKnee: [323, 334], shoulders: [363, 221],
  elbow: [367, 270], hand: [373, 326, 90], farShoulder: [331, 222], farElbow: [320, 266],
  lap: [331, 315, 79], scarf: [323, 220],
};

const crouching = {
  hip: [329, 328], backHip: [311, 325], jacket: [378, 273], head: [414, 268, 18],
  nearKnee: [385, 335], farKnee: [352, 333], shoulders: [390, 272],
  elbow: [432, 315], hand: [510, 309, -3], farShoulder: [361, 275], farElbow: [360, 312],
  lap: [396, 329, 20], scarf: [352, 265],
};

export function humanProject({ handX = 510, handY = 309 } = {}) {
  const approachEnd = 'approach', touch = 'touch';
  const notice = time(.68);
  const weight = time(1.15);
  const descend = time(1.68);
  const absorb = time(2.18);
  const unfold = time(2.88);
  const offered = time(3.16);
  const sniff = time(3.53);
  const follow = time(4.05);
  const easeBack = time(4.99);
  const dx = handX - 510;
  const dy = handY - 309;
  const retake = (x, y, roll, weight = 1) => [x + dx * weight, y + dy * weight, roll];
  const offer = (hand, extra = {}) => ({
    ...crouching, elbow: [432 + dx * .52, 315 + dy * .64], hand, ...extra,
  });
  const pose = (at, ease, authored) => ({ at, ease, pose: samplePose(authored) });
  const rows = [
    pose(0, 'smooth', standing),
    pose(time(.41), 'smooth', { ...standing, jacket: [352.4, 216], head: [368.7, 199.7, -6], scarf: [322.5, 219.4] }),
    pose(notice, 'smooth', { ...standing, jacket: [353, 216], head: [372, 203, 5],
      shoulders: [364, 220], elbow: [367, 269], hand: [373, 324, 90] }),
    pose(weight, loadEase, { ...standing, hip: [348, 280], backHip: [331, 280], jacket: [355, 218],
      head: [374, 204, 12], nearKnee: [360, 337], farKnee: [324, 333], shoulders: [367, 223],
      elbow: [370, 272], hand: [380, 326, 82], farElbow: [322, 267], lap: [336, 312, 68], scarf: [326, 220] }),
    pose(descend, 'smooth', {
      hip: [342, 305], backHip: [324, 303], jacket: [364, 244], head: [388, 230, 15],
      nearKnee: [374, 339], farKnee: [337, 337], shoulders: [373, 247], elbow: [388, 291],
      hand: [409, 340, 64], farShoulder: [344, 246], farElbow: [343, 288], lap: [369, 328, 51], scarf: [332, 235],
    }),
    pose(absorb, 'smooth', {
      hip: [330, 329], backHip: [311, 326], jacket: [371, 275], head: [401, 267, 23],
      nearKnee: [385, 335], farKnee: [352, 333], shoulders: [381, 275], elbow: [409, 315],
      hand: [446, 348, 42], farShoulder: [356, 275], farElbow: [354, 314], lap: [389, 334, 26], scarf: [339, 255],
    }),
    pose(approachEnd, reachEase, {
      hip: [328, 328], backHip: [310, 325], jacket: [376, 273], head: [409, 268, 22],
      nearKnee: [386, 335], farKnee: [352, 333], shoulders: [385, 274], elbow: [423 + dx * .22, 319 + dy * .24],
      hand: retake(471, 337, 23, .42), farShoulder: [360, 275], farElbow: [358, 313],
      lap: [394, 331, 20], scarf: [348, 266],
    }),
    pose(unfold, 'linear', offer(retake(487, 326, 12, .68), { jacket: [377, 274], head: [412, 270, 20],
      elbow: [429 + dx * .35, 316 + dy * .41], shoulders: [387, 274], scarf: [351, 268] })),
    pose(offered, 'smooth', offer(retake(507.5, 309.6, -7, .99), { head: [413, 267.4, 17.4], scarf: [353, 269] })),
    pose(sniff, 'smooth', offer(retake(508.2, 309.25, -5), { head: [415.2, 269.3, 21], jacket: [378.6, 273.8],
      shoulders: [388.8, 273.2], scarf: [352, 268] })),
    pose(touch, 'out', offer(retake(510, 309, 4), { head: [416, 269, 20.5], shoulders: [391, 273.5] })),
    pose(time(3.84), 'out', offer(retake(511.3, 305.4, -2.7), { head: [416, 268, 18.5],
      jacket: [378.3, 272.6], shoulders: [391, 272.6] })),
    pose(follow, 'smooth', offer(retake(513, 304, -8), { head: [415.9, 266.5, 17.6], jacket: [378.4, 272.2],
      shoulders: [390.2, 272.2], elbow: [434 + dx * .52, 313 + dy * .64], lap: [396, 328, 20], scarf: [352, 267.3] })),
    pose(time(4.4), 'smooth', offer(retake(511.6, 306.7, -.5), { head: [414.2, 267, 16],
      shoulders: [387.5, 273.2], elbow: [432 + dx * .52, 316 + dy * .64], lap: [395, 329, 21], scarf: [351.2, 267.6] })),
    pose(easeBack, 'smooth', offer(retake(497.2, 320.6, 14), { head: [411.7, 268.6, 14.8], jacket: [375.4, 273.9],
      shoulders: [385, 274.2], elbow: [423.5 + dx * .52, 319 + dy * .64], lap: [394.8, 329.4, 21], scarf: [349.4, 266] })),
    pose(6, 'hold', offer(retake(496.9, 321.1, 16), { head: [411.5, 270, 16], jacket: [374.9, 275.4],
      shoulders: [384.7, 275.2], elbow: [423.1 + dx * .52, 320 + dy * .64], lap: [394, 330, 21], scarf: [349, 267.4] })),
  ];
  return {
    assets: { humanArt: humanArtwork() },
    actors: [{
      id: 'human', asset: 'humanArt', tracks: poseTracks(rows),
      exposures: {
        head: [
          { at: time(.39), drawing: 'default' }, { at: notice, drawing: 'watch', interpolation: 'morph', ease: 'smooth' },
          { at: time(1.98), drawing: 'watch' }, { at: time(2.06), drawing: 'blink', interpolation: 'morph' },
          { at: time(2.145), drawing: 'watch', interpolation: 'morph' },
          { at: touch, drawing: 'watch' }, { at: time(3.93), drawing: 'tender', interpolation: 'morph', ease: 'smooth' },
          { at: easeBack, drawing: 'tender' }, { at: time(5.05), drawing: 'blink', interpolation: 'morph' },
          { at: time(5.12), drawing: 'tender', interpolation: 'morph' },
        ],
        reach: [
          { at: approachEnd, drawing: 'default' }, { at: offered, drawing: 'open', interpolation: 'morph', ease: 'smooth' },
          { at: sniff, drawing: 'open' }, { at: touch, drawing: 'contact', interpolation: 'morph', ease: 'smooth' },
          { at: time(4.27), drawing: 'contact' }, { at: easeBack, drawing: 'default', interpolation: 'morph', ease: 'smooth' },
        ],
      },
    }],
  };
}
