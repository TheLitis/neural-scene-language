import assert from 'node:assert/strict';
import test from 'node:test';
import { cueSheet } from '../src/project-timing.mjs';
import { compileProject, patchProject } from '../src/project.mjs';

test('a drawing between cues follows a retime of the serialized project', () => {
  const at = cueSheet({ end: 4, reach: 1, start: 0 });
  assert.equal(at(1), 'reach');
  assert.deepEqual(at(2.5), { between:['reach','end'], fraction:.5 });
  const project = {
    width:48, height:48, fps:12, duration:5, events:{ start:0, reach:1, end:4 },
    assets:{ guide:{ layers:[{ id:'tip', shapes:[] }], anchors:{ tip:{ layer:'tip', x:0, y:0 } } } },
    actors:[{ id:'arm', asset:'guide', tracks:{ 'parts.tip.x':[
      { at:at(0), value:0 }, { at:at(1), value:2 }, { at:at(2.5), value:12 }, { at:at(4), value:20 },
    ] } }],
    shots:[{ id:'study',start:0,camera:{} }],
  };
  const x = (scene,t) => scene.frame(t).drawn[0][1].anchors.tip.x;
  assert.equal(x(compileProject(project),2.5),12);
  const edited = patchProject({ revision:0, project }, { revision:0, ops:[{ op:'setEvent',id:'reach',value:2 }] });
  assert.equal(x(edited.scene,3),12);
  assert.deepEqual(edited.project.actors,project.actors);
});

test('cue sheets reject ambiguous timing and drawing positions outside the sheet', () => {
  for (const invalid of [{}, { end:4 }, { a:1, b:1 }, { a:1, b:NaN }]) {
    assert.throws(() => cueSheet(invalid), RangeError);
  }
  const at = cueSheet({ a:1, b:3 });
  for (const invalid of [0,4,NaN]) assert.throws(() => at(invalid), RangeError);
});
