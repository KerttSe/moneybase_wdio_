import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import OnboardingPage from '../../../pages/OnboardingPage'
import home from '../../../pages/HomeScreenPage'

// A new applicant on a generated number reaches Home without identity verification (Onfido is never automated), so the
// account is not approved and has not finished onboarding. Nothing is ordered and verification is never started.
describe('[TC5705] [TC5943] Unverified account — no IBAN, card order sends to onboarding', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  const step = stopAfterFailedStep()
  it('A new unverified account reaches Home', step(async function () {
    if (!browser.isIOS) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    await page.verifySmokeOnboardingMobile(context)
    await page.fillSmokeOnboardingPersonalDetails(context)
    await page.fillSmokeOnboardingAddress(context)
    await page.finishSmokeOnboarding(context)
  }))
  it('[TC5943] Creating a card sends the user to the onboarding action', step(async function () {
    await home.verifyCardOrderSendsToOnboardingIOS()
  }))
  // Last: before approval Details opens a full-screen "complete these quick questions" flow with no way back.
  it('[TC5705] Home shows no IBAN before approval', step(async function () {
    await home.verifyNoIbanBeforeApprovalIOS()
  }))
})
