# Test accounts in use

Last update 2026-12-04. Supersedes the account lists in `account-spec-allocation-2026-11-06.md`.

Phones, OTP phones and passcodes live only in `.env` (local) and the CI repo secrets. This page names the profile codes and the variable prefixes, never the values.

Source of truth for regression ownership: `src/data/regressionAccounts.json`. Slot resolution: `src/data/credentials.ts`.

## Login pool (smoke + regression)

| Slot | Profile codes | Env prefix | Lane | Smoke specs | Regression specs | Notes |
|---|---|---|---|---|---:|---|
| primary (VEG) | Individual VEG40002-1, Joint VEG40003-1, Business DER00003 | `MB_*` | 1 | cardFreezeUnfreeze.joint, portfolio, autoTopUp, bankTransfer.sepa.individual | 37 | Joint card, business card admin, Auto Top-Up card 0015, SEPA/VoP, SWIFT wallet picker. Do not change its mobile number. |
| rog (ROG) | Individual ROG40015-1, Business XER00249 | `MB_ROG_*` | 1 | physicalcardcreation, homeScreen, launch | 16 | Never freeze/report/block the virtual card "Barrakka ·· 8616"; only the physical card from physicalcardcreation. |
| mum (MUM) | Individual MUM40001-1 (only Elite login), Business XER00247 | `MB_MUM_*` | 1 | bankTransfer.swift.individual, orders, fxExchange | 9 | SWIFT recipient "Swift Beneficiary". No CHF wallet, so FX-1.6/1.7 skip. |
| secondary (KER) | Individual KER40014-1, Business DON00003 | `MB_ALT_*` (fallback `AUTH_OTP_*`) | 2 | addfunds, addbeneficiary.individual, homeAccountSwitch, onboarding* | 14 | Same phone as businessHolder, so the lane spaces them apart. |
| laz (LAZ) | Individual LAZ40012-1, Business XER00249 | `MB_LAZ_*` | 2 | homeSearch, homeSearch.business, bankTransfer.p2p.individual | 13 | Recent payee "Sengali Manta"; support chat opens here (not on POP). |
| pop (POP) | Individual POP40015-1, Business XER00250 | `MB_POP_*` | 2 | cashFunds, priceAlerts, watchlist | 12 | priceAlerts deletes leftover BMW alerts before creating one (cap 25). |

\* `onboarding` sits in Lane 2's smoke list, but it registers a fresh applicant and uses no pool login.

Regression counts are from the working tree. Three of them include a spec that is not committed yet: primary includes `transactions.multiWordSearch`, laz includes `beneficiary.ownIban`, pop includes `autoTopUp.currencySearchByCode`. Without those, the counts are 36 / 12 / 11.

## Dedicated accounts (own credentials, no pool slot)

| Group | Account | Env prefix | Lane | Specs | Notes |
|---|---|---|---:|---:|---|
| businessHolder | Business SED00004 on KER's phone; card limits on ADV00003 | `BH_*`, `BC_ADMIN_SELF_ASSIGN_PHONE`, `BC_NO_RIGHTS_PHONE`, `CARD_LIMITS_ACCOUNT_CODE` | 2 | 12 | Shares KER's login, so it is never run alongside KER. No-rights role must be kept. `businessCard.reportSheet` is not run on iOS. |
| authSecurity | Security account | `AUTH_SECURITY_*` | 2 | 8 | incorrectOtp, incorrectPasscode, otpLockout and passcodeLockout run last and lock the account. None of these four runs on iOS. |
| personalDetails | Personal-details account | `PD_*` | 2 | 2 | Read-only checks; keep its details unchanged. |
| signedOut | None, plus `AUTH_RECOVERY_MB_PHONE` for recoveryQuestions | `AUTH_RECOVERY_*` | 2 | 4 | Recovery account must be separate from every other login. |
| onboarding | Fresh applicant, generated number | none | 1 | 13 | Onfido/KYC is never automated: the specs exit before documents/selfie. |

## Accounts given but not wired into specs yet

| Account | Profile code | Env prefix | Purpose |
|---|---|---|---|
| Starter tier | TIB40004 | `MB_TIB_*` | Price plan / tier cases |
| Select tier | GEL40007 | `MB_GEL_*` | Price plan / tier cases |
| Premier tier | INS40000 | `MB_INS_*` | Price plan / tier cases |
| Elite tier | COX40001 | `MB_COX_*` | Price plan / tier cases |
| KAT | KAT40008 | `MB_KAT_*` | Earlier proposal; not in the active pool |
| MAI | MAI40018 | `MB_MAI_*` | Earlier proposal; not in the active pool |

The tier accounts need slots in `credentials.ts` and the slot allow-list in `wdio.conf.ts` before any spec can use them.

## Account state on 2026-12-04 (staging)

| Account | Seen today |
|---|---|
| KER, ROG | OTP "Too many attempts" at login. |
| POP | "Something went wrong" after the passcode; "Device Security" screen (also seen on KER in the brief regression). |
| LAZ | Stuck once after the passcode; green afterwards (priceAlerts). |
| VEG | cardFreezeUnfreeze.joint failed with "Unfreeze action did not appear after freezing"; the joint physical card may still be frozen. |
| onboarding | After the final Continue the app went to "Welcome back" instead of "Verification is required". |

## Run rules

- One session per login at a time, across platforms and across local/CI.
- At least 7.5 minutes between two logins on the same account. No spec-file retries (a retry is an immediate second login).
- At most 2 BrowserStack sessions. Nothing runs locally while a colleague's `regression-*` build is running.
- The full regression (regressionLane1/2) runs only in CI, never locally.
- Account selection persists between logins: a spec that switches to Business must return to Individual, even on failure.
- Business checks use `AUTH.businessAccountCode`, never a hardcoded code.
