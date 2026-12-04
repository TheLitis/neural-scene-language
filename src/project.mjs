import { compileDrawnAsset, DRAWN_TRANSFORM_DEFAULTS, DRAWN_TRANSFORM_FIELDS, drawDrawnAsset, poseDrawnAsset } from './drawn-art.mjs';
import { compileContactChain, solveContactChain } from './project-contact.mjs';
import { compileDrawingOverrides, sampleDrawingOverride } from './project-drawing-retake.mjs';
import { compileExposures, describeDrawing, sampleExposure } from './project-exposures.mjs';
import { compileFootfalls, sampleFootfall } from './project-footfalls.mjs';
import { compileLighting } from './project-lighting.mjs';
import { baseEasings as easings, compileEasing, compilePerformance } from './project-performance.mjs';
import { checkVisibility, compileVisibility } from './project-visibility.mjs';
import { rational as q } from './rational.mjs';

const namePattern = /^[A-Za-z_][\w-]*$/;
const transformKeys = new Set(DRAWN_TRANSFORM_FIELDS);
function assert(ok, message) {
  if (!ok) throw new RangeError(message);
}

function object(value, label) {
  assert(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  return value;
}

function list(value, label) {
  assert(Array.isArray(value), `${label} must be an array`);
  return value;
}

function name(value, label) {
  assert(typeof value === 'string' && namePattern.test(value), `${label} must be an identifier`);
  return value;
}

function paletteColor(value, label) {
  assert(typeof value === 'string' && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value),
    `${label} must be a hex color`);
  return value;
}

function named(items, label) {
  const index = new Map();
  for (const item of list(items, label)) {
    const id = name(object(item, label).id, `${label} item id`);
    assert(!index.has(id), `Duplicate ${label} id ${id}`);
    index.set(id, item);
  }
  return index;
}

function number(value, label) {
  assert(Number.isFinite(value), `${label} must be a finite number`);
  return value;
}

function transformValue(key, value, label) {
  number(value, label);
  assert(key !== 'opacity' || (value >= 0 && value <= 1), `${label} must be between 0 and 1`);
  return value;
}

function transform(fields, label) {
  return Object.fromEntries(Object.entries(object(fields, label)).map(([key, value]) => {
    assert(transformKeys.has(key), `Unknown transform property ${label}.${key}`);
    return [key, transformValue(key, value, `${label}.${key}`)];
  }));
}

function keys(items, stamp, label, compileKey) {
  const timeline = list(items, label).map(item => {
    const key = object(item, label);
    const exact = stamp(key.at, label);
    return { ...compileKey(key), exact, time: q.toNumber(exact),
      ease: compileEasing(key.ease === undefined ? 'linear' : key.ease, label) };
  });
  assert(timeline.length > 0, `${label} needs at least one key`);
  for (let i = 1; i < timeline.length; i++) {
    assert(timeline[i].time > timeline[i - 1].time, `${label} keys must increase after resolving events`);
  }
  return timeline;
}

function interval(timeline, time) {
  const i = timeline.findIndex(key => key.time > time);
  if (i === 0) return [timeline[0], timeline[0], 0];
  if (i === -1) return [timeline.at(-1), timeline.at(-1), 0];
  const from = timeline[i - 1];
  const to = timeline[i];
  return [from, to, from.ease((time - from.time) / (to.time - from.time))];
}

function mix(a, b, weight) {
  return a * (1 - weight) + b * weight;
}

function point(value, label) {
  const { x, y } = object(value, label);
  return { x: number(x, `${label}.x`), y: number(y, `${label}.y`) };
}

function contactWeight({ enter, from, until, leave }, at) {
  if (at < enter || at > leave) return 0;
  if (at < from) return easings.smooth((at - enter) / (from - enter));
  if (at > until) return easings.smooth((leave - at) / (leave - until));
  return 1;
}

function layerDescends(layers, part, ancestor) {
  for (let id = part; id !== undefined; id = layers.get(id).parent) {
    if (id === ancestor) return true;
  }
  return false;
}

function contactSamples(contact, fps) {
  const { enter, from, until, leave } = contact;
  const samples = new Set([enter, from, until, leave]);
  const firstFrame = Math.ceil(enter * fps);
  const endFrame = Math.ceil(leave * fps);
  assert(Number.isSafeInteger(endFrame), `Contact ${contact.id} exceeds the supported frame index`);
  for (let frame = firstFrame; frame < endFrame; frame++) {
    samples.add(frame / fps);
  }
  return samples;
}

