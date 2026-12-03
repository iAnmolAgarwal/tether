# Video production brief

Approved by the owner on 3 Dec: `STORYLINE.md` draft 6, keeping the closing line "See your fall before you take it". (The same line was removed from the Lens's opening screen on the owner's instruction.)

## Gate 1: voice and the first 22 seconds (scenes 1 to 3)

- Method: the `video-by-reference` skill. Reference file (owner approved the download): `reference.mp4` in the session scratchpad `ref-download/`; source `https://x.com/leomeethewoo/status/2127337511429276090`, 720p.
- Measured on the reference: 70.6 s, about 107 BPM, -12.3 LUFS, quiet first 8 s, only 8 hard cuts. Opening: black, small "Introducing", thin arcs, soft gradient orbs sweeping across as wipes, a full gradient fill, then a giant gradient wordmark.
- Ours: black, ice `#A8ECF7` and amber `#FFA826`; one light sweep along the rope line, not a shower of orbs.
- Scene 2: Blender 5.2.2 headless, EEVEE, white line drawing, 1920x1080 at 30 fps. The Mac has 8 GB: test frames first, render only with more than 15% memory free.
- Scene 1: use a stand-in frame from the latest captures until the app footage is recorded.
- Voice: `vo-draft/s01.mp3` to `s09.mp3`, made by `tools/vo.py` (key from `~/tape-talk/workspace/.env.media`, owner approved; never print or commit it).
- Music: ElevenLabs Music, composed to the picture, spent sparingly (about 39,000 credits left on 3 Dec). Original or licensed assets only; no other brands.
- Large files stay out of git (`render/`, ignored).
- Deliver: a 1080p MP4 of 0:00 to 0:22 and a frame sheet. The main session judges it before the owner sees it.

## Later gates

2. App footage recorded from the verified build, driven by repeatable scenarios; scenes 4 to 8; picture lock.
3. Score to the locked picture, sound design, final. The owner uploads.
