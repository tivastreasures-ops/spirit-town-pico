# Spirit Town — Publish and Submit Checklist (for the Director)

Kiro prepared everything that doesn't need your accounts. These steps need **you**. Hard deadline: **Dec 4, 2026, 2:00 PM PT**. Your target: Dec 1.

## 0. Before pushing: privacy check (5 min)

The repo is **public**, so anyone can read everything in it.

**Already held back** (listed in `.gitignore`, not in the commit). Kiro did this to be safe:
- `docs/Spirit_Town_Duet_Channel_Transcript_2026-11-26.md`: a full chat transcript with your name, Tiva, and personal messages.
- `docs/EMERGENCY_KIRO_HANDOFF_2026-11-26.txt` and `docs/recovered-records/`.

To include any of them, delete its line from `.gitignore`, then run `git add -A` and `git commit -m "Add records"`.

**Included, but check them:**
- `docs/Spirit_Town_Master_Decisions.md` and `docs/Kiro_Quick_Start_for_Spirit_Town.md`: these include Google Docs links. Check that those docs aren't shared publicly by link.
- Paths like `C:\Users\swing\...` appear in several docs. They're harmless, but they are visible.

## 1. Push the code (2 min)

Kiro has made a local commit (288 files, including all of `.kiro`) and pointed it at your repo. Nothing has been pushed.

**One quirk first.** Windows says this folder is owned by another account on your PC, "CodexSandboxOffline", probably left by the earlier agent that created it. Git refuses to work in a folder owned by someone else unless you say it's safe. Pick one:

- **Just for this push** (changes no settings). In PowerShell, in the project folder:
  ```
  git -c safe.directory=C:/Users/swing/Documents/Codex/2026-11-26/new-chat-2/work/spirit-town push -u origin main
  ```
- **Trust this folder from now on** (adds this one folder to your Git settings; then plain `git push` works):
  ```
  git config --global --add safe.directory C:/Users/swing/Documents/Codex/2026-11-26/new-chat-2/work/spirit-town
  git push -u origin main
  ```

A browser window may ask you to sign in to GitHub. Afterwards, check that `https://github.com/tivastreasures-ops/spirit-town-board` shows the files **and the `.kiro` folder**.

## 2. Licence in the About box (1 min)

GitHub detects the `LICENSE` file on its own. On the repo page, click ⚙ next to **About** and check that it says **MIT**. Add a description, e.g. "Cozy rail-cart ride for Kiroween 2026, built with Kiro."

## 3. Public link: GitHub Pages (2 min)

Repo → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → **Save**. After a minute or two the game is live at:

`https://tivastreasures-ops.github.io/spirit-town-board/`

Open it on Janky and on your phone. This https link is also what phone tilt will need later.

## 4. Demo video, under 3 minutes (YouTube, public)

- Show the game running on **desktop and the Android phone** (the rules say: on the devices it was built for).
- Open with the **Balance Board** (the Resurrection hero) in the first 20 seconds. Say honestly how far the board gets: today it is paired and readable on Windows, not yet connected to the game.
- **No third-party music.** Use only music you have the rights to.
- Briefly show Kiro: a spec with its questions, a steering file, the tests passing.

## 5. Bonus prizes (cheap)

- A public blog post about building with Kiro (top 100 get 2,000 credits).
- A social post starting with **#KiroweenHackathon26**.

## 6. Devpost entry

- Category: **Resurrection**.
- Link: the Pages URL from step 3. Repo: the GitHub URL.
- Description: features, how to play, and the **disclosure text** from `docs/ART_DISCLOSURE.md`.
- Kiro write-up: from `docs/kiro-write-up.md` (fill in the *[Director: …]* notes).
- Video: the YouTube link.
- **Save drafts often**, and submit before Dec 4, 2:00 PM PT.
