# B2C Travel — Manual QA test catalog

Independent fictional marketplace. All dates, policies, prices and customer references are synthetic. `Implemented` means the feature exists in source, not that the case passed. `Planned` means the requirement is proposed and cannot be signed off. No execution evidence is claimed.

For every case start a fresh local server unless the steps explicitly require shared state. Open `/` for Flight and `/travel` for other products. API base: `/api/travel`. Use a fresh synthetic order and valid signed webhook fixture where required. Never use real passenger, passport, payment or eSIM credentials.

| Suite | Cases | Feature available | Planned | File |
|---|---:|---:|---:|---|
| Flight | 18 | 8 | 10 | [Cases](flight.md) |
| Hotel | 14 | 10 | 4 | [Cases](hotel.md) |
| eSIM | 15 | 6 | 9 | [Cases](esim.md) |
| Visa | 10 | 7 | 3 | [Cases](visa.md) |
| Tour | 10 | 7 | 3 | [Cases](tour.md) |
| Payment | 10 | 7 | 3 | [Cases](payment.md) |
| Account | 5 | 0 | 5 | [Cases](account.md) |
| My Bookings | 4 | 2 | 2 | [Cases](my-bookings.md) |
| System | 10 | 7 | 3 | [Cases](system.md) |
| **Total** | **96** | **54** | **42** | |

P0 = critical revenue, inventory, security or state integrity; P1 = major customer journey or usability. Execution requires recording build SHA, environment, evidence and actual result. See [CSV catalog](test-cases.csv).


## V4 execution evidence

The table above records the original requirements baseline, not the current implementation inventory. Advanced cases have API coverage in V4, not necessarily a customer-facing UI. Use `qa-catalog-api`, `qa-catalog-ui-chromium`, `qa-catalog-ui-firefox`, `qa-catalog-ui-webkit` and `qa-catalog-unified` from the same GitHub Actions run for actual automated results. The unified gate requires all 96 catalog IDs to have passing mapped assertions and all regression jobs to succeed. Never equate this with 96 manually executed cases or comprehensive real-provider coverage.
