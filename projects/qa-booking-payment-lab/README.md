# End-to-End QA Engineering Portfolio

**Manual, API, UI Automation & AI-Assisted Testing**

### B2C Travel & Services QA Lab

[![QA CI](https://github.com/leapvn-huydq/quanghuy2k1/actions/workflows/qa-portfolio-ci.yml/badge.svg?branch=main)](https://github.com/leapvn-huydq/quanghuy2k1/actions/workflows/qa-portfolio-ci.yml)

[CI evidence & demo screenshot](https://github.com/leapvn-huydq/quanghuy2k1/actions) · [Test plan](docs/test-plan.md) · [Traceability](docs/traceability.md)

**Duong Quang Huy** | QA/QC Engineer | Manual QA, API Testing, Playwright, CI and AI-enabled QC workflows

> **Independent personal project.** This repository is a fictional QA testing sandbox. It does not use, copy, connect to, or represent any client/company website, system, source code, test account or production data.

## Project description

A local-only travel booking sandbox, built from scratch for **end-to-end quality assurance practice**. It includes a realistic but simplified booking lifecycle, mock partner responses, synthetic payment callbacks with HMAC validation, an interactive browser UI, automated API/domain regression, Playwright scenarios across three browser engines, and QA deliverables from requirement analysis through release sign-off. AI workflow examples show how Cursor, Claude Code, rules, skills and MCP can assist a human QC engineer without replacing validation.

**Suggested GitHub repository description:**

> Personal QA Automation portfolio: Playwright UI + Node.js API tests, booking/payment webhook mocks, 96-case manual catalog, manual QA docs, CI and Cursor/Claude workflows.

### At a glance

| Category | Implementation |
| --- | --- |
| Scope | Flight, hotel, eSIM, visa, tour, payment, synthetic accounts, order history and partner failures |
| Manual QA | Business rules, test plan, scenario matrix, test case catalog, risk analysis, defect and release documents |
| API and domain regression | Node.js built-in test runner; current counts in CI artifacts |
| UI automation | Chromium, Firefox, WebKit; catalog-ID browser scenarios and repeat stability |
| Technologies | JavaScript, Node.js 22+, Playwright, REST/JSON, HMAC SHA-256, GitHub Actions |
| AI workflow | Cursor project rules, two reusable Cursor skills, Claude Code instructions, MCP example (no secrets) |
| Infrastructure | Localhost HTTP API; optional single-process SQLite travel snapshots; no external providers |

## Visual demo

From `projects/qa-booking-payment-lab`, start the service with `npm start`, then open **http://127.0.0.1:3100**. It has a deliberately fictional airline offer, a passenger form, and controls to simulate payment confirmation, failure, cancellation and refunds. Each action updates booking state and seat availability through the API.

This app is **not deployed online**. A GitHub source repository does not automatically host a dynamic Node.js API. A production deployment would require a separate hosting decision, configuration and security review.

## Project architecture

```text
Web browser (vanilla JS + CSS)
      |
      v
Node.js REST API on 127.0.0.1
      |
      +--> Offer simulator (success / invalid response / unavailable)
      +--> Booking domain (capacity, validation, lifecycle)
      +--> Synthetic payment webhook (HMAC, duplicate protection)
      +--> Local demo payment controls (no actual money)
      |
      v
In-memory Maps + optional SQLite travel snapshots

Test layers:
  Node.js API tests --> local HTTP endpoints + response contracts
  Domain unit tests --> validation, HMAC and state rules
  Playwright UI tests --> browser journey, status, form validation
  GitHub Actions --> syntax check, API report, browser test workflow
```

Read [System architecture and business rules](docs/architecture.md) for the state-transition diagram and detailed design.

## Quick start

Requirements: **Node.js 22+**; API tests have **no external package dependency**.

```bash
# Run local mock app
npm start
# Open http://127.0.0.1:3100

# Run the complete verified API/domain regression offline
npm run test:api

# Run a smoke subset
npm run test:smoke

# Generate machine-readable and text execution reports
npm run test:report

# Validate JavaScript syntax
npm run lint
```

**UI automation requires Playwright** and a browser runtime:

```bash
npm ci
npx playwright install --with-deps chromium firefox webkit
npm run test:ui
npm run report:ui
```

For environments where Chromium is installed separately, set `CHROMIUM_EXECUTABLE` to the executable path and run `npm run test:ui -- --project=chromium`. No actual airline/payment provider is called. Playwright test scripts run a fresh ephemeral server per test, so test data does not leak between scenarios.

GitHub Actions for this profile repository is defined at [the repository-root workflow](../../.github/workflows/qa-portfolio-ci.yml) and is **not scheduled**; it runs on pushes, pull requests and manual invocation, using only the synthetic test system.

## Automation framework v2

- `tests/pages/`: page objects for reusable booking actions and stable locators.
- `tests/fixtures/`: isolated localhost server for each UI test.
- `playwright.config.js`: Chromium, Firefox and WebKit, zero retries, HTML/JUnit reports, failure screenshot, trace and video.
- `npm run test:stability`: Chromium scenarios repeated three times without retries.
- `npm run demo:screenshot`: captures a real synthetic paid-booking screen to `reports/demo-booking.png`. CI uploads it with the browser evidence.
- Recovery and offer-loading tests cover delayed responses and payment status reconciliation.

## Manual QA documentation

| Artifact | Purpose |
| --- | --- |
| [HTTP API contract](docs/openapi-summary.md) | Endpoints, example payload and error codes |
| [Requirements and business rules](docs/requirements.md) | Functional rules, validations, failure states, assumptions |
| [Test plan](docs/test-plan.md) | Scope, approach, environment, entry/exit criteria, risks |
| [Test scenario catalog](docs/test-scenarios.md) | Manual scenario coverage for booking, payments, inventory, negative paths |
| [Automated case matrix](docs/test-case-matrix.md) | ID and intent of every automated check |
| [Detailed sample test cases](docs/test-case-examples.md) | Preconditions, test data, steps and expected results |
| [Traceability](docs/traceability.md) | Requirement-to-test mapping |
| [Test execution report](docs/test-execution-report.md) | Verified status, limitations, defects and release recommendation |
| [Defect template](docs/defect-template.md) | Reproduction, expected/actual, evidence, severity and priority |
| [Release readiness checklist](docs/release-readiness.md) | QA sign-off evidence and open-risk review |
| [Automation strategy](docs/automation-strategy.md) | Scope selection, CI design and maintainability |

## AI-enabled QA workflow

This portfolio deliberately includes **human-reviewed instructions**, not a claim that AI can approve every change or test customer production systems without checks.

- [Cursor rules](.cursor/rules/qa-workflow.mdc): requirements analysis, test design, execution and reporting standards.
- [Cursor skill - QA test designer](.cursor/skills/qa-test-designer/SKILL.md): turn rules into a scenario matrix and atomic test cases.
- [Cursor skill - QC test runner](.cursor/skills/qa-test-runner/SKILL.md): select an existing suite, run locally, attach evidence and draft a factual summary.
- [Claude Code guide](CLAUDE.md): project structure and safety constraints for AI-assisted coding/debugging.
- [MCP example](.cursor/mcp.json.example): optional, placeholder configuration; no tokens, servers, credentials or customer endpoints.
- [QA operating workflow](docs/qa-workflow.md): from story/acceptance criteria through smoke, regression and release readiness.

## How this demonstrates my experience

This original demo translates areas from my QA work into a **safe and shareable learning project**: scenario design, regression and negative testing, booking/payment state logic, mocked integrations, browser/API automation, CI and documentation. It does not make the client's proprietary code public.

- [Security and confidentiality scope](docs/safety.md)

## Limitations (intentional)

- No production payments, actual ticket issuance, airline inventory, real customer data or external integrations.
- Optional local SQLite travel persistence and synthetic account sessions; not production-ready authentication or multi-instance storage.
- Refund is a **synthetic status transition**, not a gateway refund or bank transfer.
- This is a teaching/portfolio system, not a commerce platform.
- Historical v1 baseline verified in [GitHub Actions CI](https://github.com/leapvn-huydq/quanghuy2k1/actions/runs/45923262100): **55/55 API/domain checks and 8/8 Playwright UI checks passed** on Ubuntu 24.04. This does not establish production readiness or coverage of external providers.

## Author and contact

**Duong Quang Huy** - QA/QC Engineer, Ho Chi Minh City, Vietnam  
GitHub: [@leapvn-huydq](https://github.com/leapvn-huydq)  
Email: [duonghuy0304@gmail.com](mailto:duonghuy0304@gmail.com)

---

*Original fictional project. Built to demonstrate testing method, not access to any client code or live production system.*

## Multi-product extension

Open `/travel` for Hotel, eSIM, Visa and Tour. See [96-case catalog](docs/b2c-test-cases/README.md). Run `node scripts/catalog-runner.js` for mapped API checks and explicit blocked/unautomated results. Top-up references and expiry are synthetic controls, not real payment or carrier integrations. The historical flight-only counts above describe the original baseline; see CI for current execution evidence.


### V3 extended synthetic API regression

The local API adds ticket issue/void and one alternate-date reissue with a 60-second quote, server-calculated fare difference and change fee; travel partial refund and reconciliation, unused eSIM cancellation, visa checklist amendment, and optional synthetic account sessions with ownership for authenticated travel orders. Guest orders and the original flight lab remain intentionally separate legacy demo flows. Voucher is a downloadable synthetic JSON record, not a real ticket or supplier document. History supports product/status filtering; demo password reset returns a local-only single-use token. All payment actions are simulated; no external calls. New tests are included in the native report. CI evidence is authoritative; no unexecuted cases are marked passed.


### Local persistence and performance evidence

Optional single-process travel persistence: `DEMO_DB_PATH=/tmp/qa-travel.sqlite npm start` (Node 22.13+). The SQLite snapshot includes travel orders, inventory, payment event IDs, refund ledger and synthetic account hashes. Sessions are intentionally invalidated on restart. The legacy flight sandbox remains in-memory. This is not a multi-instance production database design. A restart regression checks order, stock and webhook replay against SQLite. A 40-request local catalog smoke uses concurrency 5 and an illustrative p95 budget of 2 seconds; actual latency is logged, not claimed as a production SLA. Hotel/tour changes use simulated additional collection, and hotel cancellation has a fixed 10% demo fee. No external providers are contacted.


### Manual catalog execution and evidence

`node scripts/catalog-runner.js` executes the complete native API/domain suite once, joins exact test IDs (and a small explicit legacy mapping) to all 96 manual rows, and writes TAP, JSON and Markdown evidence. `PASS` is mapped assertion success, `PARTIAL_PASS` explicitly marks a scope gap, `UI_SEPARATE` points to browser artifacts, and `BLOCKED_FEATURE` / `NOT_AUTOMATED` are not passes. Browser catalog tests use the same manual IDs in Playwright JSON/JUnit reports. The original CSV remains a baseline requirements catalog; the generated report is the execution record. No 100% coverage or manual execution is claimed.


### V4 catalog completion and evidence

V4 adds synthetic alternate flight search, round-trip date validation, fare acceptance and flight ledger; room/meal filtering and promotions; deferred eSIM provisioning/retry, visa checklist revisions and withdrawal fee, signed tour operator cancellation, and signed gateway statement reconciliation. Advanced flows are primarily API-tested; the browser demo intentionally exposes a smaller selection of customer journeys. Import [OpenAPI JSON](docs/openapi.json) into Swagger Editor or Postman; no external service is required for the local API. CI now joins the 87 API-layer catalog rows and nine browser-layer rows using exact case IDs, same-run artifacts and all three browser results. The final `qa-catalog-unified` artifact contains the SHA, statuses, browser evidence and CI gates. The CSV remains the manual baseline; `Not Run` is not overwritten by automated execution. A passing catalog is not full end-to-end product coverage or production sign-off.
