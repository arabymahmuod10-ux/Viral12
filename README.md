# Tideframe

A local Codex skill for directing and rendering vertical, original 3D fact films. It includes a five-second lighthouse exercise built from shapes, shaders and sound synthesis. The exercise tests your setup. A real episode needs its own fact, script, design, performance and review.

## First run

1. Unzip into a new empty folder. Open the folder containing SKILL.md in Codex. If needed, install the Codex desktop app from its official download and complete its normal setup.
2. Select Astra 6.3 in the model picker. If it is unavailable, the local test below still works in a terminal.
3. Use the setup list below. For help, ask Codex to check those tools locally. Run commands in the folder containing this file. No separate skill registration is required.
4. Open FIRST_PROMPT.md, copy its entire contents and paste them into Codex. Answer the questions or let it choose. To try the exercise alone, add “Setup test only.” Do not paste private files into the chat.
5. Expect a tool check, a test, optional local frame study, research, three angles, a timed script, a reviewed numbered draft and a revision loop. Keep public fact searches separate from local media. If search is unavailable the setup test can still run. Defer factual production until claims can be checked.

## What to install

- Install a current Node.js LTS release, version 22 or newer, from the official installer for your system. Include npm and enable the command line option. Reopen the terminal and run `node --version` and `npm --version`.
- Get a full FFmpeg build from the official project's download choices for your system. Unpack it and add the directory containing both ffmpeg and ffprobe to PATH using the system environment settings or shell configuration. Check `ffmpeg -version` and `ffprobe -version`. You need libx264, AAC, loudnorm, ebur128 and tile.
- Install a current Chrome, Chromium or Edge browser from its official installer. Enable hardware acceleration and WebGL 2. The tool finds Chrome or Edge in their standard install folders, or on PATH as chrome, chromium, chromium-browser, google-chrome, msedge, Google Chrome or Microsoft Edge. Never put a browser or any other program into this folder.
- Install the Three.js renderer from this folder with the command below. This step needs internet access. With an offline installation, create a folder called `.runtime` and copy just `three.core.js` and `three.module.js` from the build directory of the same installed Three.js release, revision 186, directly into it. Their SHA-256 values must be 9edde002b066a9a05676a6127f67735b62baf399bdea529f2f7e31657da769e6 for three.core.js and 9052042d676cb0fdc1ddfefe193053f34b7ac0513a616fdac4535d49987812ea for three.module.js. These are dependencies on your computer. Do not redistribute that folder with this kit.

```sh
npm install --prefix .runtime --no-save --ignore-scripts --no-audit --no-fund three@0.186.0
```

## Verify and render

```sh
node scripts/make.mjs doctor
node scripts/make.mjs test
```

The first command tests a real frame. The second runs the whole current episode at 360 by 640. With the original exercise, expect a five-second MP4 with sound, 150 frames at 30 fps and checks in the first numbered folder under `exports`. The output is named `short.mp4`. The first run may take tens of seconds to several minutes. Reserve several gigabytes for longer renders. A minute of finished animation can take tens of minutes or hours with review and revisions. The computer, scene complexity and amount of blur matter.

After replacing the exercise using guides/BUILD.md, run `node scripts/make.mjs draft` for 540 by 960. Run `node scripts/make.mjs final` for 1080 by 1920. Each render takes the next version number, including tests. Save the original installation separately if you want to run the exercise again.

For optional study, put a disposable copy of a clip you own in this folder. Run `node scripts/study.mjs <copy>` replacing the entire placeholder with the quoted relative filename. Use MP4, MOV, WebM or MKV of up to three minutes. Review every generated page and the motion table in `study-local`, then run `node scripts/study.mjs clear`. This removes the study pages and table. Delete the disposable input copy separately. Leave the master safe elsewhere. Never upload, ship or reuse the references, their audio or derived files. See guides/STUDY.md.

## If something goes wrong

- Missing program or module — reopen your terminal, verify PATH and check the matching module pair. On Windows, try npm.cmd if shell scripts are blocked.
- Browser closes or first frame times out — update the browser and graphics driver, ensure the terminal has normal graphics access and rerun doctor. Use a short writable local folder. The normal mode keeps browser isolation on. Only inside a separate, disposable, network-restricted operating system sandbox running trusted kit code, the operator can explicitly append `--isolated-host` to a make command for nested browser failures. This disables the browser's own sandbox. Never use that switch on an ordinary desktop or with untrusted code.
- Low disk or stalled render — close competing graphics work, test at the smallest size and check available storage. A failed version can occupy a number. Keep earlier working versions.
- Review folder exists — inspect it locally. Run clear only for pages generated by this tool. Unexpected files cause cleanup to stop.
- Muted or clipped result — check the system player, the audio stream and the mix values in the generated report. Rebalance the score if it obscures speech.

Give feedback with a shot, time, problem and desired behavior. Try “In shot two the planted boot slides from frames 40 to 48. Hold the heel until toe-off and keep the camera move.” Say “save this” for preferences you want kept in MY_STYLE.md. Read ASSETS.md before sharing.

Licence: MIT, see LICENSE. Third-party snippets: see ASSETS.md.
