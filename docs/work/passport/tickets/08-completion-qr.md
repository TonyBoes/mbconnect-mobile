# 08: Completion QR code
Status: needs-owner
Blocked by: 06, Q14 (qrcode-generator approval)
Spec: ../spec.md
## What to build
The QR image of the completion payload (error correction M), drawn by the app.
## Acceptance criteria
- [ ] Test: the drawn matrix decodes to the payload (or matches the library's matrix for it)
## Test seam
Jest.
## Notes
