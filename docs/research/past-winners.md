# Round 1 winners: production standard

Findings from the three winning demo videos (every frame of Footlight, sampled frames of the others, full subtitles) and their public repositories, inspected on 26 Nov 2026.

## Where each environment came from

| Winner | Environment in the video | How it was made | Scenery work |
|---|---|---|---|
| Footlight (1st) | A photoreal furnished living room | Lens Studio's stock "Sunlit Room" preview scene. The project page and README both say so. | None. The repo has one 2 KB box mesh and a box-built test hallway used only for the LEAF clip. |
| SkyHangar (2nd) | A stylised dusk rooftop and city skyline | Built in code inside the Lens: about 2,600 lines generating the roof, parapet, about 40 buildings, sky, clouds, sun, moon and stars. Labelled in the video as "Background world: built in Lens Studio / Only for the preview". | Heavy. |
| AcousticMirror (3rd) | A crude studio of flat boxes on the grey preview background | Primitive boxes with unlit materials. The page says "The grey background stands in for the real room." | Light. |

Scene-building was not what won. First place used a stock room and third place used grey boxes.

## What all three videos share

- A designed 16:9 layout made in a video editor: the preview recording sits in a rounded inset beside a column of text (chapter label, headline, caption). The preview never fills the frame.
- Spoken narration with captions, and a problem-first opening in the first 10 seconds (Footlight opens on a persona: "Picture Jean, 71").
- A proof-of-testing card near the end (LEAF scenarios passing) and an end title.
- An open statement of what is stand-in or simulated.
- Lens Studio's own interface is almost never shown.
- Length: 2:20, 2:25 and 2:46.

Share of runtime that is preview footage: Footlight about 75%, SkyHangar about 90%, AcousticMirror about 45% (the rest is animated 2D explainer diagrams).

## Repositories

| | Footlight | SkyHangar | AcousticMirror |
|---|---|---|---|
| Commits | 15 | 39 | 16 |
| Lens scripts | 3 components + 7 pure core files | 37 scripts, about 18,600 lines | 13 scripts, 2,755 lines |
| LEAF scenarios | 5 | 14 | 6 |
| Other | 17 unit tests at 91% coverage, CI, a README table mapping each judging criterion to evidence | Git LFS, a design-changes note | A demo-director script for scripted camera moves |

## The bar for our entry

1. A scripted, narrated story under 2:50 with captions.
2. An edited layout with consistent type, the preview as an inset.
3. Clean captures of each key moment.
4. One visible proof-of-testing card and one honest-limits line.
5. A polished README (with a "for judges" table) and design brief.

Stock interactive preview scenes on this install: Sunlit Room, Evening Room, Colorful Home, Sunlit Outdoor, Evening Outdoor, Plane.
