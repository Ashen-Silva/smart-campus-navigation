# Graph audit (C1) - Achira - 2026-12-28

Command: `node --test tests/graph.test.cjs`

## Result
- Named place pairs checked: 276
- Pairs with no route: 23 (all involve Back Gate, ID 23)
- The test fails as expected until C2 is done.

## Disconnected section
Back Gate is connected to road_node_21 to road_node_77 and
road_node_155 to road_node_158 (62 nodes including the gate).
This group has no link to the other named places.

## Other checks
- Duplicate paths: none
- Invalid coordinates (missing or non-numeric): none

## Still to do
Field survey to find where this group should join the main paths.
No connection has been added yet.
