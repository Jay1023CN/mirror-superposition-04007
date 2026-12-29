# Molecular mirror superposition

**Task**　Visual coding · 3D scene · Molecular structure · Advanced  
**Deliverable**　One offline web project with full source, launch instructions and a way to inspect the data behind each conclusion. Both rounds apply to the same experiment.

## Round one · Two molecular stations

For a stereochemistry practical, give learners a pair of ball-and-stick models. If the carbon centers share an origin, can rotations alone bring all like atoms together? I want learners to find poses themselves, measure distances and leave a record of their reasoning. They must be able to move a model without moving the camera, and vice versa.

**R1　Set the scene.** Build A from the supplied data. Reflect its initial coordinates once across the yz plane to make B. Show one central carbon and four terminals on each station, with visible bonds, element labels and depth occlusion. Use relative bond units. Follow the workbench sketch for layout and provide a high-contrast way to identify elements without relying on colour.

**R2　Manipulation.** Allow separate rotations of A and B and a shared camera. Keep each carbon at its local origin and preserve bond lengths and angles. Once B exists, apply only proper rotations to change either pose. A hidden reflection or an independently bent bond would invalidate the experiment. Support mouse, touch and keyboard operation.

**R3　Superposition.** On desktop, drag B by its carbon onto A. Compare the models at a common origin, then split them again. In overlay, show A as an outline and B as a solid. Align a first corresponding bond, twist about it, then fix the remaining degree of freedom with a second bond. Try Br and Cl first. Other choices and orders must also work.

**R4　Measurement.** Pick any two atoms and read their center-to-center distance, within one model or across the pair. Include a list for atoms hidden by the current view. Moving the two stations apart on screen must not affect the ruler.

## Round two · Test what an apparent match means

During prototyping, some points appeared to merge on a flat display. Grading a single frontal screenshot would overlook their separation along the line of sight. Keep the hands-on controls and add the following comparisons.

**R5　Inspect from another direction.** After aligning two bonds, let me look along an offset, move continuously to a side view and turn to the back. Separate projected, absolute depth and spatial offsets for each pair. In overlay, mark mismatches with short labelled connectors. Keep numbers away from grab points. Changing the camera must leave model coordinates, correspondence and verdict intact. Use orthographic projection.

**R6　Change one element.** Preserve the poses while replacing F with H on both stations. Match the four terminals by the element-preserving bijection with the smallest sum of squared distances. The two H atoms may trade partners. Allow relabelling the two H atoms on B and returning to the original specimen and pose. The central carbon is excluded from the four pairs.

**R7　Explain the decision.** Separate the current match from the existence of any perfect match. Invite a prediction first. Give the signed triple product in fixed slot order, the current four-tip RMSD and its theoretical minimum over proper rotations and permitted permutations. Explain why the reasoning applies to this ideal tetrahedron. A sign alone must never assign R/S.

**R8　Make the result auditable.** Use one input set for Chinese and English. Allow a JSON download only at rest. The input guide specifies the coordinate system, fields and tolerances. Check the two stations at 1280 × 800 and station switching and overlay at 390 × 844. The local entry point must work without fetching code, fonts or models.

## Origin

This engineering brief was reconstructed from the actual development of the lab. The first round captures the initial setup, manipulation and measurement work. The second incorporates findings from a projection calculation, an occlusion review and evaluation design. No classroom interviews or student trials were conducted. Supply the two data files, two vector sheets, format guide and action card in the sibling directory `02/`.
