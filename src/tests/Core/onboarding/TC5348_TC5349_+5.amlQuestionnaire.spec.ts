import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import OnboardingPage from '../../../pages/OnboardingPage'
import aml from '../../../pages/AmlQuestionnairePage'

// A new applicant on a generated number (no identity verification) answers the AML questionnaire end to end; Deposit
// Now is never tapped, so no money moves.
describe('[TC5669] [TC5348] [TC5349] [TC5350] [TC5351] [TC5352] [TC5353] AML questionnaire', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  const step = stopAfterFailedStep()
  it('A new applicant reaches Home and opens the questionnaire from Details', step(async function () {
    if (!browser.isIOS) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    await page.verifySmokeOnboardingMobile(context)
    await page.fillSmokeOnboardingPersonalDetails(context)
    await page.fillSmokeOnboardingAddress(context)
    await page.finishSmokeOnboarding(context)
    await aml.openFromHome()
  }))
  it('[TC5348] The welcome screen explains the questions and Continue starts them', step(async function () {
    await aml.verifyWelcomeAndStart()
  }))
  it('[TC5349] Main purpose takes several answers', step(async function () {
    await aml.verifyMainPurposeMultiSelect()
  }))
  it('[TC5350] Net annual income takes one answer', step(async function () {
    await aml.verifyIncomeSingleChoice()
  }))
  it('[TC5351] Expected deposit needs both the yearly total and the frequency', step(async function () {
    await aml.verifyExpectedDepositBothRequired()
  }))
  it('[TC5352] Source of wealth lists its options', step(async function () {
    await aml.verifySourceOfWealth()
  }))
  it('[TC5353] [TC5669] The questionnaire ends on Deposit Now', step(async function () {
    await aml.verifyEndsOnDepositNow()
  }))
})
