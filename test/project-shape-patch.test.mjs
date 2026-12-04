import assert from 'node:assert/strict';
import test from 'node:test';
import { compileProject, patchProject } from '../src/project.mjs';

const shape = (x, fill) => ({ type: 'rect', x, y: -3, width: 6, height: 6, fill });
const baseShape = shape(0, '#ff0000');
const drawingChannel = 'parts.hand.drawing';

function fixture() {
  return {
    revision: 0,
    project: {
      width: 64, height: 64, fps: 8, duration: 4, background: '#ffffff',
      events: { cue: 2 },
      shots: [{ id: 'wide', start: 0 }],
      assets: {
        rig: {
          layers: [
            { id: 'body', transform: { x: 16, y: 16 }, shapes: [shape(0, '#444444')] },
            {
              id: 'hand', parent: 'body', transform: { x: 8 },
              shapes: [structuredClone(baseShape), shape(12, '#ff8800')],
              clip: { type: 'rect', x: -3, y: -3, width: 40, height: 6 },
              drawings: {
                open: { shapes: [shape(0, '#0000ff')], clip: null },
                closed: { shapes: [shape(1, '#00ff00')] },
              },
            },
          ],
          anchors: { tip: { layer: 'hand', x: 2, y: 0 } },
        },
        scenery: { layers: [{ id: 'post', shapes: [shape(54, '#666666')] }] },
      },
      actors: [
        {
          id: 'rig', asset: 'rig',
          performance: {
            poses: { open: { [drawingChannel]: 'open' }, closed: { [drawingChannel]: 'closed' } },
            beats: [{ at: 'cue', pose: 'open' }, { at: 3, pose: 'closed' }],
          },
        },
        { id: 'scenery', asset: 'scenery', transform: { y: 16 } },
      ],
    },
  };
}

const hand = project => project.assets.rig.layers[1];
const editShape = (op, index, fields = {}) => ({ op, id: 'rig', layer: 'hand', index, ...fields });

test('shape edits apply in order to the base or selected drawing and preserve the rest of the scene', () => {
  const input = fixture();
  const original = compileProject(input.project);
  const purple = shape(7, '#aa00aa');
  const yellow = shape(12, '#aaaa00');
  const pink = shape(18, '#ff88aa');
  const indigo = shape(0, '#2222aa');
  const black = shape(8, '#000000');
  const result = patchProject(input, {
    revision: 0,
    ops: [
      editShape('insertShape', 1, { value: purple }),
      editShape('replaceShape', 2, { drawing: 'default', value: yellow }),
      editShape('removeShape', 0),
      editShape('insertShape', 2, { value: pink }),
      editShape('insertShape', 1, { drawing: 'open', value: black }),
      editShape('replaceShape', 0, { drawing: 'open', value: indigo }),
      editShape('removeShape', 1, { drawing: 'open' }),
    ],
  });
  const expected = structuredClone(input.project);
  hand(expected).shapes = [purple, yellow, pink];
  hand(expected).drawings.open.shapes = [indigo];
  assert.equal(result.revision, 1);
  assert.deepEqual(result.project, expected);
  assert.deepEqual(input, fixture());
  assert.deepEqual(result.scene.inspect(), original.inspect());
  assert.match(result.scene.svg(0), /fill="#aa00aa"/);
  assert.match(result.scene.svg(2), /fill="#2222aa"/);
  assert.equal(result.scene.svg(3.5), original.svg(3.5));
  for (const time of [0, 2, 3.5]) {
    assert.deepEqual(result.scene.frame(time).drawn[0][1].anchors, original.frame(time).drawn[0][1].anchors);
  }
  purple.fill = '#000000';
  assert.equal(hand(result.project).shapes[0].fill, '#aa00aa');
  assert.match(result.scene.svg(0), /fill="#aa00aa"/);
});

