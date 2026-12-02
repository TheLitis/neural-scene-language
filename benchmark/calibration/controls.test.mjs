import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileFor } from './controls.mjs';

const nslWheel = readFileSync(new URL('../../examples/wheel.nsl', import.meta.url), 'utf8');
const jsWheel = `function build({scene, rect, circle, event, track, place, value, bind, covered}) {
  scene({width:600,height:260,duration:4,fps:30,bg:"#F5F1E8"});
  rect("table",{x:40,y:200,w:520,h:12,fill:"#745642"});
  for (const [id,r,fill] of [["wheel",20,"#CA482D"],["mark",2,"#FFFFFF"]]) circle(id,{r,fill});
  rect("post",{x:255,y:70,w:90,h:130,fill:"#33495C"});
  event("middle",2);
  event("finish",4);
  track("wheel.x",[[0,"table.left+wheel.r"],["finish","table.right-wheel.r"]]);
  place("wheel","table");
  value("angle","(wheel.x-table.left-wheel.r)/wheel.r");
  bind("mark.x","wheel.x+0.75*wheel.r*sin(angle)");
  bind("mark.y","wheel.y-0.75*wheel.r*cos(angle)");
  covered("wheel","post","middle");
}`;

test('JavaScript and NSL share evaluated poses, patch revisions and conflict diagnostics', () => {
  const nsl = compileFor('nsl', nslWheel);
  const js = compileFor('js', jsWheel);
  function comparePoses() {
    for (const t of [0, 0.125, 1.025, 2, 4]) assert.deepEqual(js.frame(t), nsl.frame(t));
  }
  comparePoses();
  for (const scene of [nsl, js]) scene.applyPatch('set wheel.r = 40', 0);
  comparePoses();
  for (const scene of [nsl, js]) {
    assert.throws(() => scene.applyPatch('set wheel.r = 60', 1), { code: 'E_REQUIRE', time: 2 });
    assert.equal(scene.revision, 1);
    assert.equal(scene.frame(2).shapes.find(shape => shape.id === 'wheel').r, 40);
  }
});

test('conditions declared on the same JavaScript line retain distinct check times', () => {
  const source = jsWheel.replace('covered("wheel","post","middle");',
    'covered("wheel","post",1); covered("wheel","post","middle");');
  assert.throws(() => compileFor('js', source), { code: 'E_REQUIRE', line: 13, time: 1 });
});

test('JavaScript evaluation has no process access and interrupts infinite loops', () => {
  assert.throws(() => compileFor('js', 'function build() { process.cwd(); }'), /process is not defined/);
  assert.throws(() => compileFor('js', 'function build() { for (;;) {} }'), /timed out/);
});
