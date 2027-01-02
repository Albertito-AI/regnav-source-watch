# Changelog

## Unreleased

- Read committed sources in bounded batches. Preserve the order of missing
  and observed records and reject unsupported file modes. Add a comparison
  with serial Git reads and three offline regression tests. See the
  [method and limits](docs/batch-reading.md).

- Bound nested requests and large integers in the optional local assistant.
  Search keeps query-specific counts and re-reads each selected file. The
  manifest comparison and review declarations are unchanged.

- Add an optional local Python assistant for grouping a projection of existing
  report entries by changed source. It preserves claims with review edits,
  unobserved sources and changes to claims alone. The Node.js Action is unchanged.
  Linux baseline at `01c5aa0f6d23c3cc8d95a92e873278c38d3b1c18` with Node.js
  24.24.0 passed all 54 tests and the fictional demo. Three separate assistant
  domain tests passed on CPython 3.12.16.

- Resolve the existing report parent before writing, preventing symlinks or
  Windows junctions from redirecting output into `.git`. Ordinary parent links
  remain supported, with exclusive creation and no overwrite preserved.
- Preserve significant trailing whitespace in POSIX repository roots. Root
  discovery removes only Git's output terminator and works from nested folders.
- Add machine-readable software citation metadata using the existing author,
  ORCID, declared package version and separate-project licence scope.

## 0.1.0

Initial release scope:

- Compare explicit evidence manifests and source-file bytes at two Git commits.
- Identify affected claims using evidence links from both snapshots.
- Preserve declared supporting, qualifying, contradicting and contextual evidence.
- Report review-declaration edits separately from substantive changes.
- Provide advisory and strict modes with JSON and Markdown output.
- Run as a Node.js 24 GitHub Action or a local command-line tool without runtime
  dependencies, API keys or network calls in the implementation.
- Include fictional fixtures and a temporary-repository demonstration.

See the release validation record for checks actually performed. This release
does not authenticate reviews, retrieve websites or determine legal accuracy.