test('shape edits reject unknown targets, inherited keys, invalid indices and invalid shape values', () => {
  const input = fixture();
  const cases = [
    [{ id: 'constructor' }, /Unknown asset constructor/],
    [{ id: '__proto__' }, /Unknown asset __proto__/],
    [{ layer: 'missing' }, /Unknown layer rig.missing/],
    [{ layer: 'hand.path' }, /Patch layer must be an identifier/],
    [{ drawing: 'missing' }, /Unknown drawing rig.hand.missing/],
    [{ drawing: 'constructor' }, /Unknown drawing rig.hand.constructor/],
    [{ drawing: '__proto__' }, /Unknown drawing rig.hand.__proto__/],
    [{ drawing: null }, /Patch drawing must be an identifier/],
    [{ index: -1 }, /index must be a nonnegative integer/],
    [{ index: 0.5 }, /index must be a nonnegative integer/],
    [{ index: '0' }, /index must be a nonnegative integer/],
    [{ index: 2 }, /index 2 is out of range/],
    [{ op: 'removeShape', index: 2 }, /index 2 is out of range/],
    [{ op: 'insertShape', index: 3 }, /index 3 is out of range/],
    [{ value: undefined }, /Patch shape.*must be an object/],
    [{ value: { ...baseShape, width: -1 } }, /shapes\[0\]\.width/],
  ];
  for (const [fields, error] of cases) {
    const op = editShape('replaceShape', 0, { value: baseShape, ...fields });
    assert.throws(() => patchProject(input, { revision: 0, ops: [op] }), error);
    assert.deepEqual(input, fixture());
  }
});

test('a stale shape patch cannot overwrite a newer accepted revision', () => {
  const input = fixture();
  const first = patchProject(input, {
    revision: 0,
    ops: [editShape('replaceShape', 0, { drawing: 'open', value: shape(1, '#ffaa00') })],
  });
  const accepted = structuredClone(first.project);
  const preview = first.scene.svg(2);
  assert.throws(() => patchProject(first, {
    revision: 0,
    ops: [editShape('removeShape', 0, { drawing: 'open' })],
  }), /Revision conflict/);
  assert.equal(first.revision, 1);
  assert.deepEqual(first.project, accepted);
  assert.equal(first.scene.svg(2), preview);
});

test('a failed mixed shape patch preserves the accepted state and edit values', () => {
  const input = fixture();
  const snapshot = structuredClone(input);
  const reusedAsset = input.project.assets.rig;
  assert.throws(() => patchProject(input, {
    revision: 0,
    ops: [
      { op: 'setEvent', id: 'cue', value: 1.5 },
      { op: 'setAsset', id: 'rig', value: reusedAsset },
      editShape('replaceShape', 0, { value: shape(0, '#000000') }),
      editShape('removeShape', 4),
    ],
  }), /index 4 is out of range/);
  assert.deepEqual(input, snapshot);

  delete hand(input.project).clip;
  input.project.visibility = [{ id: 'tip', target: 'rig.tip', start: 0, minInk: 0.9, radius: 1 }];
  const original = compileProject(input.project);
  const visible = structuredClone(input);
  assert.throws(() => patchProject(input, {
    revision: 0,
    ops: [
      { op: 'setEvent', id: 'cue', value: 1.5 },
      editShape('removeShape', 0),
    ],
  }), /target ink.*below/);
  assert.deepEqual(input, visible);
  assert.equal(original.inspect().visibility[0].minInk, 1);
});

test('a morph patch checks compatibility after all drawing edits', () => {
  const input = fixture();
  const layer = hand(input.project);
  layer.drawingInterpolation = 'morph';
  layer.shapes = [structuredClone(baseShape)];
  layer.drawings.open = { shapes: [shape(1, baseShape.fill)] };
  layer.drawings.closed = { shapes: [shape(2, baseShape.fill)] };
  const original = compileProject(input.project);
  const snapshot = structuredClone(input);
  const baseEdit = editShape('insertShape', 1, { value: shape(8, '#222222') });
  assert.throws(() => patchProject(input, { revision: 0, ops: [baseEdit] }), /same number of shapes/);
  assert.deepEqual(input, snapshot);

  const result = patchProject(input, {
    revision: 0,
    ops: [
      baseEdit,
      editShape('insertShape', 1, { drawing: 'open', value: shape(9, '#222222') }),
      editShape('insertShape', 1, { drawing: 'closed', value: shape(10, '#222222') }),
    ],
  });
  assert.equal(result.revision, 1);
  assert.match(result.scene.svg(2.5), /<rect x="9\.5"[^>]+fill="#222222"/);
  assert.doesNotMatch(original.svg(2.5), /fill="#222222"/);
});