function camera(value, width, aspect, destination, label) {
  const spec = object(value, label);
  const result = {
    x: number(spec.x ?? 0, `${label}.x`),
    y: number(spec.y ?? 0, `${label}.y`),
    width: number(spec.width ?? width, `${label}.width`),
  };
  const height = result.width * aspect;
  assert(result.width > 0 && height > 0 && Number.isFinite(height), `${label} must have finite positive dimensions`);
  if (spec.focus !== undefined && spec.focus !== null) {
    result.focus = destination(spec.focus, `${label} focus`);
    result.screenX = number(spec.screenX ?? 0.5, `${label}.screenX`);
    result.screenY = number(spec.screenY ?? 0.5, `${label}.screenY`);
    assert([result.screenX, result.screenY].every(value => value >= 0 && value <= 1),
      `${label} screen coordinates must be between 0 and 1`);
  }
  return result;
}

function compileShots(specs, stamp, duration, width, aspect, minimum, destination) {
  const groups = new Set();
  const cuts = [];
  let members = [];
  function flush() {
    cuts.push(...members.sort((a, b) => q.cmp(a.exact, b.exact)));
    members = [];
  }
  for (const [id, spec] of named(specs, 'shot')) {
    const exact = stamp(spec.start, `Shot ${id}`);
    const group = spec.group === undefined ? undefined : name(spec.group, `Shot ${id} group`);
    const cameraSpec = object(spec.camera ?? {}, `Shot ${id} camera`);
    const from = camera(cameraSpec, width, aspect, destination, `Shot ${id} camera`);
    assert(spec.cameraKeys === undefined || spec.moveTo === undefined, `Shot ${id} cannot combine cameraKeys and moveTo`);
    const cameraKeys = spec.cameraKeys === undefined ? undefined : keys(spec.cameraKeys, stamp,
      `Shot ${id} cameraKeys`, key => camera({ ...cameraSpec, ...key }, width, aspect, destination, `Shot ${id} camera key`));
    const move = cameraKeys ? undefined : camera({ ...cameraSpec, ...object(spec.moveTo ?? {}, `Shot ${id} moveTo`) },
      width, aspect, destination, `Shot ${id} moveTo`);
    const cues = list(spec.cues ?? [], `Shot ${id} cues`);
    const cut = { id, group, exact, start: q.toNumber(exact), from, move, cameraKeys, cues };
    if (members.length && group !== members[0].group) flush();
    if (group === undefined) {
      cuts.push(cut);
    } else {
      if (!members.length) {
        assert(!groups.has(group), `Shot group ${group} must be contiguous`);
        groups.add(group);
      }
      members.push(cut);
    }
  }
  flush();
  assert(cuts.length && q.cmp(cuts[0].exact, q.zero) === 0, 'First shot must start at zero');
  for (let i = 0; i < cuts.length; i++) {
    const shot = cuts[i];
    const next = cuts[i + 1];
    const end = next?.exact ?? duration;
    assert(q.cmp(q.sub(end, shot.exact), minimum) >= 0 && q.cmp(end, shot.exact) > 0,
      `Shot ${shot.id} violates fixed order or minimum duration before ${next?.id ?? 'episode end'}`);
    shot.end = q.toNumber(end);
    assert(shot.end > shot.start, `Shot ${shot.id} is too short for the renderer`);
    if (shot.cameraKeys) {
      assert(q.cmp(shot.cameraKeys[0].exact, shot.exact) === 0, `Shot ${shot.id} needs a camera key at its start`);
      assert(q.cmp(shot.cameraKeys.at(-1).exact, end) <= 0, `Shot ${shot.id} has a camera key after its end`);
    }
    for (const cue of shot.cues) {
      const { event, before = 0, after = 0 } = object(cue, `Shot ${shot.id} cue`);
      const at = stamp(name(event, `Shot ${shot.id} cue event`), `Shot ${shot.id} cue`);
      const lead = number(before, `Shot ${shot.id} cue before`);
      const tail = number(after, `Shot ${shot.id} cue after`);
      assert(lead >= 0 && tail >= 0, `Shot ${shot.id} cue margins must be nonnegative`);
      assert(q.cmp(q.sub(at, shot.exact), q.from(lead)) >= 0 && q.cmp(at, end) < 0 &&
        q.cmp(q.sub(end, at), q.from(tail)) >= 0,
      `Shot ${shot.id} needs ${lead}s before and ${tail}s after cue ${event}`);
    }
  }
  return cuts;
}

