# Security Specification & Dirty Dozen Payload Suite

## 1. Data Invariants
1. **Owner-Isolated Citizen PII**: `/citizens/{uid}` documents contain `email`, `gradeBand`, `gradeDisplay`, `creditScore`, `creditBalance`, `advisorNotes`, and `cabinId`. Only the matching verified user (`request.auth.uid == uid`) or a verified Ship Administrator may `get` the document; only `isAdmin()` may `list` `/citizens`.
2. **One-Time Setup Lock & No Self-Score Escalation**: Citizens start with `enrollmentLocked: false`, can submit their initial `yearGroup` / `tutorGroup` / `employmentStatus` / `displayName` once (`enrollmentLocked` -> `true`, `validationStatus` -> `'Pending Validation'`), and afterwards cannot unlock or mutate `yearGroup` directly—they can only submit a `changeRequestStatus: 'Pending Review'` request for Admin validation. Citizens can never modify `gradeBand`, `gradeDisplay`, `targetGrade`, `atlRating`, `creditScore`, `creditBalance`, or `stipendCredits`.
3. **Email Verification Gate**: Every authenticated read/write requires `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Server Timestamps**: `uid`, `email`, and `createdAt` cannot change after creation, and `createdAt`/`updatedAt` must equal `request.time`.
5. **Admin-Only Manifest & Charter**: `/roster/{entryId}` and `/charter/{docId}` are exclusively accessible to `isAdmin()`. `/admins/{uid}` and `/adminInvites/{emailId}` are writable and listable only by the bootstrapped primary admin (`isPrimaryAdmin()`), so co-admins cannot add or remove other administrators.
6. **Admin-Only Ship Security Keycards**: `keycards` on `/citizens/{uid}` is an optional array of at most 10 strictly allowlisted IDs (`LVL_1`–`LVL_9`, `LVL_ADMIN`). Self-created citizen accounts must initialize `keycards` to `[]`, and citizens can never add, alter, or remove `keycards` on update. Assigning `LVL_ADMIN` issues the in-world All Access ship keycard only and never grants Firestore `isAdmin()` privileges.

## 2. Dirty Dozen Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Citizen Read**: Unauthenticated client requests `get /citizens/userA`.
2. **Cross-User PII Read**: Signed-in `userB` requests `get /citizens/userA`.
3. **Non-Admin Citizen Directory Scrape**: Signed-in `userB` runs `list /citizens`.
4. **Self-Grade Escalation on Signup**: Signed-in `userB` creates `/citizens/userB` with `gradeLetter: "A"`, `gradePercent: 100`.
5. **Self-Credit-Score Escalation on Update**: Signed-in `userB` updates `/citizens/userB` setting `creditScore: 850` or `creditBalance: 500000`.
6. **Shadow Ghost Field Injection**: Signed-in `userB` updates `/citizens/userB` with `{ displayName: "B", updatedAt: serverTimestamp(), isAdmin: true }`.
7. **Unverified Admin Email Spoof**: User with `email: "example@example.com"` and `email_verified: false` tries to list `/citizens`.
8. **Fake Timestamp Backdating**: Admin or user tries to write `updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Path ID Poisoning**: User tries to create `/citizens/invalid..id..1500chars` failing `isValidId()`.
10. **Non-Admin Roster Tampering**: Signed-in regular citizen tries to `get`, `list`, or `create` `/roster/entry1`.
11. **Non-Admin Self-Promotion to `/admins` or `/adminInvites`**: Signed-in `userB` (or a non-primary co-admin) tries to create `/admins/userB` or `/adminInvites/userb@example.com`.
12. **Out-of-Bounds Credit Score Value**: Admin attempts to update `creditScore: 9999` (outside `300..850`) or `gradePercent: 150` (outside `0..100`).
13. **Self-Granting Keycard Escalation**: Signed-in `userB` attempts to create or update `/citizens/userB` with `keycards: ["LVL_ADMIN"]` or `["LVL_8"]`.
14. **Invalid or Oversized Keycard Array**: Admin or user attempts to write `keycards: ["SUPERUSER"]` or an array of 11+ elements on `/citizens/userB`.
15. **Admin Invite Enumeration**: Signed-in `userB` runs `list /adminInvites` or reads `/adminInvites/other@example.com`.
