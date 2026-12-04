export const models = ['gpt-6-luna', 'gpt-6.2-sol'];
export const effort = 'high';
export const outputLimit = 3000;
export const duration = 6;
export const feet = {
  left: { start: { x: 106, y: 128 }, to: { x: 143, y: 124 }, height: 15 },
  right: { start: { x: 94, y: 134 }, to: { x: 169, y: 128 }, height: 19 },
};
export const variants = {
  original: { response: 2.4 },
  retimed: { response: 3.1 },
};

const brief = `Two feet of a shorebird cross the tide line onto two stones. The camera, illustrated bird, background, stones, foot rig and renderer are shared and fixed. Author only the translations of the two foot groups in world units. Positive y is down. The film spans 0 to 6 seconds.

The left foot starts at (106,128), lifts at 0.8 seconds and lands at (143,124) at 1.8 seconds. Its midpoint rises 15 units above the midpoint of the two poses. The right foot starts at (94,134), lifts on the timing cue response and lands at (169,128) 1.4 seconds later. Its midpoint rises 19 units above the midpoint of the two poses. Keep each foot at its original position until lift and precisely on its stone from landing onward. The pause between steps and the final two-foot hold are deliberate.

During each swing, p = (t - lift) / (land - lift). Interpolate x and the unraised y between start and end using the weight p*p*(3 - 2*p), then subtract height*sin(pi*p)^2 from y. Keep the two foot motions independent. The normal cue is response=2.4. The editor will change only that external cue to 3.1. The same submitted source must take the edit, moving the entire right swing by 0.7 seconds while the left swing, plants, height and duration remain intact. Sampling can occur in any order at fractional times.

Return only the complete submission in the required method format. You have one response and all the information you need. Do not call tools, open files, or use external sources. No explanation, dependencies, imports, renderer or artistic work. The editor checks executable correctness independently of an additional 3000-output-token acceptance mark; output may be evaluated even if above that mark.`;

const operation = `The native footfalls operation takes a map with keys left and right, one per foot layer. Each value is {start:{x,y},steps:[{lift,land,to:{x,y},height}]}. The runtime implements the swing profile above. A time may be a number in seconds, a cue name string, or {event: "cueName", offset: seconds}. The harness supplies the response event definition, maps the two layers to the shared art, and owns the rest of the project.`;

export const methods = {
  nsl: `Write an NSL actor fragment as strict JSON. Return {"footfalls": <map>}. ${operation}`,
  'js-api': `Write one plain JavaScript function expression, api => { ... }, making one call api.footfalls(map) to set the actor's motion. Use JavaScript variables and helpers as desired. No return value is needed. ${operation}`,
  'svg-js': `Write one plain JavaScript function expression, (t, events) => { ... }, computing SVG group translations for the two feet. Return {left:{x,y},right:{x,y}}. Each pair is the x,y in a translate(x y) transform. The renderer applies these translations to the shared art. Read the changing cue from events.response when computing the right foot. Use plain JavaScript and Math. The harness provides no animation primitives for this method.`,
};

export function prompt(method) {
  return `${brief}\n\n${methods[method]}\n`;
}

function reference({ start, to, height }, lift, land, t) {
  if (t <= lift) return start;
  if (t >= land) return to;
  const p = (t - lift) / (land - lift);
  const weight = 3 * p ** 2 - 2 * p ** 3;
  const liftY = height * (1 - Math.cos(2 * Math.PI * p)) / 2;
  return {
    x: start.x + (to.x - start.x) * weight,
    y: start.y + (to.y - start.y) * weight - liftY,
  };
}

export function oracle(events) {
  return Object.entries(feet).map(([foot, geometry]) => {
    const [lift, land] = foot === 'left' ? [0.8, 1.8] : [events.response, events.response + 1.4];
    const middle = (lift + land) / 2;
    const times = {
      plant: [lift - 0.001, 0, lift * 0.413],
      endpoints: [land, lift],
      clearance: [middle],
      swing: [0.817, 0.007, 0.277, 0.451, 0.989].map(p => lift + (land - lift) * p),
      hold: [duration, land + 0.001, (land + duration) / 2],
    };
    return { foot, phases: Object.fromEntries(Object.entries(times).map(([phase, samples]) =>
      [phase, samples.map(t => ({ t, expected: reference(geometry, lift, land, t) }))])) };
  });
}

export const tolerance = 1e-6;
