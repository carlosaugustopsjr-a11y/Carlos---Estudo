# Câmara Quest 2027 — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Master Relationship Map

- **Single Authorized Personal Account**: Only a verified Firebase Auth user whose `request.auth.token.email == 'carlosaugustopsjr@gmail.com'` AND `request.auth.token.email_verified == true` AND `request.auth.uid == userId` may read or write under `/users/{userId}`.
- **Master Gate Invariant**: No subcollection document under `/users/{userId}/state/{sectionId}` or `/users/{userId}/lessons/{lessonId}` may be read or written unless the parent `/users/{userId}` document exists and its stored `uid` strictly matches `request.auth.uid`.
- **PII Isolation**: `/users/{userId}` contains `email`. Collection listing (`allow list`) on `/users` is strictly denied; `allow get` is strictly limited to `isVerifiedPersonalOwner(userId)`.
- **Schema & Ghost-Field Prevention**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`; every update begins with the entity's `isValid[Entity](incoming())` helper and restricts mutations via `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
- **Immutability & Temporal Integrity**: `uid`, `email`, `ownerId`, `sectionId`, `lessonId`, and `createdAt` are strictly immutable after creation. `createdAt` (on create) and `updatedAt` (on create/update) MUST strictly equal `request.time`.
- **Native Maps Only**: Structured study state and lessons are stored as native Firestore Maps (`payload`, `lessonData`) with bounded sizes and validated IDs (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars) — never `JSON.stringify` blobs.
- **Secure List Queries**: `allow list` on `state` and `lessons` explicitly validates `resource.data.ownerId == request.auth.uid` on the rules side (never delegating security to client queries).

---

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads below MUST fail with `PERMISSION_DENIED`:

1. **Unauthenticated Profile Read (`GET /users/uid_carlos`)**: `{ "auth": null }`
2. **Email Spoofing Without Verification (`CREATE /users/uid_spoof`)**: Auth has `email: "carlosaugustopsjr@gmail.com"`, `email_verified: false`.
3. **Cross-User PII Read (`GET /users/uid_carlos`)**: Authenticated verified user `uid_other` (`other@gmail.com`) attempts to read Carlos's profile.
4. **Root Collection Scrape (`LIST /users`)**: Authenticated owner attempts to list `/users` collection.
5. **Shadow / Ghost Field Injection (`CREATE /users/uid_carlos`)**: Valid UserProfile payload + ghost field `{ "isAdmin": true }`.
6. **Client-Forged Timestamp (`CREATE /users/uid_carlos`)**: Valid UserProfile payload with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` (`request.time`).
7. **Orphaned Subcollection Write (`CREATE /users/uid_carlos/lessons/lesson_1`)**: Valid StudyLesson created before parent `/users/uid_carlos` exists (violates Master Gate).
8. **Identity Hijack (`CREATE /users/uid_carlos/state/progress_logs`)**: `ownerId: "uid_attacker"` instead of `request.auth.uid`.
9. **Path ID Poisoning (`CREATE /users/uid_carlos/lessons/bad..id/../../hack`)**: Invalid characters or >128 char document ID.
10. **Invalid Section Allowlist Bypass (`CREATE /users/uid_carlos/state/shadow_section`)**: `sectionId: "shadow_section"` not in blueprint enum.
11. **Immutable Field Tampering (`UPDATE /users/uid_carlos/lessons/lesson_1`)**: Attempt to mutate `ownerId`, `lessonId`, or `createdAt` during an update.
12. **Value Poisoning on Allowed Key (`UPDATE /users/uid_carlos/lessons/lesson_1`)**: Attempt to set `title` to a 10,000-character string or boolean (`title: true`), or `lessonData` to a string instead of a map.
