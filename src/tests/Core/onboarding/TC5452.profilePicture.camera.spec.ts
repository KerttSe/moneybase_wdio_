import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import OnboardingPage from '../../../pages/OnboardingPage'
import picture from '../../../pages/ProfilePicturePage'

// On a new applicant made for this run, so no daily account's picture changes.
describe('[TC5452] Profile picture with the camera', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  const step = stopAfterFailedStep()
  let pin = ''

  it('A new applicant reaches Home and opens More', step(async function () {
    if (!browser.isIOS) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    pin = context.pin
    await page.verifySmokeOnboardingMobile(context)
    await page.fillSmokeOnboardingPersonalDetails(context)
    await page.fillSmokeOnboardingAddress(context)
    await page.finishSmokeOnboarding(context)
    await picture.open()
  }))

  it('[TC5452] The user changes the profile picture with the camera', step(async function () {
    await picture.verifyChangeIOS('TC5452', 'Camera', pin)
  }))
})
