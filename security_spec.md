# TAX SAHAY — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Default-deny catch-all: no collection or document is readable or writable unless explicitly matched.
2. Strict separation: `before_surveys` accepts only `surveyType == 'before'`; `after_surveys` accepts only `surveyType == 'after'`.
3. Public write, private read: residents can submit anonymous surveys/feedback without logging in, but public callers can NEVER `get`, `list`, `update`, or `delete` any document.
4. Admin-only reads: only authenticated administrators (`isAdmin()`) can read/list `before_surveys`, `after_surveys`, and `feedback`.
5. Immutable records: all `update` and `delete` operations are denied (`if false`) across all three collections.
6. Temporal integrity: `submittedAt` MUST equal `request.time` (written via `serverTimestamp()`).
7. Schema lock: every `create` requires exact whitelisted keys (`hasAll` + `hasOnly`) and bounded lengths/enums/integer ranges.
8. Path variable hardening: every `create`, `get` uses `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read of `before_surveys`**: `GET /before_surveys/abc123` with no auth.
2. **Unauthenticated list of `feedback`**: `LIST /feedback` with no auth.
3. **Ghost/shadow field injection**: `before_surveys` create containing `{ ..., isVerified: true }`.
4. **Cross-collection confusion**: `before_surveys` create with `surveyType: 'after'`.
5. **Fake timestamp backdating**: `before_surveys` create with `submittedAt: '2020-01-01T00:00:00Z'`.
6. **Out-of-range awareness score**: `after_surveys` create with `awarenessScore: 150`.
7. **Invalid language code**: `feedback` create with `language: 'fr'`.
8. **Oversized string poisoning**: `feedback` create with `suggestions` length 5000 chars.
9. **Short empty suggestion bypass**: `feedback` create with `suggestions: 'ok'` (< 5 chars).
10. **Invalid answer enum**: `before_surveys` create with `answers.primaryChallenge: 'custom_hack'`.
11. **Record tampering (update)**: `UPDATE /after_surveys/abc123` even as authenticated admin.
12. **Record deletion (delete)**: `DELETE /before_surveys/abc123` even as authenticated admin.

## 3. Red Team Audit Notes
- **Identity Spoofing**: No user-controlled `ownerId` or `role` fields exist on public survey collections; public writes cannot elevate privileges.
- **Value Poisoning**: Every key in `answers` is explicitly validated for exact enum value or integer range `1..5`; `hasAll` + `hasOnly` prevents missing or injected keys inside `answers`.
- **Admin Hardening**: Default `isAdmin()` requires `request.auth != null`. For multi-user Firebase projects where non-admin Auth accounts exist, uncomment the `admins/{uid}` check documented inside `firestore.rules`.
