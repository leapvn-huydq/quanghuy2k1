# Visa test cases

Precondition: fresh localhost lab; synthetic data only. Planned features require implementation before execution. All cases are Not Run.

| ID | Priority | Scenario | Test data | Steps | Expected result | Actual result | Status | Feature |
|---|---|---|---|---|---|---|---|---|
| TC-VISA-001 | P1 | Search visa service | Australia | Choose Visa; search Australia | Visitor assistance displayed | — | Not Run | Implemented |
| TC-VISA-002 | P0 | Checklist validation | Unchecked | Select service; leave checklist unchecked; quote | 400 document_checklist_required | — | Not Run | Implemented |
| TC-VISA-003 | P0 | Submit paid application | Synthetic customer | Complete checklist; create; pay | SUBMITTED; synthetic application reference | — | Not Run | Implemented |
| TC-VISA-004 | P0 | Approve application | Submitted order | Pay order; simulate approval | APPROVED | — | Not Run | Implemented |
| TC-VISA-005 | P0 | Reject application | Submitted order | Pay order; simulate rejection | REJECTED | — | Not Run | Implemented |
| TC-VISA-006 | P0 | Reject premature decision | Pending order | Create unpaid order; call review | 409 invalid_status_transition | — | Not Run | Implemented |
| TC-VISA-007 | P0 | Cancel unpaid application | Pending order | Create order; cancel | CANCELLED | — | Not Run | Implemented |
| TC-VISA-008 | P1 | Amend checklist | Incomplete application | Request missing synthetic document; resubmit | New checklist version retained | — | Not Run | Planned |
| TC-VISA-009 | P0 | Withdraw submitted application | Submitted application | Request withdrawal | WITHDRAWN; refund policy evaluated | — | Not Run | Planned |
| TC-VISA-010 | P1 | Protect applicant data | Synthetic applicant | Inspect logs and other customer access | No sensitive documents exposed | — | Not Run | Planned |
