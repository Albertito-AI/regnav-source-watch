# Checking one hundred saved sources

A source reviewer may have many small records in one folder. The former reader
started separate Git processes to identify, size and read each source. The
current reader asks Git for literal paths in small groups, checks each regular
file mode and size, then reads blobs in batches of up to 16 MiB of content.
A missing path remains an observation. A directory, symlink or submodule
cannot stand in for an ordinary file. Manifest limits are unchanged.

The reader sends object identifiers to `git cat-file --batch` and checks each
response header, byte count and final delimiter. A line break or zero byte in a
file has no special meaning. A repeated blob still counts towards the snapshot
size at every declared path. The reader asks Git to disable lazy fetching.
Use a complete local clone with the required objects available.

## Reproduce the comparison

From a checkout with Node.js 24 and Git, run the following commands.

```sh
npm test
npm run demo
node scripts/benchmark.mjs
```

The script creates 100 tiny, distinct fictional text sources. It compares the
ordered SHA-256 values with 100 serial `git show` reads at the same commit.
A preliminary comparison warms both paths. Five timed pairs alternate order.
The script stops on any fingerprint mismatch and prints individual times and
the ratio of the two medians. It makes no claim about other Git clients.

On 2 January 2027 on Linux with Node.js 24.24.0 and Git 2.56.1, the median
was 508.85 ms for the serial reads and 56.85 ms for the full snapshot reader
(8.95 times as fast). The serial reference starts with known paths, whereas
the reader also checks the manifest. A separate five-pair run comparing the
same snapshot operation with the reader from
`b2abef176536353df501a835f911ba077b0eda98` gave medians of 4,405.71 ms
and 40.16 ms respectively. Both comparisons returned identical fingerprints.

These are local observations on small files. Process launch costs dominate.
Repeat on the target operating system and representative files before relying
on a timing. The run measures neither interpretation nor reviewer time.
The updated suite passed 57 tests locally. The fictional demo flagged only
the routine claim after the amendment. No independent trial is inferred.
