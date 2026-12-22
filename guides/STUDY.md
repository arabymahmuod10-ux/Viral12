# Study a moving picture

## Anonymous measurements

Across roughly 9,000 decoded frames, the observed ranges were as follows. Keep the range and the method. Discard source labels, individual rows and quotations.

| Measure | Observed range | How to use it |
|---|---:|---|
| Length | about 55 to 67 seconds | Pick a runtime the proof can support. |
| First complete sentence | 14 to 16 words | Lead with the paradox. Withhold its cause. |
| Total words | 205 to 245 | Count spoken words only. |
| Whole-film pace | 201 to 236 words per minute | Count pauses in the duration. Try 220 first. |
| Answer begins | 58 to 73 percent of the words | The pooled point was about 68 percent. |
| Answer cue on the clock | 34 to 47 seconds | Recheck after recording. |
| Median adjacent-frame RGB change | about 3.3 to 6.7 levels | Compare the same reduced region at 30 fps. |
| Large visual change proxy | one interval per 1.2 to 3.1 seconds | Count changes of at least 15 levels, with a 15-frame separation. Include the opening interval. |
| Integrated sound | -14.1 to -14.0 LUFS | Measure the entire mix. |
| True peak | -2.4 to -1.3 dBTP | Leave headroom for encoding. |

The word counts used timed captions with non-speech cues removed. They are estimates. The visual proxy catches whip pans and lighting changes too. Count a new composition by hand when the focal subject, action or viewing angle changes. A new picture every 1 to 2 seconds is a directing target. A continuous push can deliver that change.

## Local procedure

1. Ask for the person's own, permitted local material. Have them place disposable copies in the working folder. Leave originals alone. Never download a public clip for them, send their files to a service, put titles into research searches or include any reference in an export. Study each copy before writing. Without examples, disclose that you are using only the ranges above.
2. Run the study command from README.md on each copy. Use the stream duration, actual timestamps and native frame count. Examine every native frame in order, even when the rate differs from 30. The motion score above uses a second pass at 30 fps for comparison. An inserted duplicate contributes no new evidence.
3. For each adjacent pair reduce the picture to 54 by 96 using area filtering. Drop rows 63 through 76 inclusive to reduce subtitle bias. Average the absolute differences over all remaining red, green and blue values on the 0 to 255 scale. Take the median over the sequence. Mark the first frame reaching 15, skip the next 14, then continue. Divide duration by one plus the count of marks. Review marks visually and record real shot starts separately. Calculate average shot length as duration divided by shots and cuts per second as (shots minus one) divided by duration.
4. Open all numbered pages in order. At 30 fps inspect a 90-frame movement in detail. Mark first lean, toe lift, first planted frame, grip, impact, furthest overshoot and settle. Record screen positions as percentages, head height divided by figure height, limb widths, visible foot drift in world space, camera travel in frame widths per second and subject size before and after each push. Compare background motion to a fixed prop. Measure shadow edge width, highlight direction, palette, horizon height, contact darkening and focus falloff. Label hidden lens settings as unknown.
5. Play the audio locally and check the waveform against frames. Use local caption timings if supplied. Otherwise mark speech starts and ends manually. Count the words up to the first actual explanation. Mark speaker changes, pauses in milliseconds, caption height and baseline, contrast, duration and any scale accent. For effects, measure the frame between contact and onset. Without stems, describe only the full mix. Do not invent isolated voice levels. Divide total words by seconds and multiply by 60.
6. Keep only group ranges without titles, quotations, links, identities or per-source records. Clear the generated study pages with the cleanup command. Delete only the private working notes, transcripts and timings you created. Ask the person to delete their supplied copies themselves. Never delete, move or overwrite their media. Confirm that there is no reference material in the build tree. Do not include an inbox or working folder when sharing.