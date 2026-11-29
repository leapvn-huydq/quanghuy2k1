# Tour test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-TOUR-001 | P1 | Search destination | Ha Long | Choose Tours; search Ha Long | Ha Long demo tour displayed | — | Not Run | Implemented |
| TC-TOUR-002 | P0 | Calculate group price | 2027-03-20 | Select Ha Long; quantity 3; quote | 3,300,000 VND | — | Not Run | Implemented |
| TC-TOUR-003 | P0 | Reject wrong departure | 2027-03-21 | Set alternate date; quote | 400 invalid_departure | — | Not Run | Implemented |
| TC-TOUR-004 | P0 | Reject insufficient capacity | Capacity 4 | Quote five guests for Ha Long | 409 insufficient_inventory | — | Not Run | Implemented |
| TC-TOUR-005 | P0 | Confirm tour | Valid tour | Create order; pay | CONFIRMED; synthetic reference | — | Not Run | Implemented |
| TC-TOUR-006 | P0 | Cancel pending tour | Pending order | Create order; cancel; quote again | CANCELLED; capacity restored | — | Not Run | Implemented |
| TC-TOUR-007 | P0 | Refund confirmed tour | Confirmed order | Pay; refund twice | First refund succeeds; second rejected | — | Not Run | Implemented |
| TC-TOUR-008 | P1 | Reschedule tour | Available departure | Quote another departure; confirm | New date; correct price difference | — | Not Run | Planned |
| TC-TOUR-009 | P1 | Change participant count | Available seats | Increase pax on confirmed order | Capacity and price updated atomically | — | Not Run | Planned |
| TC-TOUR-010 | P0 | Operator cancellation | Confirmed tour | Simulate operator cancelling departure | Affected customers eligible for refund | — | Not Run | Planned |
