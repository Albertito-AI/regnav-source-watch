# RegNav Source Watch · Reproducibility exercise

**One source changes in a set of three. Which claims must reopen?**

Use the [2 January 2027 source snapshot](https://github.com/Albertito-AI/regnav-source-watch/tree/d91a432729aa65e1d95dfbf752db2ad7e03fdcda). Write down your decision and the passage or value on which it depends before opening the guide.

<details>
<summary>Review the reasoning</summary>

Follow the dependency links from that source and check each dependent claim. Leave unrelated claims and earlier snapshots intact.

**Boundary of the conclusion**
A change in bytes is a reason to review meaning, not a legal conclusion.

</details>

## Find the evidence

- [README.md](https://github.com/Albertito-AI/regnav-source-watch/blob/d91a432729aa65e1d95dfbf752db2ad7e03fdcda/README.md)
- [docs/manifest.md](https://github.com/Albertito-AI/regnav-source-watch/blob/d91a432729aa65e1d95dfbf752db2ad7e03fdcda/docs/manifest.md)
- [docs/limitations.md](https://github.com/Albertito-AI/regnav-source-watch/blob/d91a432729aa65e1d95dfbf752db2ad7e03fdcda/docs/limitations.md)
- [PRIVACY.md](https://github.com/Albertito-AI/regnav-source-watch/blob/d91a432729aa65e1d95dfbf752db2ad7e03fdcda/PRIVACY.md)
- [docs/batch-reading.md](https://github.com/Albertito-AI/regnav-source-watch/blob/d91a432729aa65e1d95dfbf752db2ad7e03fdcda/docs/batch-reading.md)

## Compare the workflow

Use a local copy of a source. Change one substantive sentence, then make a purely cosmetic edit.

Use [changedetection.io](https://changedetection.io/) as the reference point. Keep inputs and scoring criteria fixed. Record errors before comparing elapsed times.

- **Measure** True and false alerts, and reviewer time to identify affected claims.
- **Scope** Provide the same claim map to each reviewer. Record source alerts separately from claim-level decisions.

This is a comparison design. It makes no claim of superiority.

## Check a local copy

The following command checks the selected bytes at the linked revision from the repository root using GNU coreutils. It reads local files only. If a file differs, check the revision and line endings before relying on it. A later revision may legitimately differ.

```sh
sha256sum --check <<'DIGESTS'
5a9e5d96605a498f139436677d5193f7f35fda4718d77645012cfd6245ccba7f  README.md
9afc5dad0a4d18bcd2fea481bc7185b5365c957b5b1ab8edef22668c467a247c  docs/manifest.md
35fe5d09e911c50f880bb74ea3cfae2e9d4d4542f78ec2a50d274fbd256f1d50  docs/limitations.md
25b2f83095b8ce87be736e20ee457bd9c00584aa6dcd0705acdc710a6dc043b0  PRIVACY.md
3667c5af61015765777f09b6efb2a1c6fa26f3aad9d5499ad8eeb4e2679ea878  docs/batch-reading.md
DIGESTS
```

These digests check the selected files. They cannot establish the correctness of a decision. Keep your source revision, evidence, decision and any unresolved issue together.
