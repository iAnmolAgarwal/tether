# Core review notes (from the third plan review)

Required behaviours the core must have, each with a unit test:

- [ ] 1. Lanyard on an anchor that is out of reach: when anchor height minus D-ring height is greater than the lanyard length, the result is a failed check with code ANCHOR_OUT_OF_REACH, no free fall figure treated as zero-and-clear, and no clearance figure. Example: lanyard (1.83 m) on the beam at 3.5 m with D-ring at 1.52 m gives 1.98 m > 1.83 m.
- [ ] 2. Lanyard swing is bounded by reach: horizontal offset r must not exceed sqrt(L^2 - (h_A - h_D)^2); positions beyond that are outside the zone.
- [ ] 3. Overhead lifeline on an anchor below the D-ring (h < 0): failed check with code LIFELINE_NEEDS_OVERHEAD_ANCHOR, no clearance figure. Example: lifeline on the foot-level anchor must never produce a swing drop or a clearance number.
- [ ] 4. The clearance comparison against deck height happens in the clearance check only; the swing check compares the swing drop with the swing limit and obstacles. A swing drop that uses up the spare clearance is reported as CLEARANCE_SHORT with the swing drop included in the numbers.
- [ ] 5. Display rounding: distances in messages are shown to two decimals (for example "short by 0.81 m", "Clear, 1.02 m spare", "free fall 3.35 m, limit 1.83 m"). No rounding that understates a shortfall or overstates spare.
- [ ] 6. Obstacle rule assumptions are documented in code comments: obstacles are treated as lying in the swing plane at fall height; the wearer is a point; an undamped swing is assumed to carry through to the far side.
