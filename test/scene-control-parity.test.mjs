import assert from 'node:assert/strict';
import test from 'node:test';
import { compileFor } from '../benchmark/calibration/controls.mjs';

test('NSL and JavaScript share shutter visibility, attachments, and visual primitives', () => {
  const nsl = compileFor('nsl', `nsl 0.1
scene 120 100 duration 4 fps 24 bg #eeeeee
circle timing x=20 y=-3 r=1 fill=#000000
circle cue x=30 y=30 r=1 fill=#ffffff
circle eye x=90 y=50 r=1 fill=#ffffff
rect shutter x=60 w=8 h=40 fill=#113366
track shutter.y = 0:20 -> 4:-timing.x
glow handle r=5 fill=#ffffff
bind handle.x = shutter.x - 2
bind handle.y = shutter.bottom - 4
circle hand r=2 fill=#662211
attach hand to handle
segment arm x=35 y=45 w=2 fill=#662211
bind arm.x2 = hand.x
bind arm.y2 = hand.y
event seen = reveal(shutter, eye, cue)
circle reaction y=80 r=2 fill=#002211
track reaction.x = seen:2 -> seen + 0.5:4
`);
  const js = compileFor('js', `function build({scene, rect, circle, glow, segment, bind, attach, event, track}) {
  scene({width:120,height:100,duration:4,fps:24,bg:"#eeeeee"});
  circle("timing",{x:20,y:-3,r:1,fill:"#000000"});
  circle("cue",{x:30,y:30,r:1,fill:"#ffffff"});
  circle("eye",{x:90,y:50,r:1,fill:"#ffffff"});
  rect("shutter",{x:60,w:8,h:40,fill:"#113366"});
  track("shutter.y",[[0,20],[4,"-timing.x"]]);
  glow("handle",{r:5,fill:"#ffffff"});
  bind("handle.x","shutter.x - 2");
  bind("handle.y","shutter.bottom - 4");
  circle("hand",{r:2,fill:"#662211"});
  attach("hand","handle");
  segment("arm",{x:35,y:45,w:2,fill:"#662211"});
  bind("arm.x2","hand.x");
  bind("arm.y2","hand.y");
  event("seen","reveal(shutter, eye, cue)");
  circle("reaction",{y:80,r:2,fill:"#002211"});
  track("reaction.x",[["seen",2],["seen + 0.5",4]]);
}`);

  const compare = () => {
    for (const time of [0, 1, 2, 2.25, 3, 4]) assert.deepEqual(js.frame(time), nsl.frame(time));
  };
  compare();
  for (const scene of [js, nsl]) scene.applyPatch('set timing.x = 10', 0);
  compare();
  for (const scene of [js, nsl]) {
    assert.throws(() => scene.applyPatch('set timing.x = -10', 1), { code: 'E_EVENT' });
    assert.equal(scene.revision, 1);
  }
  compare();
});
