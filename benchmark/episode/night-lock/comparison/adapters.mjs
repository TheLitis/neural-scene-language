import { createContext, Script } from 'node:vm';
import { compileDrawnAsset, drawDrawnAsset, poseDrawnAsset } from '../../../../src/drawn-art.mjs';
import { compileProject } from '../../../../src/project.mjs';
import { nightLock } from '../film.mjs';

export const methods = Object.freeze(['nsl', 'svg-js', 'js-api']);
export const sharedAssets = nightLock.assets;
export const format = Object.freeze({ width: 960, height: 540, fps: 24, duration: 12, background: '#101b2c' });

const identifier = /^[A-Za-z_][\w-]*$/;
const contextOptions = { codeGeneration: { strings: false, wasm: false } };
const frameCall = new Script('submission.frame(sampleTime)');
const inspectCall = new Script("typeof submission.inspect === 'function' ? submission.inspect() : {}");

function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function validTime(time, duration) {
  assert(Number.isFinite(time) && time >= 0 && time <= duration, 'Frame time is outside the episode');
}

function sharedProject(project, sharedAssets, format) {
  assert(project && typeof project === 'object' && !Array.isArray(project), 'Expected a project object');
  assert(!Object.hasOwn(project, 'assets'), 'Use the shared assets by name');
  for (const [field, value] of Object.entries(format)) {
    assert(!Object.hasOwn(project, field) || project[field] === value, `The comparison fixes ${field} to ${value}`);
  }
  return compileProject({ ...project, ...format, assets: sharedAssets });
}

function createDirector() {
  const project = {
    events: Object.create(null), points: Object.create(null), actors: [], shots: [],
    contacts: [], attachments: [], conditions: [], visibility: [],
  };
  const token = Object.freeze({});
  let closed = false;
  const register = (field, name, value) => {
    assert(!closed, 'The director is finished');
    assert(!Object.hasOwn(project[field], name), `Duplicate ${field} name ${name}`);
    project[field][name] = value;
  };
  const add = (field, value) => {
    assert(!closed, 'The director is finished');
    project[field].push(value);
  };
  return {
    project,
    token,
    api: Object.freeze({
      event: (name, time) => register('events', name, time),
      point: (name, x, y) => register('points', name, { x, y }),
      actor: (id, asset, options = {}) => add('actors', { ...options, id, asset }),
      shot: (id, start, camera, options = {}) => add('shots', { ...options, id, start, camera }),
      contact: rule => add('contacts', rule),
      attachment: rule => add('attachments', rule),
      order: (before, after, minGap = 0) => add('conditions', { before, after, minGap }),
      visibility: rule => add('visibility', rule),
      finish() {
        assert(!closed, 'The director is finished');
        closed = true;
        return token;
      },
    }),
  };
}

function viewOf(value, worldWidth) {
  const { x = 0, y = 0, width = worldWidth } = value ?? {};
  assert([x, y, width].every(Number.isFinite) && width > 0, 'Invalid camera');
  return { x, y, width };
}

function sharedPose(art, assetId, transform, parts) {
  const asset = art.get(assetId);
  assert(asset, `Unknown shared asset ${assetId}`);
  return poseDrawnAsset(asset, transform, parts);
}

function svgFromFrame({ viewport, drawn }, format, prefix = 'frame') {
  const { x, y, width } = viewport;
  const height = width * (format.height / format.width);
  const bounds = { x, y, width, height };
  const artwork = drawn.map(([, pose], index) => drawDrawnAsset(pose, `${prefix}-actor${index}`, bounds)).join('');
  const background = `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${format.background}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${format.width}" height="${format.height}" viewBox="${x} ${y} ${width} ${height}">${background}${artwork}</svg>`;
}

function plainScene(context, art, format) {
  const frame = time => {
    validTime(time, format.duration);
    context.sampleTime = time;
    const raw = structuredClone(frameCall.runInContext(context, { timeout: 1000 }));
    assert(raw?.time === time && Array.isArray(raw.actors), 'Return the result of api.frame(t, camera, actors)');
    const actorIds = new Set();
    const drawn = raw.actors.map(({ id, asset, transform, parts }) => {
      assert(typeof id === 'string' && identifier.test(id) && !actorIds.has(id), `Invalid or duplicated actor id ${id}`);
      actorIds.add(id);
      return [id, sharedPose(art, asset, transform, parts)];
    });
    return { time, shot: raw.shot, viewport: viewOf(raw.viewport, format.width), drawn };
  };
  return {
    ...format,
    frame,
    svg: (time, prefix) => svgFromFrame(frame(time), format, prefix),
    inspect: () => structuredClone(inspectCall.runInContext(context, { timeout: 1000 })),
  };
}

