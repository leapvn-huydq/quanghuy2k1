# eSIM test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-ESIM-001 | P1 | Search country | Japan | Choose eSIM; search Japan | Japan 5 GB / 7 days plan shown | — | Not Run | Implemented |
| TC-ESIM-002 | P0 | Compatibility validation | Unchecked | Select plan; leave compatibility unchecked; quote | 400 device_compatibility_required | — | Not Run | Implemented |
| TC-ESIM-003 | P0 | Purchase and issue | Japan plan | Select compatible plan; create; pay | ISSUED; synthetic eSIM reference | — | Not Run | Implemented |
| TC-ESIM-004 | P0 | Failed payment | Valid order | Create order; simulate failed | PAYMENT_FAILED; stock restored | — | Not Run | Implemented |
| TC-ESIM-005 | P0 | Cancel unpaid eSIM | Pending order | Create order; cancel | CANCELLED; inventory restored | — | Not Run | Implemented |
| TC-ESIM-006 | P0 | Reject refund issued eSIM | ISSUED | Pay order; request refund | 409 refund_not_allowed under current demo rule | — | Not Run | Implemented |
| TC-ESIM-007 | P0 | Provision separately | Paid order | Pay; call provision API | Unique profile issued; no real QR credentials | — | Not Run | Planned |
| TC-ESIM-008 | P0 | Activate profile | Provisioned profile | Activate provisioned eSIM | ACTIVATED; validity starts once | — | Not Run | Planned |
| TC-ESIM-009 | P0 | Reject activation before payment | Pending order | Call activation on unpaid order | Rejected; profile unchanged | — | Not Run | Planned |
| TC-ESIM-010 | P0 | Duplicate activation | Active profile | Activate twice | No second activation or validity reset | — | Not Run | Planned |
| TC-ESIM-011 | P1 | Usage query | 1 GB consumed | Consume simulated data; query usage | Remaining quota decreases correctly | — | Not Run | Planned |
| TC-ESIM-012 | P0 | Top-up | Active plan | Pay for additional quota; replay callback | Quota increases once | — | Not Run | Planned |
| TC-ESIM-013 | P0 | Cancel unused issued profile | Unactivated profile | Cancel eligible unused profile | Profile revoked; eligible refund | — | Not Run | Planned |
| TC-ESIM-014 | P0 | Reject cancellation after use | Active used profile | Cancel used profile | Policy rejection; no refund | — | Not Run | Planned |
| TC-ESIM-015 | P1 | Expiry | Expired profile | Advance synthetic clock beyond validity | EXPIRED; usage blocked | — | Not Run | Planned |
