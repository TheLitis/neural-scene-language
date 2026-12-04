import { createStudyAdapters, methodInstructions as commonInstructions } from '../../night-lock/comparison/adapters.mjs';
import { moonseed } from '../film.mjs';

export const { compileSubmission, methods, sharedAssets, format } = createStudyAdapters(moonseed.assets, {
  width: moonseed.width,
  height: moonseed.height,
  fps: moonseed.fps,
  duration: moonseed.duration,
  background: moonseed.background,
});

const performance = `The actor's optional performance field contains poses, beats, delays and secondary. poses maps pose names to sparse channel maps, for example inspect:{"parts.head.rotation":10}. beats is an ordered list {at,pose,ease?}; each channel interpolates between the beats that name it. Ease describes the transition INTO that pose and defaults to smooth. It also accepts anticipate and overshoot. Delays maps channel names to seconds. Before the first beat of a channel, it uses the authored transform or conventional track. secondary is an array {channel,amplitude,period,phase?,start?,end?,fadeIn?,fadeOut?}; it adds sinusoidal motion, with period and fades in seconds and phase in cycles. Time also accepts {between:["firstEvent","secondEvent"],fraction:0.6,offset?:seconds}.
A camera may include focus:"actor.anchor" (or a named project point) and screenX,screenY as fractions from the left and top. With a focus, x and y become additional world offsets. moveTo may blend to a different focus, or to an absolute camera with focus:null. Clipped paint and procedural texture are already part of the shared assets.`;

export const methodInstructions = Object.freeze({
  nsl: `${commonInstructions.nsl}\n\n${performance}`,
  'js-api': `${commonInstructions['js-api']}\n\nPass performance in d.actor options and focused views in d.shot camera or moveTo.\n${performance}`,
  'svg-js': `${commonInstructions['svg-js']}\n\nShared drawing layers and clipped textures render from your poses. Compute expressive pose transitions, follow-through and camera framing in your JavaScript. An optional fourth argument to api.frame labels the current shot.`,
});
