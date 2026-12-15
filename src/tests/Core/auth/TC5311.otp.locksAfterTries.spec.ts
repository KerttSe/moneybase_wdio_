import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'

// Signed out, a generated (throwaway) Maltese number: wrong SMS codes are typed on its code screen until the tries run
// out. No real account is touched.
describe('[TC5311] SMS code entry locks after the tries run out', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))
  it('[TC5311] Wrong codes lock the code entry', async function () {
    if (!browser.isIOS) return this.skip()
    await new OnboardingPage().verifyApplicantOtpLocksAfterTriesIOS()
  })
})
