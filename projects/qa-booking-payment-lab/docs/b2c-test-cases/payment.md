# Payment test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-PAYMENT-001 | P0 | Reject forged webhook | Missing signature | Send unsigned travel callback | 401 invalid_signature; order unchanged | — | Not Run | Implemented |
| TC-PAYMENT-002 | P0 | Reject incorrect amount | Amount minus 1 | Send signed callback with wrong amount | 422 amount_mismatch; order unchanged | — | Not Run | Implemented |
| TC-PAYMENT-003 | P0 | Replay identical callback | Same event ID and payload | Send same signed event twice | First processed; second duplicate; no second fulfillment | — | Not Run | Implemented |
| TC-PAYMENT-004 | P0 | Conflicting event ID | Different status | Reuse event ID with altered payload | 409 event_id_conflict | — | Not Run | Implemented |
| TC-PAYMENT-005 | P0 | Reject payment after cancellation | Cancelled order | Cancel order; send valid paid callback | 409 invalid_status_transition | — | Not Run | Implemented |
| TC-PAYMENT-006 | P0 | Ignore client price override | Valid product | Create order with amount 1 | Server-calculated amount retained | — | Not Run | Implemented |
| TC-PAYMENT-007 | P0 | Reject unknown order | Unknown ID | Send valid signed event for missing ID | 404 order_not_found | — | Not Run | Implemented |
| TC-PAYMENT-008 | P1 | Apply promotion | Synthetic coupon | Apply valid and expired coupon | Correct discount; expired coupon rejected | — | Not Run | Planned |
| TC-PAYMENT-009 | P0 | Partial refund | Eligible partial amount | Refund one item of multi-item order | Refund ledger matches remaining balance | — | Not Run | Planned |
| TC-PAYMENT-010 | P0 | Reconciliation | Missing callback | Compare gateway event ledger and order totals | Discrepancy reported; no duplicate charge | — | Not Run | Planned |
