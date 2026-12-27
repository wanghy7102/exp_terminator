---
name: prepare-release-candidate
description: Build and audit an unpublished browser release candidate.
---

Follow docs/release-candidate.md. Verify version, commit, clean checkout and dependencies. Run npm ci and npm run check. The latter builds, packages, hashes and plays the extracted archive at two paths. Verify the exact ZIP and adjacent SHA-256 file in distribution. Test launch, input, progress, sound and saved data after reload where supported. Test embedded sizing and any advertised devices.

Record failures and untested hardware. Run listing preparation only against the same build. Hand off the archive path, checksum, evidence and readiness. Creating a candidate does not authorize tagging or publication.