export function compileProject(source) {
  const project = structuredClone(object(source, 'Project'));
  const { width, height, fps, duration } = project;
  for (const [label, value, max] of [['width', width, 8192], ['height', height, 8192], ['fps', fps, 240]]) {
    assert(Number.isInteger(value) && value > 0 && value <= max, `${label} must be an integer from 1 to ${max}`);
  }
  assert(number(duration, 'duration') > 0, 'duration must be positive');
  const horizon = q.from(duration);
  const background = project.background ?? '#10151d';
  assert(typeof background === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(background),
    'background must be a hex color');
  const minShotDuration = number(project.minShotDuration ?? 0.25, 'minShotDuration');
  assert(minShotDuration >= 0, 'minShotDuration must be nonnegative');
  function bounded(time, label) {
    assert(q.cmp(time, q.zero) >= 0 && q.cmp(time, horizon) <= 0, `${label} is outside the episode`);
    return time;
  }
  const events = new Map(Object.entries(object(project.events, 'Events')).map(([id, value]) =>
    [name(id, 'Event id'), bounded(q.from(number(value, `Event ${id}`)), `Event ${id}`)]));
  function event(id) {
    assert(events.has(id), `Unknown event ${id}`);
    return events.get(id);
  }
  function stamp(value, label) {
    if (typeof value === 'number') return bounded(q.from(number(value, label)), label);
    if (typeof value === 'string') return event(value);
    const ref = object(value, `${label} time reference`);
    const offset = q.from(number(ref.offset ?? 0, `${label} offset`));
    if (ref.between !== undefined) {
      const span = list(ref.between, `${label} event span`);
      assert(span.length === 2 && ref.event === undefined, `${label} needs two events for an interval time`);
      const start = event(span[0]);
      const end = event(span[1]);
      const fraction = number(ref.fraction, `${label} fraction`);
      assert(q.cmp(end, start) > 0 && fraction >= 0 && fraction <= 1, `${label} has an invalid event span or fraction`);
      const relative = q.mul(q.sub(end, start), q.from(fraction));
      return bounded(q.add(q.add(start, relative), offset), label);
    }
    return bounded(q.add(event(ref.event), offset), label);
  }
  for (const item of list(project.conditions ?? [], 'Conditions')) {
    const { before, after, minGap = 0 } = object(item, 'Condition');
    assert(number(minGap, 'Condition minGap') >= 0, 'Condition minGap must be nonnegative');
    const gap = q.sub(event(after), event(before));
    assert(q.cmp(gap, q.zero) > 0 && q.cmp(gap, q.from(minGap)) >= 0,
      `Event ${after} must follow ${before} by at least ${minGap}s`);
  }
  const aspect = height / width;
  const palette = new Map(project.palette === undefined ? [] : Object.entries(object(project.palette, 'Palette'))
    .map(([id, value]) => [name(id, 'Palette slot'), paletteColor(value, `Palette slot ${id}`)]));
  const assets = new Map(Object.entries(object(project.assets, 'Assets')).map(([id, asset]) => {
    name(id, 'Asset id');
    return [id, { art: compileDrawnAsset(asset, id, palette), spec: asset }];
  }));
  const actors = named(project.actors, 'actor');
  const compiled = new Map();
  const points = new Map(Object.entries(object(project.points ?? {}, 'Points')).map(([id, value]) =>
    [name(id, 'Point id'), point(value, `Point ${id}`)]));
  function link(value, label) {
    const parts = typeof value === 'string' ? value.split('.') : [];
    assert(parts.length === 2, `${label} must reference actor.anchor`);
    const [actor, anchor] = parts;
    const spec = assets.get(actors.get(actor)?.asset)?.spec;
    assert(spec?.anchors && Object.hasOwn(spec.anchors, anchor), `Unknown anchor ${value} for ${label}`);
    return { actor, anchor };
  }
  function destination(value, label) {
    return points.has(value) ? { point: points.get(value) } : link(value, label);
  }
  const shots = compileShots(project.shots, stamp, horizon, width, aspect, q.from(minShotDuration), destination);
  const lighting = compileLighting(project.lighting, {
    stamp, destination, layers: actor => assets.get(actors.get(actor)?.asset)?.art.layerIds,
  });
  for (const [id, spec] of actors) {
    const asset = assets.get(spec.asset);
    assert(asset, `Actor ${id} uses unknown asset ${spec.asset}`);
    const layers = new Map(asset.spec.layers.map(layer => [layer.id, layer]));
    const root = transform(spec.transform ?? {}, id);
    const parts = Object.entries(object(spec.parts ?? {}, `Actor ${id} parts`)).map(([part, values]) => {
      assert(layers.has(part), `Actor ${id} has unknown part ${part}`);
      return [part, transform(values, `${id}.${part}`)];
    });
    const footfalls = spec.footfalls === undefined ? undefined
      : compileFootfalls(spec.footfalls, { stamp, layers: asset.art.layerIds }, `Actor ${id} footfalls`);
    const channels = new Map();
    function channel(prop) {
      if (channels.has(prop)) return channels.get(prop);
      const path = prop.split('.');
      const key = path.at(-1);
      const part = path.length === 3 && path[0] === 'parts' ? path[1] : undefined;
      assert(transformKeys.has(key) && (path.length === 1 || layers.has(part)), `Unknown track ${id}.${prop}`);
      assert(!spec.path || part || !['x', 'y'].includes(key), `Actor ${id} cannot combine path and ${prop} track`);
      assert(!footfalls?.has(part) || (key !== 'x' && key !== 'y'),
        `Actor ${id} footfalls already control ${prop}`);
      const base = layers.get(part)?.transform?.[key] ?? DRAWN_TRANSFORM_DEFAULTS[key];
      const result = { key, part, base };
      channels.set(prop, result);
      return result;
    }
    const tracks = Object.entries(object(spec.tracks ?? {}, `Actor ${id} tracks`)).map(([prop, timeline]) => {
      const { key, part } = channel(prop);
      return { key, part, timeline: keys(timeline, stamp, `${id}.${prop}`, frame =>
        ({ value: transformValue(key, frame.value, `${id}.${prop}`) })) };
    });
    const performance = spec.performance === undefined ? undefined : compilePerformance(spec.performance, {
      drawingChannels: new Map(asset.art.layers.filter(layer => layer.drawings).map(layer => [`parts.${layer.id}.drawing`, layer])),
      stamp, duration, property: (prop, value, label) => transformValue(channel(prop).key, value, label),
    }, `Actor ${id} performance`);
    const exposures = spec.exposures === undefined ? undefined : compileExposures(spec.exposures, {
      stamp, duration, layers: asset.art.layers, performanceLayers: performance?.drawingLayers,
    }, `Actor ${id} exposures`);
    const drawingOverrides = spec.drawingOverrides === undefined ? undefined
      : compileDrawingOverrides(spec.drawingOverrides, stamp, asset.art.layers, `Actor ${id} drawing override`);
    const path = spec.path === undefined ? undefined : keys(spec.path, stamp, `${id} path`, frame => {
      if (frame.to === undefined) return { x: number(frame.x, `${id} path x`), y: number(frame.y, `${id} path y`) };
      if (frame.anchor !== undefined) link(`${id}.${frame.anchor}`, `${id} path anchor`);
      return { target: destination(frame.to, `${id} path destination`), anchor: frame.anchor };
    });
    compiled.set(id, { root, parts, tracks, footfalls, path, asset, channels, performance, exposures, drawingOverrides,
      attachments: [], contacts: [] });
  }
  const exposureRows = [];
  const overrideRows = [];
  for (const [actor, { exposures, drawingOverrides }] of compiled) {
    for (const [layer, timeline] of exposures ?? []) exposureRows.push({ actor, layer, ...timeline });
    for (const [layer, windows] of drawingOverrides ?? []) {
      for (const window of windows) overrideRows.push({ actor, layer, ...window });
    }
  }
  function exposureSheet(time) {
    assert(time === undefined || (Number.isFinite(time) && time >= 0 && time <= duration),
      'Exposure sheet time is outside the episode');
    return exposureRows.map(row => {
      const report = structuredClone(row);
      if (time !== undefined) {
        const windows = compiled.get(row.actor).drawingOverrides?.get(row.layer);
        report.drawing = describeDrawing(sampleDrawingOverride(windows, time) ?? sampleExposure(row.intervals, time));
      }
      return report;
    });
  }
  for (const item of list(project.attachments ?? [], 'Attachments')) {
    const { actor, anchor, to, start, end } = object(item, 'Attachment');
    link(`${actor}.${anchor}`, 'Attachment source');
    const target = link(to, 'Attachment target');
    const from = stamp(start, `Attachment ${actor} start`);
    const until = stamp(end, `Attachment ${actor} end`);
    assert(q.cmp(from, until) < 0, `Attachment ${actor} must end after it starts`);
    const body = compiled.get(actor);
    for (const time of [from, until]) {
      const index = body.path?.findIndex(key => q.cmp(key.exact, time) === 0) ?? -1;
      const key = body.path?.[index];
      assert(key?.target?.actor === target.actor && key.target.anchor === target.anchor && key.anchor === anchor &&
        body.path[index - 1]?.ease !== easings.hold,
      `Attachment ${actor} requires a matching path anchor key at ${q.format(time)}s with continuous approach`);
    }
    body.attachments.push({ anchor, target, from: q.toNumber(from), until: q.toNumber(until) });
  }
  for (const [id, spec] of named(project.contacts ?? [], 'contact')) {
    const label = `Contact ${id}`;
    const { actor, anchor, chain, to, start, end = start, approach = 0, release = 0, bend } = spec;
    const sourceAnchor = link(`${actor}.${anchor}`, label);
    const target = destination(to, `${label} target`);
    const body = compiled.get(actor);
    const solver = compileContactChain(body.asset.art, sourceAnchor.anchor, chain, label);
    const first = stamp(start, `${label} start`);
    const last = stamp(end, `${label} end`);
    assert(q.cmp(first, last) <= 0, `${label} ends before it starts`);
    assert(number(approach, `${label} approach`) >= 0 && number(release, `${label} release`) >= 0,
      `${label} fades must be nonnegative`);
    assert(bend === undefined || bend === 1 || bend === -1, `${label} bend must be 1 or -1`);
    const from = q.toNumber(first);
    const until = q.toNumber(last);
    const enter = q.toNumber(bounded(q.sub(first, q.from(approach)), `${label} approach`));
    const leave = q.toNumber(bounded(q.add(last, q.from(release)), `${label} release`));
    const layers = new Map(body.asset.spec.layers.map(layer => [layer.id, layer]));
    const controlsAnchor = anchorId => layerDescends(layers, body.asset.spec.anchors[anchorId].layer, chain[0]);
    for (const key of body.path ?? []) {
      assert(key.anchor === undefined || !controlsAnchor(key.anchor) || key.time < enter || key.time > leave,
        `${label} cannot control an anchor used to place the same actor's root on its path`);
    }
    for (const attachment of body.attachments) {
      assert(attachment.until < enter || attachment.from > leave || !controlsAnchor(attachment.anchor),
        `${label} cannot control an anchor used to attach the same actor's root`);
    }
    for (const other of body.contacts) {
      const overlap = other.enter <= leave && other.leave >= enter;
      assert(!overlap || (!layerDescends(layers, chain[0], other.upper) && !layerDescends(layers, other.upper, chain[0])),
        `${label} overlaps the joints controlled by contact ${other.id}`);
    }
    body.contacts.push({ id, anchor, target, solver, upper: chain[0], from, until, enter, leave, bend });
  }
  const visibilityChecks = compileVisibility(project.visibility, {
    stamp, link, actors, layers: id => compiled.get(id).asset.art.layerIds,
  }).map(check => ({ ...check,
    targetLayer: compiled.get(check.ref.actor).asset.spec.anchors[check.ref.anchor].layer,
  }));
  const done = new Set();
  const visiting = new Set();
  function visit(id) {
    if (done.has(id)) return;
    assert(!visiting.has(id), `Actor anchor dependency cycle at ${id}`);
    visiting.add(id);
    const body = compiled.get(id);
    body.path?.forEach(key => { if (key.target?.actor) visit(key.target.actor); });
    body.attachments.forEach(({ target }) => visit(target.actor));
    body.contacts.forEach(({ target }) => { if (target.actor) visit(target.actor); });
    body.attachments.sort((a, b) => a.from - b.from);
    for (let i = 0; i < body.attachments.length; i++) {
      const hold = body.attachments[i];
      assert(hold.until > hold.from && (!i || body.attachments[i - 1].until < hold.from),
        `Actor ${id} has touching or overlapping attachments`);
    }
    visiting.delete(id);
    done.add(id);
  }
  for (const id of actors.keys()) visit(id);

  function evaluateFrame(time, onlyActor) {
    assert(Number.isFinite(time) && time >= 0 && time <= duration, 'Frame time is outside the episode');
    const poses = new Map();
    function transforms(body, at) {
      const root = { ...body.root };
      const parts = Object.assign(Object.create(null), Object.fromEntries(body.parts.map(([id, base]) => [id, { ...base }])));
      let drawings;
      for (const { key, part, timeline } of body.tracks) {
        const [from, to, weight] = interval(timeline, at);
        const properties = part === undefined ? root : parts[part] ??= {};
        properties[key] = mix(from.value, to.value, weight);
      }
      if (body.footfalls) {
        for (const [part, timeline] of body.footfalls) {
          const { x, y } = sampleFootfall(timeline, at);
          const properties = parts[part] ??= {};
          properties.x = x;
          properties.y = y;
        }
      }
      if (body.performance) {
        const values = body.performance(at);
        drawings = values.drawings;
        for (const [prop, value] of Object.entries(values.pose)) {
          const { key, part } = body.channels.get(prop);
          const properties = part === undefined ? root : parts[part] ??= {};
          properties[key] = value;
        }
        for (const [prop, offset] of Object.entries(values.secondary)) {
          const { key, part, base } = body.channels.get(prop);
          const properties = part === undefined ? root : parts[part] ??= {};
          const value = (properties[key] ?? base) + offset;
          properties[key] = key === 'opacity' ? Math.min(1, Math.max(0, value)) : value;
        }
      }
      if (body.exposures?.size) {
        drawings = { ...drawings, ...Object.fromEntries([...body.exposures].map(([id, { intervals }]) =>
          [id, sampleExposure(intervals, at)])) };
      }
      if (body.drawingOverrides?.size) {
        const overrides = [];
        for (const [id, windows] of body.drawingOverrides) {
          const drawing = sampleDrawingOverride(windows, at);
          if (drawing !== undefined) overrides.push([id, drawing]);
        }
        if (overrides.length) drawings = { ...drawings, ...Object.fromEntries(overrides) };
      }
      return { root, parts, drawings };
    }
    function offset(body, anchor, root, parts) {
      if (anchor === undefined) return { x: 0, y: 0 };
      return poseDrawnAsset(body.asset.art, { ...root, x: 0, y: 0 }, parts).anchors[anchor];
    }
    function atAnchor(ref, at) {
      return pose(ref.actor, at).anchors[ref.anchor];
    }
    function view({ x, y, width, focus, screenX, screenY }) {
      if (!focus) return { x, y, width };
      const target = focus.point ?? atAnchor(focus, time);
      return { x: target.x + x - width * screenX, y: target.y + y - width * aspect * screenY, width };
    }
    function positionKey(body, key) {
      if (!key.target) return key;
      const target = key.target.point ?? atAnchor(key.target, key.time);
      const { root, parts } = transforms(body, key.time);
      const local = offset(body, key.anchor, root, parts);
      return { x: target.x - local.x, y: target.y - local.y };
    }
    function pose(id, at) {
      const cacheKey = `${id}:${at}`;
      if (poses.has(cacheKey)) return poses.get(cacheKey);
      const body = compiled.get(id);
      const { root, drawings, parts: authored } = transforms(body, at);
      let parts = authored;
      const attachment = body.attachments.find(hold => at >= hold.from && at <= hold.until);
      if (attachment) {
        const target = atAnchor(attachment.target, at);
        const local = offset(body, attachment.anchor, root, parts);
        root.x = target.x - local.x;
        root.y = target.y - local.y;
      } else if (body.path) {
        const [from, to, weight] = interval(body.path, at);
        const start = positionKey(body, from);
        const end = from === to ? start : positionKey(body, to);
        root.x = mix(start.x, end.x, weight);
        root.y = mix(start.y, end.y, weight);
      }
      for (const contact of body.contacts) {
        const weight = contactWeight(contact, at);
        if (weight === 0) continue;
        const label = `Contact ${contact.id} at ${at.toFixed(5)}s`;
        const target = contact.target.point ?? atAnchor(contact.target, at);
        const posed = poseDrawnAsset(body.asset.art, root, parts);
        const base = posed.anchors[contact.anchor];
        const goal = { x: mix(base.x, target.x, weight), y: mix(base.y, target.y, weight) };
        const solved = solveContactChain(posed, parts, contact.solver, goal, contact.bend, label);
        if (contact.bend !== undefined && weight < 1) {
          // An explicit bend may be on the other side of the authored limb.
          // Rotate toward it during the transition so the first frame cannot flip.
          for (const layer of [contact.solver.upper, contact.solver.lower]) {
            const authored = (parts[layer.id]?.rotation ?? layer.transform.rotation ?? 0) % 360;
            solved[layer.id].rotation = mix(authored, solved[layer.id].rotation, weight);
          }
        }
        parts = solved;
      }
      const result = poseDrawnAsset(body.asset.art, root, parts);
      if (drawings) result.drawings = drawings;
      poses.set(cacheKey, result);
      return result;
    }
    const shot = shots.findLast(cut => cut.start <= time);
    const [startCamera, endCamera, weight] = shot.cameraKeys ? interval(shot.cameraKeys, time)
      : [shot.from, shot.move, easings.smooth((time - shot.start) / (shot.end - shot.start))];
    const from = view(startCamera);
    const to = view(endCamera);
    const viewport = Object.fromEntries(Object.keys(from).map(key => [key, mix(from[key], to[key], weight)]));
    const drawn = (onlyActor === undefined ? [...actors.keys()] : [onlyActor]).map(id => [id, pose(id, time)]);
    return { time, shot: shot.id, viewport, drawn };
  }

  const frame = time => {
    const result = evaluateFrame(time);
    if (lighting) result.lighting = lighting(time, result.drawn);
    return result;
  };
  const contactReport = [];
  for (const [id, body] of compiled) {
    for (const contact of body.contacts) {
      const samples = contactSamples(contact, fps);
      for (const time of samples) evaluateFrame(time, id);
      contactReport.push({ id: contact.id, source: `${id}.${contact.anchor}`, start: contact.from, end: contact.until,
        samples: samples.size });
    }
  }
  const visibility = checkVisibility(visibilityChecks, evaluateFrame, { width, height, fps, drawingOverrides: overrideRows });

  function svgFrame({ viewport, drawn, lighting: effects }, prefix = 'frame',
      { actor: selectedActor, layer, role, pass, guardClips, background: showBackground = true } = {}) {
    if (role !== undefined) name(role, 'Layer role');
    const boxHeight = viewport.width * aspect;
    const viewBox = `${viewport.x} ${viewport.y} ${viewport.width} ${boxHeight}`;
    const fields = `x="${viewport.x}" y="${viewport.y}" width="${viewport.width}" height="${boxHeight}"`;
    const bounds = { ...viewport, height: boxHeight };
    const artwork = drawn.map(([actor, pose], index) => selectedActor !== undefined && actor !== selectedActor ? ''
      : drawDrawnAsset(pose, `${prefix}-actor${index}`, bounds, effects?.get(actor), { layer, role, pass, guardClips })).join('');
    const backdrop = showBackground && selectedActor === undefined && role === undefined && pass === undefined
      ? `<rect ${fields} fill="${background}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}">${backdrop}${artwork}</svg>`;
  }

  function svg(time, prefix = 'frame') {
    return svgFrame(frame(time), prefix);
  }

  return {
    width, height, fps, duration, frame, svg, svgFrame, exposureSheet,
    inspect: () => ({
      width, height, fps, duration,
      events: Object.fromEntries([...events].map(([id, value]) => [id, q.toNumber(value)])),
      actors: [...actors.keys()],
      shots: shots.map(({ id, group, start, end }) => ({ id, group, start, end })),
      ...(points.size ? { points: Object.fromEntries([...points].map(([id, value]) => [id, { ...value }])) } : {}),
      ...(contactReport.length ? { contacts: structuredClone(contactReport) } : {}),
      ...(visibility.length ? { visibility: structuredClone(visibility) } : {}),
      ...(exposureRows.length ? { exposures: exposureSheet() } : {}),
      ...(overrideRows.length ? { drawingOverrides: structuredClone(overrideRows) } : {}),
    }),
  };
}

