# Side Story — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A user account document `/users/{userId}` can ONLY be read, created, updated, or deleted by the authenticated, non-anonymous owner (`request.auth.uid == userId`). No user may list `/users`.
2. **Master Gate Relational Sync**: Neither `/users/{userId}/saves/{slotId}` nor `/users/{userId}/savePayloads/{slotId}` can be read, created, updated, or deleted unless the parent `/users/{userId}` document exists and `ownerId == request.auth.uid`.
3. **Atomic Summary + Payload Sync (Pillar 7)**: Creating or updating `/users/{userId}/saves/{slotId}` requires a matching `/users/{userId}/savePayloads/{slotId}` document in `existsAfter(...)` with an identical `clientTimestamp` (and vice versa).
4. **No Bulk Payload Enumeration**: Listing `/users/{userId}/savePayloads` is strictly denied (`allow list: if false`); only lightweight summaries under `/users/{userId}/saves` may be listed by their owner (`resource.data.ownerId == request.auth.uid`), and heavy payloads are fetched individually via `get` only when needed.
5. **Bounded Slot Identity**: `slotId` must be strictly one of `slot_1`, `slot_2`, `slot_3`, and `incoming().slotId == slotId` must match the path variable.
6. **Immutable Ownership & Server Timestamps**: `uid`, `ownerId`, `slotId`, and `createdAt` can never be mutated after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
7. **No Shadow Fields & Strict Size Limits**: Every write must pass `isValidUserProfile`, `isValidCloudSaveSummary`, or `isValidCloudSavePayload`, enforcing exact key allowlists (`hasAll`/`hasOnly`), field types, regex patterns, and bounded sizes synchronized with `firebase-blueprint.json`.
8. **Non-Anonymous & Verified Google Auth Integrity**: Anonymous sessions are blocked from Firestore writes (`sign_in_provider != 'anonymous'`), and Google-authenticated profiles require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **Unauthenticated Read/Write**: Anonymous/unauthenticated caller attempts to read `/users/u1` or write `/users/u1/saves/slot_1`.
2. **Cross-User Read (PII Leak)**: User `u2` attempts `get` on `/users/u1`, `list` on `/users/u1/saves`, or `get` on `/users/u1/savePayloads/slot_1`.
3. **Identity Spoofing on Create**: User `u1` creates `/users/u1` with `uid: "u2"`, or creates `/users/u1/saves/slot_1` or `savePayloads/slot_1` with `ownerId: "u2"`.
4. **Shadow Field Injection (Ghost Field)**: User `u1` creates or updates `/users/u1` or `/users/u1/saves/slot_1` including `isAdmin: true`, `role: "admin"`, or inline `savePayload`.
5. **Path ID Poisoning**: User `u1` attempts to write `/users/u1/saves/slot_99` or a 200-char junk document ID.
6. **Orphaned Save Write (Master Gate / Atomicity Bypass)**: User `u1` attempts to create `/users/u1/saves/slot_1` before `/users/u1` exists, or writes `savePayloads/slot_1` without updating `saves/slot_1` in the same batch.
7. **Client-Forged Timestamp**: User `u1` submits a backdated client timestamp for `createdAt` or `updatedAt` (`!= request.time`), or negative/overflowing `clientTimestamp`.
8. **Immutable Field Tampering**: User `u1` updates `/users/u1/saves/slot_1` or `/users/u1/savePayloads/slot_1` attempting to modify `createdAt`, `ownerId`, or `slotId`.
9. **Oversized String / Resource Poisoning**: User `u1` writes a 500-character `username` or 100-character `characterName` exceeding `firebase-blueprint.json` limits.
10. **Value Type Poisoning on Allowed Update Field**: User `u1` updates `/users/u1/saves/slot_1` setting `level: "99"` or `/users/u1/savePayloads/slot_1` setting `savePayload: "raw-json-string"`.
11. **Invalid Auth Provider / Unverified Google Claim Spoof**: User `u1` creates `/users/u1` with `authProvider: "google"` while `request.auth.token.email_verified == false`, or signs in as `anonymous`.
12. **Blanket Collection Enumeration**: User `u1` attempts `list` on `/users` or `list` on `/users/u1/savePayloads`.
