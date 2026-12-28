# Candidate and distribution

[M11 review](https://github.com/wanghy7102/exp_terminator/issues/29) · [Candidate evidence](../docs/release-candidate.md)

Build from a clean checkout using Node 24 and npm ci. Package the contents of dist under a root index.html. Identical inputs on the same toolchain must retain the same SHA-256 after changes to file times or iteration order.

Verify the adjacent checksum and play the extracted ZIP at both / and /games/exp-terminator/. Reject absolute asset URLs or missing images. Muting must survive restart and a phone-sized reload.

Require passing PR checks. Tagging and publishing each require owner approval. A matching version tag creates a draft release with the tested archive and checksum. Verify both again after download.

## Store preparation

[M12 review](https://github.com/wanghy7102/exp_terminator/issues/31) · [Capture and publication checklist](../docs/itch-io/README.md)

Both listing commands must reject a mismatched archive checksum before capture. Produce a separate title cover and five distinct gameplay frames spanning all three sectors. Use ordinary controls on the extracted candidate. Keep copy and images local pending owner authorization.
