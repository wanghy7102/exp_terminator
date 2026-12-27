---
name: release-game
description: Verify and deliver an approved browser release through the draft workflow.
---

Use prepare-release-candidate first. Confirm the exact version, reviewed main commit and authorization for the requested steps. Check remote tags, releases, PR state and passing jobs for this SHA. Never move an existing tag or assume the local checkout is current.

Push the approved vMAJOR.MINOR.PATCH tag matching package.json. Monitor the matching Release workflow. On failure inspect logs and report the blocked step. The workflow checks the package, verifies the downloaded artifact and creates a draft. Download the draft ZIP and checksum together, verify both and compare the build with the tested revision. Record notes, limitations and controls.

Publish only when authorized. Verify the public status, release URL, tag target and downloadable assets again. Report exact links and remaining gaps. Store publication is separate.
