# Regression Matrix Coverage

For the full worksheet-to-code audit, use
[Regression Coverage Audit](regression-coverage-audit-2026-11-04.md).
The table below records the expansion, not all matching assertions in the repo.

Source: `regression_automation_matrix_detailed_full.xlsx`, sheet
`Detailed Regression Matrix`, 519 source test cases. Updated 2026-11-04.

The initial expansion tracked 19 new specs and 41 named checks across 26 source IDs.
This is source-code coverage, not 26 passing device tests and not completion of
all 519 cases. Repeated checkpoints for one source ID count as one matrix case.

## Lead Test Automation Matrix (2026-12-13)

The lead's workbook (`Test Automation Matrix - filled 2026-12-13 evening.xlsx`, 802 cases) is now the reference;
`src/data/leadMatrixMap.json` is rebuilt from it with `python3 scripts/buildLeadMatrixMap.py "<workbook.xlsx>"`
(the script now also reads spec names that contain `+`, such as `TC5309_TC5310_+7.onboarding.spec.ts`).

**355 of 802 cases covered** (256 automated, 99 partially automated), up from 308 on 2026-12-12; 343 of the 527
automatable rows (the workbook's "Automatable today": 802 minus 93 "No" and 182 "Not now"). By platform:
227 on iOS and Android, 67 Android only, 61 iOS only (288 on iOS, 294 on Android). The 30 rows that had no platform set were filled from the run logs; iOS was added only where an iOS log of the same spec has green steps.

New on 2026-12-13, all on iOS 2.26 (BrowserStack iPhone 16), each green before it was committed:
- 47 new cases: TC5324\*, TC5330\*, TC5340\*, TC5380, TC5446, TC5448\*, TC5654, TC5679, TC5683, TC5687, TC5714, TC5716\*,
  TC5725, TC5731, TC5740\*, TC5741\*, TC5742, TC5760, TC5761, TC5786, TC5789, TC5790, TC5798, TC5812, TC5813, TC5816, TC5817,
  TC5822, TC5845\*, TC5848\*, TC5854\*, TC5856\*, TC5858, TC5861\*, TC5870\*, TC5871\*, TC5872, TC5873\*, TC5875\*, TC5904,
  TC5935, TC5966, TC5971, TC5972, TC6015, TC6016, TC6071
  (\* partially automated: the flow stops before the SMS code or Review is not paid, a fixture is missing, or only
  part of the case is checked).
- 5 Android cases now also pass on iOS: TC5369, TC5420, TC5630, TC5852, TC5890.

iOS findings recorded in the workbook (Notes and the Work Queue comment) instead of a spec: no way back from the SMS
code screen (TC5638), Rename Card opens nothing (TC5912–TC5914), Club benefits do not expand (TC5962), the beneficiary
currency follows the country so an unsupported or non-SEPA EUR pairing cannot be entered (TC5809, TC5375), no Add
account in Wallet Manager (TC5364), no Help on the main tabs (TC5478), no statistics button on Transactions (TC5737),
Auto Top-Up has 3 currencies and no search (TC5680) and with no rules opens the new-rule form instead of a list
(TC5788), Card Deposit shows no fee or new balance (TC5759), the SEPA amount is kept when Pay from changes (TC5846),
no mobile location toggle in Card Security (TC5413), no edit action on payee details (TC5832), no error text after a
wrong passcode on Change Mobile (TC5335), a picked GIF does not show on a P2P payment (TC5386, unconfirmed), and the
business virtual card cannot be created on iOS (TC5971). Fixtures or data missing for TC5821 (a known Moneybase IBAN
and holder name), TC5861 (money in a non-EUR wallet of the login that has a P2P payee), TC5820 (a name-check pair that
gives Close Match; staging answers "Verification is Unavailable") and TC5667 (the iOS onboarding passcode does not
match the helper's PIN after a relaunch).

## iOS BrowserStack Verification (2026-11-27)

New iOS build (BrowserStack iPhone 16, iOS 18; `bs://2441ccb7…`, then today's `bs://39c7cf07…`):
**70 regression specs passed with real steps** (a spec that only skips on iOS is not counted), plus 6 smoke and
authentication specs that most likely pass but have no step log yet. Against the 215 cases that are UI asserted on
Android, **100 are covered on iOS by a passing spec** (13 more by the not-yet-logged specs).

Known iOS blockers that stop further greens (app or data, not test code):
- The app crashes about a second after the system "Enter Password for “moneybase stg”" alert closes, in roughly half
  of the sessions; affected specs need a new session.
- No inline IBAN error texts (length, checksum, country); Help removed from the Cards screen; Manage Cards has a
  filter button instead of the Active tab; staging orders return "Something went wrong".
- The Personal Details account (TEC40001) has an incomplete profile with no name, email or address fields;
  no recovery phone (`AUTH_RECOVERY_MB_PHONE`); no second business wallet for relink; the card PIN OTP is rejected.
- The account picker shows no search with the sub-accounts our test logins have (iOS design).

## BrowserStack Verification (2026-11-12)

Android BrowserStack runs since 2026-11-09 (Pixel 9, Android 15, app 2.27.0): **102 of 112 specs passed at least once**, 10 have not yet. 19 specs also passed on iOS BrowserStack in the same window. Per-spec detail is on the `Spec Status 2026-11-12` sheet of `regression_automation_matrix_detailed_full_2026-11-12.xlsx`.

Matrix effect: UI asserted 155, partial 5, awaiting BrowserStack 8, reuse only 30, unmapped 321.

| Spec not yet green on Android | Blocker |
| --- | --- |
| `authentication.changePasscodeCancel.spec.ts` | CI secret AUTH_SECURITY_* still points to the old locked account. "Change passcode" match fixed in ea48fa6b, not yet verified. |
| `authentication.incorrectPasscode.spec.ts` | CI secret AUTH_SECURITY_* still points to the old locked account. Attempts-message wait fixed in ea48fa6b, not yet verified. |
| `authentication.passcodeLockout.spec.ts` | CI secret AUTH_SECURITY_* still points to the old locked account; not yet run on CRO40021. |
| `authentication.recoveryQuestions.spec.ts` | AUTH_RECOVERY_MB_PHONE is not set in CI (and not in local .env). |
| `businessWallet.cancelCreation.spec.ts` | BH_MB_PHONE missing in CI; fallback to AUTH_OTP_* fixed in 01e9acba, not yet verified. |
| `cardManagement.pinTimeout.spec.ts` | Now picks any card that can show its PIN (4e505929, ROG account); blocked by staging login, not yet verified. |
| `cardManagement.viewPin.spec.ts` | Now picks any card that can show its PIN (4e505929, ROG account); blocked by staging login, not yet verified. |
| `onboarding.otpRetry.spec.ts` | Backend locks the OTP field after repeated wrong codes; inline-error lookup fixed, still red. |
| `orders.regression.spec.ts` | Skipped on Android as a known issue (Market/Limit order types missing), d7d547e6. |
| `physicalcardcreation.spec.ts` | BrowserStack Device Security / card OTP "Too many attempts"; expected to pass on a real device. |

`onboarding.passcodePolicy.spec.ts` was merged into `onboarding.spec.ts` step OB-1.1a; `authentication.changePasscode.spec.ts` was removed in 52cb1494.

## Implemented Checks

### Additions 2026-11-27

- TC3083: `home.tabStateAfterBackground.spec.ts` checks that Cards stays selected with visible Cards content after three seconds in the background on iOS. Device verification pending.
- TC2932: the existing `walletDetails.statementGenerate.spec.ts` now also runs on iOS and requires an explicit statement/report-sent success confirmation. Device verification pending for this branch.
- TC3350: the existing `autoTopUp.addNewCard.spec.ts` now also runs on iOS and checks the first-deposit explanation, 30-day restriction, Make Deposit action and dismissal without a deposit. Device verification pending for this branch.
- TC2944: the existing `accountPicker.search.spec.ts` also checks case-insensitive holder-name search on iOS, using the displayed names and identity IDs from the current account picker. Device verification pending for this assertion.

| Source TC | Matrix ID | Row | Spec | Platforms | Assertion / Limit |
| --- | --- | ---: | --- | --- | --- |
| TC3163 | AUTH-033 | 34 | `authentication.phoneValidation.spec.ts` | Android, iOS | Valid configured number enables Continue. |
| TC3164 | AUTH-034 | 35 | `authentication.phoneValidation.spec.ts` | Android, iOS | Too-short number disables Continue. Partial: shake animation and alphabetic input are not asserted. |
| TC3175 | AUTH-045 | 46 | `authentication.phoneValidation.spec.ts` | Android, iOS | Registered number opens the login-specific root and keypad, not a generic registration keypad. |
| TC3299 | PAY-028 | 167 | `addfunds.validation.spec.ts` | Android, iOS | 9.99 disables Continue and shows the formatted 10.00 minimum. No payment is submitted. |
| TC3342 | PAY-071 | 210 | `autoTopUp.validation.spec.ts` | Android, iOS | Save is disabled with incomplete fields and enabled with a valid card/currency/threshold/amount. Save is never pressed. |
| TC3355 | PAY-084 | 223 | `salary.partialValidation.spec.ts` | iOS | Full enables Next; empty/zero Partial disables it; positive Partial enables it and opens instructions. |
| TC2847 | LAUNCH-003 | 479 | `lifecycle.regression.spec.ts` | iOS | Cold launch with a stored number presents the passcode login gate. |
| TC2848 | LAUNCH-004 | 480 | `lifecycle.regression.spec.ts` | iOS | Authenticated app is terminated and relaunched; login is required again. |
| TC2849 | LAUNCH-005 | 481 | `lifecycle.regression.spec.ts` | iOS | Three-second background resumes Home without the passcode gate. |
| TC2850 | LAUNCH-006 | 482 | `lifecycle.regression.spec.ts` | iOS | Twenty-one-second background presents the login gate. |
| TC2855 | LAUNCH-011 | 487 | `lifecycle.regression.spec.ts` | iOS | Same cold-launch check covers observable login gating. Partial: internal suspension-expiry storage is not inspected. |
| TC3374 | CARD-020 | 488 | `businessCard.adminSelfAssign.spec.ts` | Android, iOS | Exact restriction copy is present and the assignee picker never opens. |
| TC3304 | PAY-033 | 172 | `beneficiary.nameValidation.spec.ts` | Android, iOS | Short, numeric and emoji first/surnames are rejected; apostrophes/hyphens are accepted. A clean valid form is required before each negative case. |
| TC3305 | PAY-034 | 173 | `beneficiary.ibanLength.spec.ts` | Android, iOS | Malta: reject 30 characters with a length error and accept a valid 31-character IBAN. UK length is not exercised. |
| TC3306 | PAY-035 | 174 | `beneficiary.ibanChecksum.spec.ts` | Android, iOS | One changed digit breaks the checksum without changing the 31-character length; a validity error is required, excluding length/country errors. |
| TC3307 | PAY-036 | 175 | `beneficiary.ibanCountry.spec.ts` | Android, iOS | A checksum-valid German IBAN must produce a country mismatch for a Malta beneficiary, not merely a length error. |
| TC3343 | PAY-072 | 211 | `autoTopUp.editUnchanged.spec.ts` | Android, iOS | Open the specified/first active rule, or create a temporary rule if none is present. Visible Delete and selected values establish edit mode before asserting disabled Save. Cleanup deletes only a rule created by this spec. |
| TC3344 | PAY-073 | 212 | `autoTopUp.currencyReset.spec.ts` | Android, iOS | Both selections must be observable before currency change, then both cleared and Save disabled. Missing selected-state accessibility is a failed precondition, not a pass. |
| TC3347 | PAY-076 | 215 | `autoTopUp.amountAboveRange.spec.ts` | Android, iOS | Partial: maximum accepted, maximum + 1 blocks Done, correction enables it. Red styling, shake and haptics are not asserted. |
| TC3348 | PAY-077 | 216 | `autoTopUp.amountBelowRange.spec.ts` | Android, iOS | Partial: minimum accepted, minimum - 1 blocks Done, correction enables it. Absence of red styling/shake/haptics is not asserted. |
| TC3085 | KYC-002 | 59 | `onboarding.invalidNames.spec.ts` | Android, iOS | Partial: digits/symbols cannot advance; disabled Next or an on-submit error is required. Both field-error states and absence of API calls are not independently inspected. |
| TC3086 | KYC-003 | 60 | `onboarding.shortName.spec.ts` | Android, iOS | Partial: a two-character first name cannot advance, valid correction recovers. Minimum-length error styling/API-call suppression are not inspected. |
| TC3088 | KYC-005 | 62 | `onboarding.addressOptional.spec.ts` | Android, iOS | Submitting the required address with Line 2 untouched advances to Employment, or Email if Employment came first. Does not inspect the request or loader. |
| TC3089 | KYC-006 | 63 | `onboarding.addressRequired.spec.ts` | Android, iOS | Partial: blank text fields block Next or show a new required-field error; a corrected address advances. Country is left untouched; per-field errors and API suppression are not independently asserted. Device run pending. |
| TC3092 | KYC-009 | 66 | `onboarding.emailTerms.spec.ts` | Android, iOS | With a valid email, Continue goes disabled, enabled, then disabled as consent is checked and unchecked. Continue is never pressed; API suppression is not independently inspected. |
| TC3096 | KYC-013 | 70 | `onboarding.employmentFields.spec.ts` | Android, iOS | Partial: Student and Unemployed hide both fields; Employed restores them. Hidden fields' validation is not inspected and Employment is not submitted in this spec. |

Empty login-form and zero top-up guards are additional checks, not extra matrix
IDs. In particular, the login-form check does not cover AUTH-036 / TC3166:
that case specifically requires the change-mobile-number screen.

## Preconditions And Execution

- Phone-entry tests use the selected lane's already registered account. They
  do not enter a PIN or request an OTP. The account's country must be configured.
- Auto Top-Up requires the lane's active saved card and a currency available
  for a new rule. A fixture with an existing EUR rule may prevent selecting EUR;
  that is a data prerequisite, not a reason to ignore the failed assertion.
- Top-up minimum is 10.00 in the matrix's fixture. Update both expected data and
  assertions deliberately if the configured product minimum changes.
- Partial salary requires an existing EUR wallet. Android implementation is
  absent, so the suite explicitly skips Android rather than calling no-op
  page methods and reporting a pass.
- Lifecycle expectations come from iOS AppDelegate/AppCoordinator contracts.
  Android is explicitly skipped until its lifecycle behaviour is established.
- Lifecycle setup authenticates before each independent scenario. Observation
  after a cold launch does not call login preparation or enter credentials.
- Beneficiary fixtures use the existing IBAN validation helper: a valid Malta
  IBAN, its one-character-short variant, a same-length checksum-invalid variant
  and a known checksum-valid German example. Successful details are not submitted.
  Negative submission can trigger validation but never confirms review or OTP.
- Auto Top-Up overrides are optional: `AUTO_TOP_UP_EDIT_RULE_A11Y` selects a
  particular existing rule; otherwise setup reuses an active rule or creates a
  temporary one and cleanup deletes only its own rule. Currency reset selects a
  visible USD/GBP/CHF option unless `AUTO_TOP_UP_TEST_SECOND_CURRENCY` is set.
  EUR add-amount defaults are 10–2500, read from the Android QA amount sheet on
  2026-11-02; these defaults are independent of the Done-button assertions.
  Set `AUTO_TOP_UP_TEST_MIN_AMOUNT` and `AUTO_TOP_UP_TEST_MAX_AMOUNT` together to
  override them. Invalid/partial overrides fail with `CONFIGURATION_ERROR`.
  Boundary arithmetic remains exact in cents, but these device cases use a
  whole-unit step: Android transformed a requested `0.01` into `1` in inspection.
  Integer values omit trailing decimal zeros on input and are read back before
  assertions. The same expected range still requires device verification on iOS.
- KYC name tests verify a new generated test mobile number through the existing
  onboarding setup and stop on Personal Details. This creates partial test
  registrations, requires a working OTP fixture, and does not complete KYC or
  save an incomplete account as the shared onboarded-account fixture. Generated
  numbers exclude configured primary, secondary, security and business accounts.
  These cases do not cover KYC-011, which uses a different confirmation controller.
- The KYC form specs use the same generated-phone onboarding setup. They
  may save earlier applicant steps on QA but never complete registration, enter
  external identity verification, or overwrite the shared onboarded-account
  fixture. They need a working OTP setup for new QA numbers, not an existing
  primary or secondary login. TC3088, TC3092 and TC3096 passed on Android; iOS
  and the new TC3089 device run are pending.

The existing seven workflow categories include every spec exactly once per
platform. New specs keep explicit primary/secondary lanes; no existing lane is
reassigned. Previously omitted legacy entries are now included in the local
split suites as well. Opt-in cases keep their runtime gates: listing a spec
in a category does not mean its cases executed or passed.

## Verification Status

BrowserStack Android on 2026-11-04:

- [Initial KYC forms run](https://automation.browserstack.com/builds/gdn7ud0sjud5jsh5uouw12abkubocfmfkjhsuva8): TC3088 and TC3096 passed. TC3092 reached Email but failed because the tagged Compose Continue control has no nested `android.widget.Button`; its `enabled` state is on the tagged view itself.
- [TC3092 targeted rerun](https://automation.browserstack.com/builds/wgitcdkwswzoxrenkbxrzscxw1ekhdkis028i7i2): passed after checking Continue directly. The button went disabled, enabled, then disabled as consent changed. The test did not submit email.
- The three executed KYC specs each have one passing Android execution. TC3089,
  iOS and repeatability runs are pending.

Local readiness fixes on 2026-11-02:

- The full unit/import/configuration suite passes 124/124 checks. Missing
  reporter mocks were repaired; the Home search selector is now scoped to Home
  instead of matching the More search field as well.
- TypeScript compilation and `git diff --check` pass.
- One Android BrowserStack inspection reached the Auto Top-Up amount sheet and
  captured its EUR 10–2500 range. That inspection failed its decimal readback
  precondition (`0.01` appeared as `1`), prompting the whole-unit input fix.
- This inspection is not a passing regression run. The revised Auto Top-Up
  scenarios and their iOS behaviour still require focused device verification.

Local verification on 2026-10-16:

- 85 targeted unit/import/configuration checks passed, including loading all
  62 specs on both Android and iOS without device commands.
- `npx tsc --noEmit` and `git diff --check` passed.
- The complete unit suite passed 107 of 116 checks. Its nine pre-existing
  harness failures remain: eight missing Allure dependency mocks in
  `sequentialSmoke.test.cjs`, and one iOS predicate incorrectly evaluated as
  XPath by `smoke72.test.cjs`. This is not a fully green unit-suite result.

Import checks, unit tests, category-selection tests and TypeScript compilation
run locally without device commands. Only the device results noted above have
been confirmed here. Existing workbook statuses have not been changed.

Remaining matrix work includes the change-mobile-number screens, additional KYC
validation and external verification, crypto trading/search/watchlists, profile/settings,
support, wallets/statements and injected API/offline failures. No generic page
navigation or shared login is treated as full coverage of those source cases.