export function patchProject(current, edit) {
  const { revision, ops } = object(edit, 'Patch');
  assert(Number.isSafeInteger(current.revision) && current.revision >= 0 && current.revision < Number.MAX_SAFE_INTEGER,
    'Invalid current revision');
  assert(revision === current.revision, `Revision conflict: expected ${current.revision}, got ${revision}`);
  const project = structuredClone(current.project);
  const commands = list(ops, 'Patch ops');
  assert(commands.length > 0, 'Patch must include at least one operation');
  for (const command of commands) {
    const { op, id, value } = object(command, 'Patch operation');
    name(id, 'Patch target');
    switch (op) {
      case 'setEvent':
        assert(Object.hasOwn(project.events, id), `Unknown event ${id}`);
        project.events[id] = value;
        break;
      case 'setPoint':
        assert(project.points && Object.hasOwn(project.points, id), `Unknown point ${id}`);
        project.points[id] = point(value, id);
        break;
      case 'setPaletteColor':
        assert(project.palette && Object.hasOwn(project.palette, id), `Unknown palette slot ${id}`);
        project.palette[id] = paletteColor(value, `Palette slot ${id}`);
        break;
      case 'setAsset':
        Object.defineProperty(project.assets, id, { value, enumerable: true, configurable: true, writable: true });
        break;
      case 'addDrawing':
        patchAddedDrawing(project.assets, command);
        break;
      case 'insertShape':
      case 'replaceShape':
      case 'removeShape':
        patchDrawingShapes(project.assets, command);
        break;
      case 'setDrawingOverride':
      case 'removeDrawingOverride':
        patchDrawingOverride(project.actors, command);
        break;
      case 'setActor':
      case 'setShot': {
        const target = op === 'setActor' ? project.actors : project.shots;
        const index = target.findIndex(item => item.id === id);
        assert(index !== -1, `Unknown ${op === 'setActor' ? 'actor' : 'shot'} ${id}`);
        target[index] = { ...object(value, id), id };
        break;
      }
      default:
        throw new RangeError(`Unknown patch operation ${op}`);
    }
  }
  const scene = compileProject(project);
  return { revision: current.revision + 1, project: structuredClone(project), scene };
}

