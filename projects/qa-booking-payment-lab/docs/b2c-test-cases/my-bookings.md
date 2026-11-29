# My Bookings test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-ORD-001 | P0 | Retrieve travel order | Valid order ID | Create order; GET its ID | Correct product, amount and status | — | Not Run | Implemented |
| TC-ORD-002 | P0 | Unknown order | Unknown ID | GET missing order | 404 order_not_found | — | Not Run | Implemented |
| TC-ORD-003 | P1 | Filter booking history | Multiple orders | Filter by product and status | Only matching owned orders | — | Not Run | Planned |
| TC-ORD-004 | P1 | Download voucher | Confirmed order | Download confirmed hotel/tour voucher | Correct synthetic reference and dates | — | Not Run | Planned |
