import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const targets = ['sailor.face', 'arm.lower', 'lamp.foot'];
const image = /href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/g;

export function auditMaterialStability(original, retimed) {
  const views = [
    { scene: original, label: 'original-early', time: 1.33 },
    { scene: original, label: 'original-lit', time: 3.64 },
    { scene: retimed, label: 'retimed-lit', time: 4.12 },
  ].map(view => ({ ...view, frame: view.scene.frame(view.time) }));

  return targets.map(target => {
    const [actor, layer] = target.split('.');
    const scopes = views.map(({ scene, frame, time, label }) => {
      const svg = scene.svgFrame(frame, 'pigmentAudit', { actor, layer, background: false });
      const pigments = [...svg.matchAll(image)];
      assert.equal(pigments.length, 1, `Expected one surface in ${target}`);
      return { label, time, sha256: createHash('sha256').update(Buffer.from(pigments[0][1], 'base64')).digest('hex') };
    });
    assert.equal(new Set(scopes.map(scope => scope.sha256)).size, 1, `Local paint changed in ${target}`);
    return { target, scopes };
  });
}
