# Spec 3: the first frame, the site, the edge and the voice

Runs after Spec 2. Evidence: `docs/reviews/gemini-cold-test-v8.md`, `docs/reviews/gemini-uiux-review-v8.md`, and fresh captures from the standing start pose (reset camera, position 1428, 910, 225, yaw -90, preview scene Evening Outdoor).

The judges' words: design is about not being "a website that lives in front of your face", sitting in a comfortable range, and getting out of the way. SPECS only adds light: dark fills vanish and thin grey shapes wash out.

## A. The first frame explains itself
- From the standing pose a stranger sees: what this is, one promise ("See your fall before you take it."), the edge, and at least the post anchor as a real object with its ring on it.
- The three choices are linked to the three places: pointing at or hovering a choice lights its ring; a ring out of view is indicated.
- Fix the overhead-beam icon (beam at the top). Keep "Planning aid. Not a certified safety device." and an honest stand-in site label visible without turning round.
- Pass: the start capture shows no ring floating on nothing and no overlap.

## B. The stand-in site reads on an additive display
- Post, column, gantry, guardrail, roof edge and the level below are each recognisable: bright edges or emissive fills, not grey bodies.
- No coplanar tearing at the edge stripe or kerb, and no black holes beyond the kerb (v10 01 and 06).

## C. The edge warnings agree with what is drawn
- Either trim the drawn deck to the boundary the warnings use, or warn only at the real open edge. Walking over drawn deck must never say "past the roof edge".
- One warning element, with distance and direction together. Caution starts early enough to act on (about 0.75 m), and the same element carries past the edge.
- The "Look down to choose" cue appears inside the view.

## D. Voice and names
- Speak the actual result with its figures (for example "Short by 0.81 metres. Use the overhead lifeline."). Try Lens Studio's own Text To Speech module first (check `Support/StudioLib.d.ts` and the knowledge base for SPECS support). Do not use macOS `say` voices: we have no clear licence to ship them.
- If speech is unavailable, use short generated non-speech tones, one per severity. Either way no file or asset keeps the word PLACEHOLDER, and the text on screen carries the full meaning without sound.
- Set the Lens name to "T.E.T.H.E.R." (it is still "SpecsBaseTemplate").

## E. Less interface
- Now that the fall is in the world, remove or fold away anything that repeats it, the flat section model first. Keep only what the wearer needs to choose, and the sources behind "?" (shorter pages).

## F. Carry-overs from the main session's review of v11 (do these first)
- **Safety:** the edge warning must never be hidden by the fall view. Watching the fall is exactly when the wearer is near the edge. Keep "At roof edge: move away" on screen, placed clear of the figure, ladder and floor words.
- The console also steps aside when the wearer looks steeply down without the figure centred (v11 07: chip unreadable across the amber rim).
- Looking up, the wearer's own tether never appears as a thick red bar near the eyes (v11 06).
- Harness webbing is about half as thick (it overpowers the body, and white is the brightest thing on an additive display); the hard hat about 15% smaller.
- With the foot anchor, a faint thin line shows the rope really coming from that ring to the D-ring.
- "Margin" stays readable where it falls on the yellow edge stripe (v11 05).

## Verification
As Spec 2, with updated LEAF scenarios, a walk test past the front, side and back of the deck, and captures in `docs/progress/v12/` of every state: start, look up, look around, each criterion, fix applied, drop adjusted, sources pages, edge caution, past edge.
