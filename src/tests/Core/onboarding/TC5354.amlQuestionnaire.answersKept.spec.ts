import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import OnboardingPage from '../../../pages/OnboardingPage'
import aml from '../../../pages/AmlQuestionnairePage'

// A new applicant on a generated number answers part of the AML questionnaire, closes the app mid-way and comes back.
// Nothing is submitted; Deposit Now is never reached.
describe('[TC5354] AML questionnaire answers after leaving mid-way', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  const step = stopAfterFailedStep()
  let pin = ''
  it('A new applicant reaches Home and opens the questionnaire from Details', step(async function () {
    if (!browser.isIOS) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    pin = context.pin
    await page.verifySmokeOnboardingMobile(context)
    await page.fillSmokeOnboardingPersonalDetails(context)
    await page.fillSmokeOnboardingAddress(context)
    await page.finishSmokeOnboarding(context)
    await aml.openFromHome()
  }))
  it('[TC5354] Answers given before closing the app are kept: it continues at the first unanswered question', step(async function () {
    await aml.verifyAnswersKeptAfterRelaunchIOS(pin)
  }))
})
