import assert from 'node:assert/strict';
import test from 'node:test';
import { compilePerformance } from '../src/project-performance.mjs';
import { rational as q } from '../src/rational.mjs';

function compile(spec, events = { cue: 1, ending: 2 }, channels = ['parts.ear.rotation', 'x', 'opacity']) {
  return compilePerformance(spec, {
    duration: 4,
    stamp(at, label) {
      if (typeof at === 'number') return q.from(at);
      assert.ok(Object.hasOwn(events, at), `${label}: unknown event ${at}`);
      return q.from(events[at]);
    },
    property(channel, value) {
      assert.ok(channels.includes(channel), `unknown channel ${channel}`);
      assert.ok(Number.isFinite(value));
      if (channel === 'opacity') assert.ok(value >= 0 && value <= 1);
    },
  });
}

test('named sparse pose beats follow edited event times and wait for delayed channels', () => {
  const ear = 'parts.ear.rotation';
  const performance = {
    poses: { rest: { x: 0, [ear]: 5 }, lean: { x: 10 }, perk: { [ear]: 25 } },
    beats: [{ at: 0, pose: 'rest' }, { at: 'cue', pose: 'lean', ease: 'linear' },
      { at: 'ending', pose: 'perk', ease: 'linear' }, { at: 3, pose: 'rest', ease: 'hold' }],
    delays: { [ear]: 0.125 },
  };
  const at = compile(performance);
  assert.deepEqual(at(0).pose, { x: 0 });
  assert.deepEqual(at(0.125).pose, { x: 1.25, [ear]: 5 });
  assert.deepEqual(at(1.125).pose, { x: 10, [ear]: 15 });
  assert.deepEqual(at(3).pose, { x: 0, [ear]: 25 });
  assert.deepEqual(at(3.125).pose, { x: 0, [ear]: 5 });

  const edited = structuredClone(performance);
  edited.poses.perk[ear] = 45;
  const retimed = compile(edited, { cue: 2, ending: 2.5 });
  assert.deepEqual(retimed(1.375).pose, { x: 6.875, [ear]: 25 });
  assert.deepEqual(at(1.125).pose, { x: 10, [ear]: 15 });
});

test('secondary channels add bounded repeatable offsets with closed fades', () => {
  const tail = 'parts.tail.rotation';
  const at = compile({
    secondary: [{ channel: tail, amplitude: 8, period: 1, phase: 0.25, start: 'cue',
      end: 3, fadeIn: 0.5, fadeOut: 0.5 }],
  }, { cue: 1 }, [tail]);
  assert.deepEqual(at(0), { pose: {}, secondary: {} });
  assert.equal(at(1).secondary[tail], 0);
  assert.equal(at(2).secondary[tail], 8);
  assert.equal(at(2.5).secondary[tail], -8);
  assert.equal(at(3).secondary[tail], 0);
  assert.deepEqual(at(4).secondary, {});
  const frame = at(2.2);
  at(1.125);
  assert.deepEqual(at(2.2), frame);
});

test('anticipation and overshoot stay continuous and keep opacity in range', () => {
  const at = compile({
    poses: { rest: { x: 0, opacity: 0 }, full: { x: 1, opacity: 1 } },
    beats: [{ at: 0, pose: 'rest' }, { at: 1, pose: 'full', ease: 'overshoot' },
      { at: 2, pose: 'rest', ease: 'anticipate' }],
  });
  assert.deepEqual(at(0).pose, { x: 0, opacity: 0 });
  assert.ok(at(0.75).pose.x > 1);
  assert.equal(at(0.75).pose.opacity, 1);
  assert.ok(at(1.25).pose.x > 1);
  assert.equal(at(1.25).pose.opacity, 1);
  assert.deepEqual(at(2).pose, { x: 0, opacity: 0 });
});

test('rejects invalid authored pose, timing, easing and secondary data', () => {
  const poses = { rest: { x: 0 } };
  assert.throws(() => compile({ poses: { rest: { 'parts.unknown.x': 1 } } }), /unknown channel/);
  assert.throws(() => compile({ poses, beats: [{ at: 0, pose: 'missing' }] }), /unknown pose/);
  assert.throws(() => compile({ poses, beats: [{ at: 'cue', pose: 'rest' }, { at: 1, pose: 'rest' }] }),
    /beats must increase/);
  assert.throws(() => compile({ poses, beats: [{ at: 0, pose: 'rest', ease: 'toString' }] }), /unknown easing/);
  assert.throws(() => compile({ poses, delays: { x: 0.1 } }), /no pose beats/);
  assert.throws(() => compile({ secondary: [{ channel: 'x', amplitude: 1, period: 0 }] }), /period must be positive/);
  assert.throws(() => compile({ secondary: [{ channel: 'x', amplitude: 1, period: 1, start: 2, end: 1 }] }),
    /end must follow start/);
});
