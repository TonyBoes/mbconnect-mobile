# 07: Scan with the camera
Status: done
Blocked by: 05
Spec: ../spec.md
## What to build
Camera scanning with the status messages and permission flow, falling back to typing.
## Acceptance criteria
- [x] Tests with the camera mocked: permission denied, unsupported, a scanned payload goes through the same matching
## Test seam
Jest; device check.
## Notes
- 2026-12-09 owner approved the package (Q14).
- 2026-12-09 expo-camera ~58.0.14; plugin permission text is mbc-app's SETUP_NOTES wording. The snapshot's Android "Preparing scanner…" module install does not apply to expo-camera (no Google module), so it is dropped. Native opens on the camera (`camera` prop, set from Platform.OS in the route); web is typing only. Device check still needed in Expo Go: real scan, permission prompt, Open Settings.
