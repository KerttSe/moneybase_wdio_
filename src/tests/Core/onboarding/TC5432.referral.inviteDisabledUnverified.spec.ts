import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import OnboardingPage from '../../../pages/OnboardingPage'
import more from '../../../pages/MoreMenuPage'

// A new applicant on a generated number finishes onboarding up to Home without identity verification (Onfido is never
// automated), so the account has no advocate code. Partly covers TC5432: on iOS 2.26 such a user has no More entry, so
// Invite a friend cannot be reached at all; if More opens, Invite friends must be disabled. Nothing is shared.
describe('[TC5432] Refer a Friend — no inviting without an advocate code', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  const step = stopAfterFailedStep()
  it('A new unverified account reaches Home', step(async function () {
    if (!(browser.isIOS || browser.isAndroid)) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    await page.verifySmokeOnboardingMobile(context)
    await page.fillSmokeOnboardingPersonalDetails(context)
    await page.fillSmokeOnboardingAddress(context)
    await page.finishSmokeOnboarding(context)
  }))
  it('[TC5432] The unverified account cannot invite friends (no More entry, or Invite friends disabled)', step(async function () {
    const how = await more.verifyInviteFriendsDisabledWithoutCode()
    console.log(`[TC5432] result: ${how}`)
  }))
})
