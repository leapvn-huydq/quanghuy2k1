# Flight test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-FLIGHT-001 | P0 | Load flight offer | SGN–HAN | Open flight page; wait for offer response | Fare 1,250,000 VND and 3 available seats displayed | — | Not Run | Implemented |
| TC-FLIGHT-002 | P0 | Create booking | DEMO-FLIGHT-001 | Enter valid synthetic passenger; submit | Pending payment; seats decrease by one | — | Not Run | Implemented |
| TC-FLIGHT-003 | P0 | Reject sold-out flight | Capacity 3 | Create three pending bookings; attempt fourth | 409 offer_sold_out; no extra booking | — | Not Run | Implemented |
| TC-FLIGHT-004 | P1 | Reject invalid passenger | Empty first name | Leave first name empty; submit | 400 invalid_passenger; stock unchanged | — | Not Run | Implemented |
| TC-FLIGHT-005 | P0 | Confirm paid booking | Valid booking | Create booking; simulate paid | CONFIRMED; stock remains reserved | — | Not Run | Implemented |
| TC-FLIGHT-006 | P0 | Failed payment releases seat | Valid booking | Create booking; simulate failed | PAYMENT_FAILED; seat restored | — | Not Run | Implemented |
| TC-FLIGHT-007 | P0 | Cancel unpaid booking | Pending booking | Create booking; cancel twice | First cancel succeeds; second rejected; seat restored once | — | Not Run | Implemented |
| TC-FLIGHT-008 | P0 | Refund confirmed booking | Confirmed booking | Pay booking; refund twice | REFUNDED; seat restored once; repeat rejected | — | Not Run | Implemented |
| TC-FLIGHT-009 | P1 | Search alternate route | Future departure | Search SGN–DAD; select dates | Matching offers only | — | Not Run | Planned |
| TC-FLIGHT-010 | P1 | Round trip validation | Return earlier than outbound | Choose return before departure | Validation; search not submitted | — | Not Run | Planned |
| TC-FLIGHT-011 | P1 | Filter and sort | Multiple carriers | Search multiple offers; filter direct; sort price | Only matching offers in price order | — | Not Run | Planned |
| TC-FLIGHT-012 | P0 | Reprice before checkout | Changed fare | Select offer; simulate fare increase; confirm | New price disclosed; explicit acceptance required | — | Not Run | Planned |
| TC-FLIGHT-013 | P0 | Issue ticket after payment | Paid booking | Pay booking; request ticket issue | Ticket number generated once | — | Not Run | Planned |
| TC-FLIGHT-014 | P0 | Void eligible ticket | Eligible ticket | Issue ticket; request void within policy | VOIDED; correct refund and inventory | — | Not Run | Planned |
| TC-FLIGHT-015 | P0 | Reissue quote | Higher fare; change fee | Select new flight; request quote | Fare difference and penalty itemized | — | Not Run | Planned |
| TC-FLIGHT-016 | P0 | Reissue confirmation | Valid quote | Accept valid quote; pay difference; confirm | New ticket linked to original; no duplicate charge | — | Not Run | Planned |
| TC-FLIGHT-017 | P0 | Reject expired reissue quote | Expired quote | Confirm expired quote | Rejected; original ticket unchanged | — | Not Run | Planned |
| TC-FLIGHT-018 | P0 | Reject nonrefundable fare | Nonrefundable fare | Request refund on restricted fare | Policy shown; no refund initiated | — | Not Run | Planned |
