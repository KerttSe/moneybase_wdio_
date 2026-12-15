import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import OnboardingPage from '../../../pages/OnboardingPage'
import { authenticationPage } from '../../../pages/AuthenticationPage'

// Runs on a throwaway account made by onboarding on a generated number, so no shared login is put at risk. The reset
// code goes to that account's (generated) e-mail and is never entered: only a wrong code is typed.
describe('[TC5321] [TC5323] Forgot Passcode — reset code screen', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  const step = stopAfterFailedStep()
  it('A new account is created and the app is relaunched to the passcode screen', step(async function () {
    if (!browser.isIOS) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    await page.verifySmokeOnboardingMobile(context)
    await page.fillSmokeOnboardingPersonalDetails(context)
    await page.fillSmokeOnboardingAddress(context)
    await page.finishSmokeOnboarding(context)
    const bundleId = 'com.moneybase.quality'
    await browser.execute('mobile: terminateApp', { bundleId }).catch(() => {})
    await browser.execute('mobile: activateApp', { bundleId })
    await authenticationPage.openForgotPasscodeCodeScreenIOS()
  }))
  it('[TC5323] Resend is offered only after the countdown', step(async function () {
    await authenticationPage.verifyForgotResendAfterCooldownIOS()
  }))
  it('[TC5321] A wrong reset code shows an error and can be entered again', step(async function () {
    await authenticationPage.verifyForgotWrongCodeAllowsRetryIOS()
  }))
})
