# Luminary 2026 Security Specification

## 1. Data Invariants
1. **School Administration Isolation**: Only the bootstrapped school organizer (`lokeshzxcv14@gmail.com` with verified email) or verified Google users listed in `/admin_roster/{lowercaseEmail}` can mutate `site_config`, `admin_roster`, `categories`, or perform destructive/moderation actions on `nominees`, `ballots`, and `memories`.
2. **No Self-Privilege Escalation**: Non-admin users cannot read the full `admin_roster` list or write to `admin_roster`.
3. **Atomic Single-Vote Integrity**: A vote in `/ballots/{ballotId}` requires `ballotId == categoryId + '_' + voterToken`, verifies that the category and nominee exist and `votingOpen == true`, and atomically increments `nominees/{nomineeId}.voteCount` by exactly `+1` via `existsAfter` / `getAfter` batch verification.
4. **Memory Wall Integrity**: New memories must start with `heartsCount == 0`, `featured == false`, and `approved == true` (when `memoriesOpen == true`). Non-admins may only increment `heartsCount` by `+1` and cannot alter `approved`, `featured`, `authorName`, `title`, or `story`.
5. **Temporal Integrity & Strict Keys**: Every `create` validates exact `keys().hasAll(...)` and `keys().hasOnly(...)` and requires `createdAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated write to `/site_config/luminary_2026` attempting to flip `votingOpen`. -> `PERMISSION_DENIED`
2. Authenticated non-admin write to `/admin_roster/attacker@gmail.com` attempting privilege escalation. -> `PERMISSION_DENIED`
3. Unverified email admin spoof (`email_verified: false`) attempting to delete a category. -> `PERMISSION_DENIED`
4. Non-admin reading `/admin_roster` list to harvest staff emails. -> `PERMISSION_DENIED`
5. Shadow field injection on `/memories/{id}` adding `{ isAdmin: true }`. -> `PERMISSION_DENIED`
6. Memory submission attempting to pre-inflate `heartsCount: 500` or `featured: true`. -> `PERMISSION_DENIED`
7. Memory update by non-admin attempting to edit another student's `story` or `approved` flag. -> `PERMISSION_DENIED`
8. Nominee vote manipulation attempting `voteCount: existing + 100`. -> `PERMISSION_DENIED`
9. Nominee vote increment without an accompanying atomic `/ballots/{ballotId}` creation in the same batch. -> `PERMISSION_DENIED`
10. Duplicate ballot creation with existing `{categoryId}_{voterToken}` document ID. -> `PERMISSION_DENIED`
11. Resource poisoning with a 5KB string in `MemoryPost.title` or `Nominee.name` or document ID. -> `PERMISSION_DENIED`
12. Fake client timestamp (`createdAt: 2020-01-01`) on ballot or memory creation. -> `PERMISSION_DENIED`
