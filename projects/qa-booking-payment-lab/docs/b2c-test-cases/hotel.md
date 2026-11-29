# Hotel test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-HOTEL-001 | P1 | Search destination | Da Nang | Open travel; choose Hotels; search Da Nang | Only Coastal Demo Hotel returned | — | Not Run | Implemented |
| TC-HOTEL-002 | P0 | Calculate multi-night quote | 2027-03-10 to 2027-03-12 | Select hotel; enter two nights and one room; calculate | 1,700,000 VND | — | Not Run | Implemented |
| TC-HOTEL-003 | P0 | Reject reversed dates | 2027-03-12 to 2027-03-10 | Set checkout before checkin; calculate | 400 invalid_stay | — | Not Run | Implemented |
| TC-HOTEL-004 | P1 | Reject invalid calendar date | 2027-03-32 | POST quote with invalid date | 400 invalid_date | — | Not Run | Implemented |
| TC-HOTEL-005 | P0 | Reject excess occupancy | 3 guests | Select one room; enter three guests; calculate | 400 invalid_occupancy | — | Not Run | Implemented |
| TC-HOTEL-006 | P0 | Overlapping inventory | 3 rooms | Reserve all three rooms for two nights; quote overlapping stay | 409 insufficient_inventory | — | Not Run | Implemented |
| TC-HOTEL-007 | P0 | Nonoverlapping inventory | Adjacent stay | Reserve all rooms; quote stay starting at checkout | Quote succeeds | — | Not Run | Implemented |
| TC-HOTEL-008 | P0 | Cancel restores room nights | 2 nights | Create order; cancel; quote same stay | Availability restored on both nights | — | Not Run | Implemented |
| TC-HOTEL-009 | P0 | Paid hotel voucher reference | Valid stay | Create order; simulate paid | CONFIRMED; synthetic booking reference | — | Not Run | Implemented |
| TC-HOTEL-010 | P0 | Refund confirmed stay | Confirmed order | Pay order; refund; quote same dates | REFUNDED; room inventory restored | — | Not Run | Implemented |
| TC-HOTEL-011 | P1 | Change stay dates | Available dates | Quote alternate dates; confirm amendment | New dates and price; old stock released | — | Not Run | Planned |
| TC-HOTEL-012 | P0 | Reject unavailable amendment | Sold-out date | Attempt move to sold-out dates | Original booking remains unchanged | — | Not Run | Planned |
| TC-HOTEL-013 | P0 | Cancellation penalty | Penalty policy | Cancel after free cancellation deadline | Correct fee and refund shown | — | Not Run | Planned |
| TC-HOTEL-014 | P1 | Room type and meal filter | Multiple room types | Filter twin room with breakfast | Only matching rooms displayed | — | Not Run | Planned |