function compileJavaScript(method, source, art, format, compileScene) {
  const director = method === 'js-api' ? createDirector() : undefined;
  const api = director ? { direct: () => director.api } : {
    frame: (time, viewport, actors, shot) => ({ time, viewport, actors, shot }),
    anchor: (asset, name, transform, parts) => {
      const anchor = sharedPose(art, asset, transform, parts).anchors;
      assert(Object.hasOwn(anchor, name), `Unknown anchor ${asset}.${name}`);
      return { ...anchor[name] };
    },
  };
  // The model's generated source is a trusted study input. The VM bounds
  // ordinary evaluation time and avoids injecting unrelated benchmark APIs.
  const context = createContext({ api: Object.freeze(api) }, contextOptions);
  const expression = source.replace(/;\s*$/, '');
  const script = new Script(`const submission = (${expression}\n)(api); submission`);
  const submission = script.runInContext(context, { timeout: 3000 });
  if (director) {
    assert(submission === director.token, 'Return d.finish() from the JavaScript director');
    return compileScene(structuredClone(director.project));
  }
  assert(submission && typeof submission.frame === 'function', 'Return an object with frame(t)');
  return plainScene(context, art, format);
}

export function createStudyAdapters(sharedAssets, format) {
  const fixedFormat = Object.freeze({ ...format });
  const art = new Map(Object.entries(sharedAssets).map(([id, asset]) => [id, compileDrawnAsset(asset, id)]));
  const compileScene = project => sharedProject(project, sharedAssets, fixedFormat);
  function compileSubmission(method, source) {
    assert(methods.includes(method), `Unknown comparison method ${method}`);
    assert(typeof source === 'string' && source.trim(), 'Missing submission source');
    const input = source.trim();
    return method === 'nsl' ? compileScene(JSON.parse(input)) : compileJavaScript(method, input, art, fixedFormat, compileScene);
  }
  return { compileSubmission, methods, sharedAssets, format: fixedFormat };
}

export const { compileSubmission } = createStudyAdapters(sharedAssets, format);

const sharedOperations = `Time is seconds, an event name, or {event:"eventName",offset:delta}. A path is ordered keys {at,x,y,ease?} or {at,to,anchor?,ease?}. The destination 'to' is a world point name or actor.anchor; optional local 'anchor' aligns that anchor there. An actor accepts transform (x,y,rotation,scaleX,scaleY,opacity), parts (named rig layer overrides) and tracks like {"parts.head.rotation":[{at:0,value:0},{at:5,value:10}]}. Ease is linear, smooth, in, out or hold, set on the outgoing key. Path controls root position; do not also track root x/y.
Camera is {x,y,width} in world units, with the top-left at x,y. Shots are ordered by start; 'moveTo' optionally interpolates the camera. A shot cue is {event,before,after}. Contact {id,actor,anchor,chain:[upperLayer,lowerLayer],to,start,end,approach?,release?,bend?} rotates a two-segment limb. 'to' is a named world point or actor.anchor. Optional approach and release are smooth blend durations in seconds. 'bend' can be 1 or -1. Attachment {actor,anchor,to,start,end} fixes a prop to actor.anchor; matching path keys are required at start and end. Visibility {id,target:"actor.anchor",start,end,margin,radius,minInk,maxCoverage,occluders:["actor","actor.layer"]} checks actual shared art in the camera at the protected frames. Multiple non-overlapping contacts can drive one limb.`;

export const methodInstructions = Object.freeze({
  nsl: `Write an NSL project as strict JSON. The harness injects the fixed output format and all shared assets. Output only an object with events {name:time}, points {name:{x,y}}, actors [{id,asset,transform?,path?,parts?,tracks?}], shots [{id,start,camera,moveTo?,cues?}], contacts, visibility, and optional attachments and conditions [{before,after,minGap}]. Asset names refer to the shared art. ${sharedOperations}`,
  'js-api': `Write an expression api => { const d = api.direct(); ...; return d.finish(); }. Use JavaScript variables, helpers and loops to author operations on d. Constructors: d.event(name,time); d.point(name,x,y); d.actor(id,asset,{transform?,path?,parts?,tracks?}); d.shot(id,start,camera,{moveTo?,cues?}); d.contact(rule); d.attachment(rule); d.order(before,after,minGap=0); d.visibility(rule). The optional actor and shot option objects can be omitted. ${sharedOperations}`,
  'svg-js': `Write an expression api => { ...; return { frame(t) { ...; return api.frame(t,camera,actors); } }; }. Ordinary SVG + JavaScript: compute actor motion, kinematics and camera in your own JavaScript. No imports, DOM, stored footage or preexisting scene solver. The harness supplies low-level posing of the shared SVG vector artwork. Each call to frame(t) must be deterministic and return api.frame(t,{x,y,width},[{id,asset,transform?,parts?}, ...]); camera x,y is top-left in world units, order is back to front, 'asset' names the shared art. Root transform includes x,y,rotation,scaleX,scaleY,opacity; 'parts' maps each rig layer to local transform overrides such as {forearm:{rotation:15}}. api.anchor(asset,name,transform?,parts?) returns the evaluated world {x,y} of a specified art anchor. Units are scene coordinates and degrees. Provide inspect(){return {events:{...},points:{...}}} if useful. You may implement your own inverse kinematics and guards; the low-level renderer provides neither.`,
});
