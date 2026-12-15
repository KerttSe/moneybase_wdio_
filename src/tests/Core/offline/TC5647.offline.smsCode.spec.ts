import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

// A new applicant on a generated number; the network is reset afterwards.
describe('[TC5647] Onboarding offline', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })
  it('[TC5647] A code typed on the SMS code screen offline shows the offline message and the screen stays', async function () {
    if (!browser.isIOS) return this.skip()
    await page.verifyApplicantSmsCodeOfflineIOS()
  })
})
