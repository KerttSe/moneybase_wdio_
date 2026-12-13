# Changes to copy into the CI repository (2026-11-17)

The regression and smoke workflows that run with secrets live in a separate CI repository. The workflow files in this repository are a mirror, so the changes below reach real CI only after they are copied there.

## 1. New specs in the regression categories

Add each spec to the category list in that repository's `wdio-regression.yml`, after the spec shown.

| Spec | Category | Add after | Account group |
| --- | --- | --- | --- |
| `crypto.spec.ts` | `invest` | `watchlist.spec.ts` | primary |
| `moreMenu.spec.ts` | `onboarding_account` | `profile.logout.spec.ts` | primary |
| `personalDetails.nameValidation.spec.ts` | `onboarding_account` | `personalDetails.spec.ts` | primary |
| `homeSearch.scope.spec.ts` | `home_navigation` | `homeSearch.spec.ts` | primary |
| `home.recentActivityMenu.spec.ts` (iOS only) | `home_navigation` | `homeSearch.scope.spec.ts` | laz |
| `transactions.personalNote.spec.ts` | `payments` | `transactions.spec.ts` | primary |
| `businessCard.assigneeAddressRules.spec.ts` | `cards` | `assignBusinessCard.spec.ts` | primary |
| `physicalCard.orderFormRules.spec.ts` | `cards` | `physicalcardcreation.spec.ts` | rog |
| `payees.search.spec.ts` | `bank_transfers` | `beneficiary.ibanLength.spec.ts` | rog |
| `businessCard.reportSheet.spec.ts` | `cards` | `businessCard.terminate.spec.ts` | businessHolder |
| `businessCard.walletPickerSearch.spec.ts` | `cards` | `businessCard.reportSheet.spec.ts` | businessHolder |
| `moreMenu.businessRows.spec.ts` | `onboarding_account` | `moreMenu.spec.ts` | secondary |
| `moreMenu.jointHolders.spec.ts` | `onboarding_account` | `moreMenu.businessRows.spec.ts` | primary |
| `walletDetails.statementGenerate.spec.ts` | `bank_transfers` | `walletDetails.statementIndividual.spec.ts` | pop |
| `transactions.walletFilter.spec.ts` | `payments` | `transactions.personalNote.spec.ts` | primary |
| `beneficiary.deleteConfirmation.spec.ts` | `bank_transfers` | `payees.search.spec.ts` | mum |
| `autoTopUp.addNewCard.spec.ts` | `payments` | `autoTopUp.amountBelowRange.spec.ts` | pop |
| `autoTopUp.duplicateCurrency.spec.ts` | `payments` | `autoTopUp.amountBelowRange.spec.ts` | primary |
| `autoTopUp.currencySearch.spec.ts` (iOS only) | `payments` | `autoTopUp.duplicateCurrency.spec.ts` | pop |

The account group comes from `src/data/regressionAccounts.json`, which is part of the code checkout, so it needs no change in the CI repository if CI checks out this code.

Both `rog` specs also passed on the Samsung under ROG40015 on 2026-11-17.

`payees.search` step TC3292 taps a phone contact that is not on Moneybase. A BrowserStack device has no phone contacts, so expect that step to fail there; it is verified on the local Samsung.

BrowserStack iOS: the `iPhone 16` device pool now asks for an Apple ID password when the app launches; `iPhone 16 Pro` / iOS 18 works with the current upload (2.22.2). Set `BS_IOS_DEVICE=iPhone 16 Pro` for iOS jobs. The iOS upload is 2.22.2 and needs refreshing to 2.27.x.

## 2. Onboarded account pool cache

Copy the restore and save steps from `docs/ci/onboarded-pool-cache.md` around `Run tests` in every smoke job that runs `onboarding.spec.ts` and every regression job that runs the `authSecurity` group. No secret is needed.

## 3. Secrets

| Secret | Change |
| --- | --- |
| `AUTH_SECURITY_MB_PHONE`, `AUTH_SECURITY_MB_PIN`, `AUTH_SECURITY_OTP_PHONE` | Point to the CRO40021 security account. CI still logged in with the locked 99981234 on 2026-11-11. |
| `AUTH_RECOVERY_MB_PHONE` | Must be a separate registered Malta QA account with a security question; `authentication.recoveryQuestions` fails without it. |

## 4. Check after the next run

- The restore step logs `Cache restored from key` from the second run on.
- `authentication.incorrectPasscode` logs `[Pool] ... took onboarded account`, not a login with `AUTH_SECURITY`.

## 5. Allure report aligned with the lead's matrix (2026-12-04)

The combined Allure report counted every `it` block (324 in one run), while the lead's Test Automation Matrix counts 205 automated or partially automated cases. The `deploy-pages` job now publishes a matrix view instead.

- `scripts/allureMatrixReport.cjs` turns the run's `allure-results` into one Allure test per matrix row, using `src/data/leadMatrixMap.json`. A case's status is the worst status of the tests in the spec files the matrix names for it, on the platforms the row lists. A case with no test in the run is shown as skipped, so the total always equals the matrix's automated and partially automated rows (205 on 2026-12-04, 219 on 2026-12-07, 226 on 2026-12-08).
- Pages shows only the matrix view. The per-test report is not on Pages; it is uploaded as the `allure-report-technical` artifact.
- The Environment block of the matrix view shows `Matrix.Passed`, `Matrix.Failed`, `Matrix.NotRun` and `Run.Tests`.
- When the lead's workbook changes, regenerate the map: `python3 scripts/buildLeadMatrixMap.py "<workbook.xlsx>"` (last rebuilt 2026-12-13 evening: 355 cases).

To copy into the CI repository: the `deploy-pages` job in `wdio-regression.yml` (Checkout, Setup Node and the report steps), plus `scripts/allureMatrixReport.cjs` and `src/data/leadMatrixMap.json` if CI does not check out this repository.
