# One amended sentence, two claims to consider

**RegNav Source Watch · A 10-minute dependency exercise.** This fictional policy concerns training records. You can complete the exercise by reading three files.

The routine review target changes from seven days to five. The specialist target is fourteen days. Which statements should a reviewer reopen?

## Draw the evidence links

Read the [example manifest](examples/basic/.regnav/manifest.json) from the `claims` section upwards. Each evidence entry names a source and explains its role.

| Claim | Routine policy | Specialist referral note |
| --- | --- | --- |
| `claim-routine` | Supports the ordinary target | Qualifies the ordinary target |
| `claim-specialist` | No recorded link | Supports the specialist target |

The [demonstration script](scripts/demo.mjs) appends an amendment to the routine policy. Before the edit the [recorded comparison](docs/demo/observed-session.txt) returned `UNCHANGED`. After the edit it returned `RECHECK_REQUIRED` for `claim-routine` alone. The result follows the evidence links. A reviewer still has to read the amendment in context and decide how to express the revised target.

## Change one assumption at a time

Predict the claims to revisit in each hypothetical comparison. Start every time from the original manifest.

1. Only the specialist referral note changes.
2. The routine policy changes and the editor also updates the review date on `claim-routine`.
3. A remote document changes while both committed snapshots stay identical.

<details>
<summary>Check the three predictions</summary>

1. Revisit both claims. A qualification can change the scope of a sentence even if its headline number stays the same.
2. Revisit the routine claim. A revised date records a declaration. It cannot erase a change to the linked source.
3. The comparison sees no change in the committed evidence. A reviewer would need a separate check of the remote document.

</details>

**Produce a review note.** Identify the two commits, affected claim, changed passage and outstanding question. A useful question here is whether the five-day amendment also alters the referral exception. The [interpretation guide](docs/limitations.md) explains why source authenticity, completeness and the adequacy of human review remain open.
