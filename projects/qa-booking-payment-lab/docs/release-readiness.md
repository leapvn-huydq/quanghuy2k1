# QA release-readiness checklist — B2C Travel & Services QA Lab

| Gate | Evidence |
| --- | --- |
| Manual requirements catalog | [96 cases](b2c-test-cases/README.md), baseline expectations; not a manual execution record |
| Native API/domain and SQLite regression | CI artifact: last-run.json and last-run.txt |
| Catalog traceability | CI artifact: catalog-run.json, catalog-run.md and catalog-run.tap; explicit partial/blocked results |
| Browser regression | Chromium, Firefox, WebKit JSON/JUnit, HTML report and failure evidence |
| Stability | Chromium repeated three times without retries |
| Performance | Local synthetic smoke only; not a production SLA |
| External partner, production deployment and real money | Out of scope |

[Latest CI runs](https://github.com/leapvn-huydq/quanghuy2k1/actions/workflows/qa-portfolio-ci.yml). Sign off a specific commit only after all CI jobs succeed and outstanding partial/blocked scenarios are reviewed. A successful pipeline is not a claim of full manual coverage or production acceptance. Historical baseline reports are kept for comparison.


V4 additionally requires the Unified 96-case catalog evidence job to pass. Check the `qa-catalog-unified` artifact against the exact commit SHA. The scoped keyboard test covers visible focus and checkout navigation, not complete WCAG compliance. Signed mock operator/payment endpoints are synthetic fixtures; never deploy this lab publicly.
