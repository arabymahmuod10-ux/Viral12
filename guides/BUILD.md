# From timed words to a master

## Block the film

1. Keep a clean copy of this kit. Use a separate working copy per film. Complete guides/STUDY.md and guides/DIRECTION.md before writing the performance. Make a frame ledger. Store every action using frame indices starting at zero. At 30 fps the nearest frame is round(seconds × 30). Put motion cues, narration, score and captions on the same clock.
2. In scripts/episode.mjs replace the sample with your own performance. Set `frames` to the duration in frames, from 2 through 5400. Set `words` to ordered rows of [start, exclusive end, one word, emphasis]. Emphasis is optional. Leave gaps for breaths. Keep the final proof clear of captions. Never resize the movie to fit a late narration take.
3. Keep the exported function `build(api)`. Create the set once inside it. Return a function of frame, seconds and normalized progress that poses everything for that instant. The camera may sample fractional frames out of sequence. Compute each pose from time instead of accumulating changes. Keep episode code safe to import in both Node and the browser. The stage loads this one performance module directly, with no external imports.
4. Compose the world in scripts/stage.mjs. Use `group`, `ball`, `box`, `cyl`, `curve` and `mesh` to design new silhouettes. Use `surface` with oak, slate, blocks, shore or paint, then choose roughness by material. Change the character proportions, clothing, signature prop, personality and environment to match the story. Test a close view before dressing the distance.
5. The supplied `keeper(root, false, coatColour)` is a unit-scale biped. Put the root at ground height. For straight travel set x to starting x plus sin(heading) times distance, and z to starting z plus cos(heading) times distance. In each `pose` pass the same distance as `travel`, a fixed heading in radians, `strideEnd` equal to total travel and a `walk` weight from 0 to 1. One walking step uses 0.49 units and running uses 0.64. Set `run` consistently. Move the torso independently of planted feet. A turn in the walking lane needs new anchors and a pivot step. Do not swivel planted points or scale this rig without recalibrating.
6. Pose left and right arms, head pitch, look, tilt, blink, shock, happy and mouth opening with `say`. After posing, call `reach(actor, index, worldTarget, weight)` for a hand on a prop. Use index 0 or 1 and a 3D vector. Set targets again at every sample. `turtle(root)` uses phase, neck lift, crawl strength and look. Offset phases and plant flippers at contact. Check those contacts by eye. The automated biped tests cannot inspect a new creature.
7. For a coast use `shoreline(edge)` once. Position the actor above the sloping waterline. Call `wake(index, x, z, amount)` on moving contacts with indices 0 through 11 and amounts 0 through 1. The tower, boat, pier, houses and lamps are optional. Match the sky fill, rim, practical light and shadows to the new world.

## Camera and sound

Use `follow(path, frame)`. Each control row gives frame, eye x y z, aim x y z, vertical field in degrees, roll in radians and depth blur strength. Start at zero, end at or beyond the last frame and increase times strictly. The same cubic path interpolates each component. Keep eye and aim apart. During quick pushes and whips return roughly 0.15 to 0.30 from `shutter(frame)` for three exposures. Else return zero. Single words are drawn afterward at about 80 percent of frame height with an outline. Check phone overlays and move the baseline if it covers the proof.

In scripts/episode.mjs write `notes` rows as [frame, pitch, gain, decay seconds, pan]. Pitch 69 is 440 Hz. Pan runs from -1 to 1. Write `hits` as [frame, effect] with click, peep, step or wash. Design new sounds in scripts/sound.mjs. Place a click on the visible contact, let the tail cross the camera move and keep the music tempo stable. Each picture frame spans 1600 stereo samples per channel at 48 kHz.

The default soundtrack needs no voice. For an optional original spoken track record locally, align it to zero and supply it as a new input named `voice.wav` beside SKILL.md. Append `--voice` to the render command. The score gain drops to 0.36 before mixing. The mix pads or trims to the film length, so confirm the last syllable fits before rendering. Keep the recording private and use only speech you have permission to use. For a replacement take, re-time the words and actions. Save the previous take privately outside the kit.

## Review a render

Use the commands in README.md. The renderer uses an isolated profile, local process pipes and an offline page. It writes the following **generated outputs** in the next numbered export folder.

| Output | How to review |
|---|---|
| short.mp4 | Play the entire result with sound, then mute and check whether the final picture proves the answer. |
| board pages | Scan the composition once a second. Identify an actual change every 30 to 60 frames. |
| numbered frame pages | Inspect each image left to right, then down, 90 per full page. Use the actual frame count to ignore empty tiles on the last page. |
| changes.csv | Review peaks and low-motion runs against the whole-frame pages. A peak is a review point. |
| check.json | Check timing, frame count, silence risk, peak, loudness, joint gaps, stance, floor height and stopped camera frames. |
| five script snapshots | Compare or restore the full source of a version in a working copy. Keep the old export intact. |

Seek full resolution around contact, transitions and pauses. For an exact three-second sheet, substitute the desired first frame and the path to your generated movie into the command below. Supply a fresh output filename ending in .jpg. Select 90 frames that exist.

```sh
ffmpeg -n -i INPUT -vf "trim=start_frame=START,scale=180:320,tile=10x9:padding=2" -frames:v 1 OUTPUT
```

Check the actual dimensions, 30 fps timestamps and duration. Reject black frames, accidental freezes, clipped captions, jumpy focus, disconnected shoulders, bent-back elbows, hovering shoes, penetrations, reflected objects that vanish and changes in shadow direction without cause. On the supplied rig, require maximum joint gap at most 0.0001, adjacent planted drift at most 0.002 and floor error at most 0.003 world units. Confirm that there were actual contact and joint tests. Also compare the first and last frame of each stance. Zero tests prove nothing. A smooth scalar trace cannot certify natural acting.

Compare the encoded mix to the observed ranges. Listen on a small speaker for buried words. Lower the bed locally, keep the tempo constant and leave peak room. The automatic ceiling rejects readings above -0.9 dBTP. Recheck after encoding.

Record the weakest frame and a specific repair. Render again, compare both versions at the same timestamps and keep the better solution. For final delivery state elapsed time, number of attempts, what changed and the remaining limitation. Never distribute the working folder.
