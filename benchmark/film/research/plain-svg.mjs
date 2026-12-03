// Conventional JavaScript timing and state updates over the shared vector artwork.
const duration = 8;
const start = 1;
const observers = [1, 2, 3];
const turnDuration = { 1: 0.38, 2: 0.46, 3: 0.32 };
const editable = ['timing.x', 'timing.y', 'cue.y', ...observers.map(id => `eye${id}.y`)];

function fail(code, message) {
  throw Object.assign(new Error(message), { code });
}

function clamp(value, maximum) {
  return Math.max(0, Math.min(value, maximum));
}

export function createPlainDepot({ base, deltas }) {
  const index = new Map(base.shapes.map((shape, i) => [shape.id, i]));
  const find = id => base.shapes[index.get(id)];
  const fields = editable.map(key => {
    const [id, property] = key.split('.');
    return { key, id, property };
  });
  let revision = 0;
  let current = prepare(Object.fromEntries(fields.map(({ key, id, property }) => [key, find(id)[property]])));

  function prepare(values) {
    const speed = values['timing.x'];
    const lift = values['timing.y'];
    if (speed === 0) fail('E_NUMBER', 'Opening speed is zero');
    const opened = start + lift / speed;
    if (!Number.isFinite(opened)) fail('E_NUMBER', 'Opening time is not finite');
    if (opened < 0 || opened > duration) fail('E_TIME', 'Opening ends outside the scene');
    if (opened <= start) fail('E_TRACK', 'Opening must end after it starts');
    if (lift < 0) fail('E_EVENT', 'The shutter must rise to reveal the scene');

    const shutter = find('shutter');
    const cue = find('cue');
    const bottom = shutter.y + shutter.h;
    const events = { opened };
    for (const id of observers) {
      const eye = find(`eye${id}`);
      const eyeY = values[`eye${id}.y`];
      const mix = (shutter.x - eye.x) / (cue.x - eye.x);
      if (!(mix > 0 && mix < 1)) fail('E_EVENT', `Observer ${id} and the cue must be on opposite sides`);
      const ray = eyeY + (values['cue.y'] - eyeY) * mix;
      if (!(shutter.y <= ray && ray < bottom))
        fail('E_EVENT', `The shutter must initially block observer ${id}'s sight line`);
      const needed = bottom - ray;
      if (needed > lift) fail('E_EVENT', `The shutter never clears observer ${id}'s sight line`);
      const seen = start + needed / speed;
      if (seen + turnDuration[id] > duration)
        fail('E_TRACK', `Observer ${id}'s turn ends outside the scene`);
      events[`seen${id}`] = seen;
    }
    return { values, events };
  }

  return {
    get revision() { return revision; },
    event(name) {
      if (!Object.hasOwn(current.events, name)) fail('E_EVENT', `Unknown event ${name}`);
      return current.events[name];
    },
    frame(time) {
      if (!Number.isFinite(time) || time < 0 || time > duration) fail('E_TIME', 'Time is outside the scene');
      const { values, events } = current;
      const lift = time >= events.opened ? values['timing.y']
        : clamp((time - start) * values['timing.x'], values['timing.y']);
      const channels = { lift };
      for (const id of observers) {
        channels[`reaction${id}`] = clamp((time - events[`seen${id}`]) / turnDuration[id], 1);
      }
      const shapes = base.shapes.map(shape => ({ ...shape }));
      for (const [channel, amount] of Object.entries(channels)) {
        if (amount === 0) continue;
        for (const [id, changes] of Object.entries(deltas[channel])) {
          const shape = shapes[index.get(id)];
          for (const [property, slope] of Object.entries(changes)) shape[property] += slope * amount;
        }
      }
      for (const { key, id, property } of fields) shapes[index.get(id)][property] = values[key];
      return { ...base, time, shapes };
    },
    applyPatch(edits, expectedRevision) {
      if (expectedRevision !== revision) fail('E_REVISION', `Expected revision ${revision}`);
      if (edits === null || typeof edits !== 'object' || Array.isArray(edits))
        fail('E_SYNTAX', 'Expected a record of point and timing edits');
      for (const [key, value] of Object.entries(edits)) {
        if (!editable.includes(key)) fail('E_PROPERTY', `Unknown editable property ${key}`);
        if (!Number.isFinite(value)) fail('E_NUMBER', `Expected a finite value for ${key}`);
      }
      current = prepare({ ...current.values, ...edits });
      revision++;
      return this;
    },
  };
}
