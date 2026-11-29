# Account test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-ACCOUNT-001 | P0 | Register account | Unique account | Submit valid synthetic credentials | Account created; password not exposed | — | Not Run | Planned |
| TC-ACCOUNT-002 | P0 | Login | Synthetic account | Submit valid then invalid credentials | Valid login succeeds; invalid rejected | — | Not Run | Planned |
| TC-ACCOUNT-003 | P0 | Session expiry | Expired token | Expire session; request protected order | 401; login required | — | Not Run | Planned |
| TC-ACCOUNT-004 | P0 | Order ownership | Two accounts | Customer B requests customer A order | 403 or 404; no data leak | — | Not Run | Planned |
| TC-ACCOUNT-005 | P1 | Password reset | Synthetic token | Request reset; reuse consumed token | Single-use reset token | — | Not Run | Planned |
