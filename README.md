# Teleprompter

From [Assisted Intel](https://github.com/Assisted-Intel). MIT licensed.

A local Flask app that turns a pasted script into a scrolling teleprompter.

Text, named scripts, and settings are stored in the browser (localStorage). Nothing is uploaded.

## Setup

Python 3.10 or newer.

```bash
python -m venv .venv
```

Windows:

```bash
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

macOS / Linux:

```bash
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5555

## How to use

1. Paste or type the script on the edit page.
2. Set theme, speed, type size, line spacing, column width, mirror, countdown, and what a word click should do.
3. Optional: name the script and save it. The library stays in this browser.
4. Open the prompter. Go fullscreen if you want, then press Start.
5. Click any word to jump there. It either resumes or stays paused, depending on the toggle.
6. Space pauses and resumes.

White on black is the Dark theme. Black on white is the Light theme.

Mirror flips the script horizontally for a glass / beam-splitter hood. The control bar is not mirrored. Turn mirror off when you are reading the screen directly.

## Keyboard shortcuts (prompter)

| Key | Action |
| --- | --- |
| Space | Pause or resume |
| Enter | Start, with countdown |
| Up / Down | Faster / slower |
| [ / ] | Smaller / larger type |
| F | Fullscreen |
| M | Mirror |
| H | Hide or show controls |
| R | Restart from the top |
| ? | Shortcut help |
| Esc | Leave fullscreen, or return to the editor |

## Files

- `app.py` — Flask routes
- `requirements.txt` — pip dependencies
- `templates/` — edit page and prompter page
- `static/` — CSS and JavaScript
