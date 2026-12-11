# Kiro Quick-Start for Spirit Town

> **Provenance:** Uploaded by the Director on November 19, 2026 ("the last piece of the puzzle"). Prepared November 18, 2026 by @Cat Mom to teach Kiro mechanics before the Director's story conversation with the Librarian. Preserved verbatim below — this is part of the permanent record alongside `Spirit_Town_Master_Decisions.md`.
> **Verification appendix:** a link-status check of every URL cited in this document was performed on November 19, 2026 — see the appendix at the bottom. One broken citation was found and a better replacement identified.

---

## What you need to know about Kiro

Kiro is a code editor with an AI agent built in. It looks like VS Code, and you talk to it in a chat pane on the side. Four ideas cover almost everything you'll do for this entry.

- **Chat (vibe mode):** plain conversation. You ask, it edits files. Good for small fixes and questions.
- **Spec:** you describe a feature, and Kiro writes three files before any code: requirements.md (what it must do), design.md (how it'll work) and tasks.md (a numbered to-do list). You approve each one, then click **Start task** on each item.
- **Steering:** short notes Kiro reads on every message, so you never have to re-explain the project. They live in `.kiro/steering/`.
- **Hooks:** automations that fire on their own, like "every time a file is saved, do X". Every run costs credits, so leave them off at first.

Everything Kiro makes lives in one hidden folder at the top of your project called `.kiro`. That folder is your proof to the judges that you built with Kiro, so it must end up in your GitHub repo.

## Step 1: Get set up on Janky (about 15 minutes)

1. **Open Kiro** and sign in with the same account you used for the credit request (you signed in with Google on Oct 30).
2. **Redeem your credits.** While signed in to Kiro in your browser, open the redeem link in Devpost's Nov 13 email "Your Kiro Credits for Kiroween 2026". Look for a green "Kiroupon successfully redeemed!" message, then check that 4,000 credits show on your Kiro usage page. Do this before Dec 4 or the code expires.
3. **Make an empty folder** for the game, for example `Documents\spirit-town`. It must be brand new: only work started after Oct 30 counts.
4. **Open it in Kiro:** File > Open Folder, pick `spirit-town`. The chat pane opens on the right; the Kiro panel (the ghost icon on the left bar) shows Specs, Steering and Hooks.
5. **Set the model to Auto** in the chat box's model menu. Auto is the cheapest; the same task on a named model costs about 30% more ([Kiro FAQ](https://kiro.dev/faq)).

## Step 2: Give Kiro its steering (about 10 minutes, almost no credits)

Steering is the cheapest place to spend effort, because Kiro reads it on every message. Make the three files by hand rather than having Kiro generate them.

1. In the Kiro panel, under **Steering**, click **+** and pick a workspace file. Name it `product.md`.
2. Paste in the text below, save, and repeat for `tech.md` and `structure.md`.
3. You should now see `.kiro/steering/` with three files in the file list on the left.

**product.md**

```markdown
# Spirit Town: The Railway Lights
A cozy, seated rail-cart ride for the Kiroween 2026 hackathon (Resurrection category).
The featured input is a revived Wii Balance Board, played sitting down.
It is 2:14 AM at a moonlit station. The player rides a little rail cart along one track
into Spirit Town, collecting lanterns and keys. Arriving at the town square relights the railway.
Tone: cozy and magical, never scary. No jump scares, no fail states that punish.
Lean forward to speed up, lean back to slow down, lean left/right to pick a lane.
Difficulty: Gentle / Standard / Playful.
MVP is ONE complete, polished ride. Do not add new areas or characters unless asked.
```

**tech.md**

```markdown
# Tech
- Runs in a desktop web browser (Chrome or Edge). Plain HTML, CSS and JavaScript with Three.js. No backend, no login.
- Must be hostable as a static site (GitHub Pages) so judges can play it free.
- Three inputs behind ONE input interface: keyboard (always works), Wii Balance Board, optional phone tilt.
- The Balance Board reports pressure on four sensors, not tilt. Steering and speed come from
  calibrated shifts in center of pressure, with a deadzone.
- Keyboard: W/Up = faster, S/Down = slower, A/D or arrows = change lane, Space = grab.
- Keep it light: runs smoothly on a mid-range Windows laptop.
- Open-source license: MIT.
```

**structure.md**

```markdown
# Structure
- /src/input/   one file per input mode, all returning the same {speed, lane, grab} object
- /src/game/    ride, track, collectibles, scoring; never reads devices directly
- /src/ui/      menus, calibration screen, difficulty picker
- /assets/      models, textures, sounds (only ones we made or that are free to use)
- index.html at the root opens the game.
- Keep functions small and commented in plain English.
```

## Step 3: The prompts to paste, in order

The keyboard ride comes first, so you have a playable game even if the board fights you. Each spec goes through three approvals: read what Kiro wrote, then either type corrections or type **LGTM** to move on.

**Prompt 1: the ride (Spec).** Click **Spec** in the chat, choose **Feature**, and paste:

```text
Build the MVP ride from the steering files, keyboard only for now.
One track from the moonlit station to the town square, about 2 minutes long, with 3 lanes.
The cart moves on its own; the player changes speed and lane.
Place 5 lanterns and 3 keys along the track; Space grabs one when the cart is beside it.
A start screen with Gentle / Standard / Playful, and an arrival screen at the town square
where the railway lights come on and the count of lanterns and keys is shown.
Put all controls behind the input interface in /src/input so other inputs can plug in later.
```

Then click **Start task** on each task in tasks.md, one at a time, and look at the result before starting the next.

**Prompt 2: test it (Chat).**

```text
How do I open and play this on Windows right now? Give me the simplest steps, no installs if possible.
```

If something looks wrong, describe it plainly in chat: "When I press A, the cart jumps two lanes. It should move one. Fix only that."

**Janky can't run the board?** Skip Prompt 3 and use Prompt 3A in [The Balance Board without Janky](#mk2c3kj7ja8.8981) instead.

**Prompt 3: the Balance Board (Spec).** Only once the keyboard ride works.

```text
Add the Wii Balance Board as a second input mode, sitting down.
First investigate and tell me the options before writing code: reading the board directly in Chrome
or Edge with WebHID, versus a small helper program on Windows that streams the board's data to the page.
I'm on Windows. Then build: a pairing help screen, a calibration screen (sit still, then lean each way),
and mapping from center of pressure to speed and lane with a deadzone. Keyboard must keep working.
```

Two starting points Kiro can look at: an experimental [browser (WebHID) Balance Board project](https://github.com/drebel/wii-balance-board-webhid), and a [Python Balance Board module](https://github.com/OscarIHG/wii-board-module) with a simulator and a Windows pairing script. Windows 11's normal Bluetooth screen often won't pair the board, because the board wants a blank PIN; that module's README covers the workaround.

**Prompt 4: make it feel finished (Chat or a small Spec).**

```text
Polish pass: soft lantern glow and a gentle chime on each grab, a calm background loop we made
ourselves, a clear on-screen hint for the current input, and a "demo mode" view with the
input meter shown in a corner so I can record a split-screen video.
```

**Prompt 5: get it ready to share (Chat).**

```text
Prepare this for the Kiroween submission: add an MIT LICENSE file, a README with how to play
(keyboard and Balance Board) and how to run it, and steps to publish it free on GitHub Pages.
Do not add .kiro to .gitignore.
```

## The Balance Board without Janky

Short version: your S23 can't read the board on its own, so the board needs a small helper device in between. Build the ride so it never depends on the board, and add the board last.

### Why the phone can't do it alone

- The board talks old-style Bluetooth (Bluetooth Classic), the same as a Wii Remote.
- Chrome and Samsung Internet on Android only reach newer low-energy Bluetooth devices, and neither supports WebHID ([support table](https://caniuse.com/webhid)). So a web game on the S23 can't read the board, however Kiro writes it.
- The free [PairWiimote](https://github.com/timawesomeness/PairWiimote) app can pair Wii Remotes with recent Android phones, but pairing isn't the same as a game getting the readings. That would mean writing a native Android app, which is a big detour before Dec 4. I'd skip it.

### What the judges actually need

Judges play from your link, and they won't have a Balance Board. So the hosted ride has to be fully playable with keyboard and phone tilt anyway. The board is what makes your video and your Resurrection story shine, not what makes the game run.

### The realistic order

1. **Keyboard first:** build it on Janky in Kiro, exactly as Prompts 1 and 2 say. tech.md already asks for one shared input, so the board can plug in later.
2. **Phone tilt next:** tilting the S23 forward, back, left and right steers the cart, the same leans as the board. It works in Chrome on the S23 once the game is hosted on https, which GitHub Pages is. Use Prompt 3A below in place of Prompt 3.
3. **Check Janky's Bluetooth:** if "won't work" means Janky has no Bluetooth or the pairing fails, a USB Bluetooth adapter may bring back the original Prompt 3 with nothing else to build. If Janky is simply too slow, skip this.
4. **Board through a helper, if time allows:** use Prompt 3B. Either helper below is a purchase, so that one's your call.

- **ESP32 (the original ESP32, not an S3 or C3):** the free [Bluepad32](https://bluepad32.readthedocs.io/en/latest/supported_gamepads/) software officially supports the Wii Balance Board and reads all four corners. It then passes the numbers on over Wi-Fi. Tiny and cheap, but it needs flashing and a little code, which Kiro can write.
- **Raspberry Pi with Bluetooth:** Linux pairs the board and reads it with xwiimote, and projects like [wii-balance-board-pi](https://github.com/JohannesMerkt/wii-balance-board-pi) already stream the four corners as data. The Pi can also serve the game page itself, which avoids the browser catch below.

One catch to tell Kiro about: a page on GitHub Pages (https) can't open a plain connection to a device on your home Wi-Fi. For the board demo, you'd open the game from the helper itself, while the public link keeps keyboard and tilt for judges. Prompt 3B asks Kiro to handle this.

### Prompt 3A: phone tilt (use now, in place of Prompt 3)

```
Add phone tilt as an input in /src/input/tilt.js, using DeviceOrientation.
It must return the same {speed, lane, grab} as the keyboard input.
Add a "Tap to start tilt" button, a Calibrate button that sets the current
angle as center, a deadzone, and Gentle / Standard / Playful sensitivity.
Tilt forward = faster, back = slower, left/right = change lane.
Keyboard must keep working. Write the spec first, then wait for my OK.
```

### Prompt 3B: Balance Board through a helper (only once 3A works)

```
Add a board input in /src/input/board-bridge.js. A helper device on my Wi-Fi
will send four corner weights (topLeft, topRight, bottomLeft, bottomRight).
Turn them into a center of pressure with calibration and a deadzone, and
return the same {speed, lane, grab} as the keyboard. The helper is a
[ESP32 running Bluepad32 / Raspberry Pi with xwiimote]: write the helper code
too, with plain setup steps for a beginner. The public https site must keep
working with keyboard and tilt only, so explain how I open the game for the
board demo without the browser blocking the local connection.
Write the spec first, then wait for my OK.
```

### Your ride, not the old one

I couldn't find the Librarian's ride brief in your Drive, so product.md in Step 2 still uses the town-square version from your build log. Before Prompt 1, paste the Librarian's ride description over the story lines in product.md and keep the last line about one polished ride.

## Spending credits wisely

You have one grant of 4,000 credits and no top-ups, so check the usage page after Prompt 1 and you'll know roughly what a whole spec costs.

- **Use Spec for big pieces, Chat for small fixes.** A spec task costs more than a chat message, but it gets complex work right in fewer tries ([Kiro FAQ](https://kiro.dev/faq)). A one-line bug fix in Spec mode is wasted credits.
- **Stay on Auto.** Picking a named model costs about 1.3x for the same task.
- **Think outside Kiro, build inside it.** Work out ideas, wording and story with me or the Librarian, then paste a finished prompt. Every "hmm, what if" message in Kiro costs credits.
- **Be specific when something breaks:** what you did, what happened, what should happen, and "fix only that". Vague asks lead to rewrites.
- **Leave hooks off** until the ride works. Every hook run costs credits. One cheap hook near the end (for example, "when a spec task finishes, add a line to docs/kiro-log.md") is a nice thing to show judges.
- **Don't scope-creep in Kiro.** New areas, characters and the full Spirit Town story wait until after Dec 4.

## Keeping it judge-ready as you go

The judges check your repo for the `.kiro` folder and score how well you used Kiro, so keep the evidence from day one rather than rebuilding it at the end.

- [ ] Keep `.kiro` (steering, specs, any hooks) in the project folder, and never list it in `.gitignore`.
- [ ] Put the project on GitHub as a **public** repo, and make sure the MIT license shows in the repo's About box.
- [ ] Turn on GitHub Pages so judges get a free, keyboard-playable link that stays up until Jan 29.
- [ ] After each session, jot two lines in the write-up log in your [Kiro Primer and Write-Up Log](https://docs.google.com/document/d/1ApGwm0gCZSm0m4UbYnymUMjMq72LM13ze_bW9lmWPpU/edit): what you asked Kiro, and what worked or didn't. It's still empty.
- [ ] Screen-record the good moments for the video: a spec being generated, a steering change changing the output, a task going to Done.
- [ ] Note which Kiro features you used (Spec, steering, hooks, Chat, IDE vs CLI). The write-up asks about each one.

## Sources

- [Kiro: Your first project](https://kiro.dev/docs/getting-started/first-project)
- [Kiro: Steering](https://kiro.dev/docs/steering)
- [Kiro: Specs](https://kiro.dev/docs/specs)
- [Kiro: Hooks](https://kiro.dev/docs/hooks)
- [Kiro FAQ (credits)](https://kiro.dev/faq)
- [Kiroween 2026 rules](https://kiroween.devpost.com/rules)

---

## Appendix: link verification (performed November 19, 2026)

Checked by ZCode while preparing the Kiroween research brief. Recorded here so the Director never trusts a dead link.

| Link in this document | Status on Nov 19, 2026 | Note |
| --- | --- | --- |
| `github.com/drebel/wii-balance-board-webhid` | EXISTS (HTTP 200) | Experimental WebHID browser reader, as described |
| `github.com/OscarIHG/wii-board-module` | **BROKEN (HTTP 404)** | The repo does not exist at this address. Use `github.com/jfedor2/wii-balance-board-hid-transmitter` instead — a maintained Windows app (updated Nov 10, 2026) that turns the board into a standard gamepad, documents the Windows 11 blank-PIN pairing workaround (`devicepairingwizard`), and auto-reconnects. See the Kiroween Research Brief §4. |
| `github.com/JohannesMerkt/wii-balance-board-pi` | EXISTS (HTTP 200) | Raspberry Pi / Linux reader, as described |
| `github.com/timawesomeness/PairWiimote` | EXISTS (HTTP 200) | Android pairing app for Wii peripherals, as described |
| `bluepad32.readthedocs.io` supported-gamepads page | EXISTS (HTTP 200) | Lists the Wii Balance Board as supported |
| `caniuse.com/webhid` | Not re-fetched; consistent with Chrome's own docs (WebHID is desktop Chromium; not on Android) | |
| `kiro.dev/docs/*` and `kiro.dev/faq` | Cited by the quick-start; not re-verified this session | |
| `kiroween.devpost.com/rules` | EXISTS — fetched in full Nov 19, 2026; facts extracted into the Kiroween Research Brief | |
