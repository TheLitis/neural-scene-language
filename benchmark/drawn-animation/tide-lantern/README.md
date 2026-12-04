# The Tide Lantern

[Full-figure anatomy and stance study](full-body/README.md)

An original 5.25-second coastal scene drawn in code at 960 × 540 and rendered at 24 fps. The keeper lifts a cold lantern off a wet ledge. It lights in her hand and the glow reaches her and the stone. The staging uses a large, quiet sea behind the figure, a dark wool silhouette, warm reflected light on skin, and a brighter light inside the glass.

## What changed in the artwork

The harbor, portrait, coat, hand, and lantern use separate drawings and paint values. Baked pigment fills add directional paint and broad tonal variation in the existing shape masks. Selective edge zones soften the cheek, jaw, shoulder and the horizon near the profile while nearby accents stay sharp. The skin, wool, brass and stone use different paint recipes. Face and windblown hair drawings transition alongside the constrained prop movement.

Two independent model reviewers saw the early anonymous material comparison in opposite orders. Both slightly preferred the pigment and selective-edge version, citing the cheek and jaw transitions and the brass foot. They found the shape of the grip difficult to read and the lantern's reflected light weak. The final drawing opens a visible gap in the top of the ring, clarifies the thumb and fingers, adds a warmer reflection on the hand, cuff and ledge, and softens the horizon behind the profile. The reviews covered still images from the earlier pass.

## Replay

Use the locked Node dependencies and put FFmpeg and ffprobe on the path.

```sh
node benchmark/drawn-animation/tide-lantern/render.mjs tide-lantern-output
```

`film.mp4` contains the complete shot. In `finish-comparison.png`, the left uses the same pose, lens, narrative colors and lighting with the new pigment and selective-edge treatments disabled. The right uses both treatments. `retake-comparison.mp4` shows the original and the retimed excerpt at the same playback speed.

The retake moves the raised ring by (+10, −7) scene units and delays the light from 2.92 s to 3.22 s. The compiler preserves the grip and rejects the candidate beyond reach. The verification checks geometry on the frame grid and at exact events, lamp framing, hand ink, the reaction, a visible difference in the material control, and every decoded video timestamp.

The measured grip error stayed below `1.3e-13` scene units. The embedded face, sleeve and brass pigment images had identical digests at the early pose, the lit pose, and the edited pose. [Verification record](recorded-verification.json) · [Decoded video checks](recorded-media.json)

Artists and models can inspect one surface with the native review command. It exports the layer, crop, values, paint and ink, and registers the neighboring drawings to the current camera. The manifest names the active paint and edge zones so the author can edit the relevant material and geometry directly.

```sh
node src/cli.mjs project review tide-lantern-output/project.json face-review --time 3.64 --layer sailor.face --crop 280,116,194,163 --neighbors 3.45,3.83
```

## Anatomy and motion pass

The matched motion pass keeps the camera, harbor plate, colors, and duration. The original stationed the lantern on the ledge until a single-frame displacement of 82.64 scene units. The revised path holds the lantern on the ledge while the keeper reaches, closes the fingers, and shifts her shoulder forward. A timed lift starts from a duplicate contact position and spreads the lift over eight adjacent frame intervals. The largest displacement is 21.91 scene units. The ring stops at the raised position while the lamp swings about it. The head and scarf follow on separate timings.

The new drawn arm uses a tapered wrist and different silhouettes for the open hand, the half-curled reach, and the closed grasp. Its mount follows the actor's shoulder. The frame audit samples the viewport, shoulder, two arm links, grip and lamp landmarks at 24 fps and at exact events. The original, revised, and retimed projects each retain the grip within `1.28e-13` scene units at the checked times. The revised mount has zero sampled shoulder separation. [Motion audit](recorded-performance.json) · [Decoded video checks](recorded-performance-media.json)

```sh
node benchmark/drawn-animation/tide-lantern/render-performance.mjs tide-lantern-output/film.mp4 tide-lantern-performance
node src/cli.mjs project review tide-lantern-performance/performance.json lift-review --range 2.3333333333333335,2.625 --anchor lamp.grip --samples 3
```

`revised.mp4` is the full performance. In `comparison.mp4`, the original is on the left and the revised shot on the right. The motion review's manifest locates the largest adjacent-frame step by frame index, time, and shot.