function updateAssetLayer(assets, id, layerId, update) {
  name(layerId, 'Patch layer');
  assert(Object.hasOwn(assets, id), `Unknown asset ${id}`);
  const asset = object(assets[id], `Asset ${id}`);
  const layers = list(asset.layers, `Asset ${id} layers`);
  const layerIndex = layers.findIndex(layer => layer?.id === layerId);
  assert(layerIndex !== -1, `Unknown layer ${id}.${layerId}`);
  assets[id] = { ...asset, layers: layers.with(layerIndex, update(layers[layerIndex])) };
}

function patchDrawingShapes(assets, { op, id, layer: layerId, drawing = 'default', index, value }) {
  name(drawing, 'Patch drawing');
  updateAssetLayer(assets, id, layerId, layer => {
    const base = drawing === 'default';
    const location = `${id}.${layerId}.${drawing}`;
    assert(base || (layer.drawings && Object.hasOwn(layer.drawings, drawing)), `Unknown drawing ${location}`);
    const target = base ? layer : object(layer.drawings[drawing], `Drawing ${location}`);
    const shapes = list(target.shapes, `Drawing ${location} shapes`);
    assert(Number.isSafeInteger(index) && index >= 0, 'Patch shape index must be a nonnegative integer');
    const insert = op === 'insertShape';
    assert(insert ? index <= shapes.length : Object.hasOwn(shapes, index),
      `Shape index ${index} is out of range for ${location}`);

    const replacement = op === 'removeShape' ? [] : [object(value, `Patch shape for ${location}`)];
    const updated = { ...target, shapes: shapes.toSpliced(index, insert ? 0 : 1, ...replacement) };
    return base ? updated : { ...layer, drawings: { ...layer.drawings, [drawing]: updated } };
  });
}

