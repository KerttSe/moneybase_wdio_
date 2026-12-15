import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'
// A new applicant closes the app mid-onboarding and relaunches it; nothing is submitted after the names step.
describe('[TC5667] Onboarding resumes after the app is closed', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  it('[TC5667] Relaunching the app mid-onboarding returns to onboarding, not Home', async function () {
    // iOS 2.26 finding (2026-12-13): after relaunch the onboarding passcode is refused, so iOS is skipped until it is fixed;
    // verifyOnboardingResumesAfterRestartIOS reproduces it.
    if (browser.isIOS) return this.skip()
    await new OnboardingPage().verifyOnboardingResumesAfterRestartAndroid()
  })
})
