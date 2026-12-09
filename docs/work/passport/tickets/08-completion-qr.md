# 08: Completion QR code
Status: done
Blocked by: 06
Spec: ../spec.md
## What to build
The QR image of the completion payload (error correction M), drawn by the app.
## Acceptance criteria
- [x] Test: the drawn matrix decodes to the payload (or matches the library's matrix for it)
## Test seam
Jest.
## Notes
- 2026-12-09 owner approved the package (Q14).
- 2026-12-09 src/passport/QrCode.tsx: Views on a white backing (280, quiet zone 4 modules), level M, UTF-8 bytes via TextEncoder (the library's UTF-8 helper exists only in its CommonJS build; Metro loads the ESM one, which Jest does not exercise). Tests: src/__tests__/passport-qr.test.tsx (matches the library matrix; module counts). Not tested: that a phone camera decodes it (owner's manual check with the prize-desk tool).
- Coordinator: full verify 738; decoded the QR from the light, dark and 200% screenshots with zbarimg: payload exact. Review item: the page shows the live tier when the latched tier is null while the QR carries the latched (empty) one; the fixture's tier:null can't happen in a real run, but the page should use the latched tier like the QR.
