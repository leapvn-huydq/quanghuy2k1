# System test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-SYSTEM-001 | P0 | Invalid product type | type=car | GET catalog with unsupported type | 400 invalid_product_type | — | Not Run | Implemented |
| TC-SYSTEM-002 | P1 | Empty search results | ZZZ | Search nonexistent destination | Empty products array; empty-state message | — | Not Run | Implemented |
| TC-SYSTEM-003 | P0 | Reject real customer identifier | CUSTOMER-01 | Create with non-DEMO reference | 400 synthetic_customer_required | — | Not Run | Implemented |
| TC-SYSTEM-004 | P0 | Concurrent last inventory | One remaining unit | Submit two orders for last unit simultaneously | One 201 and one 409; no oversell | — | Not Run | Implemented |
| TC-SYSTEM-005 | P1 | Mobile responsive | 360×800 viewport | Open travel at 360px; select and checkout | No horizontal overflow; controls accessible | — | Not Run | Implemented |
| TC-SYSTEM-006 | P1 | Cross-browser journey | Chromium Firefox WebKit | Run travel checkout on three browser engines | Same business outcomes | — | Not Run | Implemented |
| TC-SYSTEM-007 | P0 | Partner timeout recovery | Timeout fixture | Simulate provider timeout after payment; retry | Order reconciled without duplicate fulfillment | — | Not Run | Planned |
| TC-SYSTEM-008 | P0 | Database restart recovery | Persistent DB | Restart service after paid order | Order and payment event survive restart | — | Not Run | Planned |
| TC-SYSTEM-009 | P1 | Performance smoke | 50 local requests | Send bounded concurrent catalog requests | No errors; measured p95 within demo budget | — | Not Run | Planned |
| TC-SYSTEM-010 | P1 | Accessibility keyboard | Keyboard only | Navigate search and checkout with keyboard | Visible focus and usable controls | — | Not Run | Implemented |