function patchAddedDrawing(assets, { id, layer: layerId, drawing, value }) {
  name(drawing, 'Patch drawing');
  assert(drawing !== 'default', 'default is reserved for the base drawing');
  const location = `${id}.${layerId}.${drawing}`;
  updateAssetLayer(assets, id, layerId, layer => {
    const drawings = layer.drawings === undefined ? {} : object(layer.drawings, `Layer ${id}.${layerId} drawings`);
    assert(!Object.hasOwn(drawings, drawing), `Drawing ${location} already exists`);
    return { ...layer, drawings: { ...drawings, [drawing]: object(value, `Drawing ${location}`) } };
  });
}

function patchDrawingOverride(actors, { op, id, override, value }) {
  name(override, 'Patch drawing override id');
  const actor = actors.findIndex(item => item.id === id);
  assert(actor !== -1, `Unknown actor ${id}`);
  const entry = actors[actor];
  const label = `Actor ${id} drawing override ${override}`;
  const windows = entry.drawingOverrides === undefined ? [] : list(entry.drawingOverrides, `Actor ${id} drawing overrides`);
  const index = windows.findIndex(item => item?.id === override);
  if (op === 'removeDrawingOverride') {
    assert(value === undefined, `Removal of ${label} cannot take a value`);
    assert(index !== -1, `Unknown ${label}`);
    const remaining = windows.toSpliced(index, 1);
    actors[actor] = { ...entry };
    if (remaining.length) actors[actor].drawingOverrides = remaining;
    else delete actors[actor].drawingOverrides;
  } else {
    const next = object(value, label);
    assert(!Object.hasOwn(next, 'id'), `${label} value cannot include an id`);
    actors[actor] = { ...entry, drawingOverrides: windows.toSpliced(index === -1 ? windows.length : index,
      index === -1 ? 0 : 1, { ...next, id: override }) };
  }
}
