import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

// A new applicant on a generated number; the network is reset afterwards.
describe('[TC5668] Onboarding offline', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  const page = new OnboardingPage()
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })
  it('[TC5668] Next on the names step offline shows the offline message, then continues online', async function () {
    if (!browser.isIOS) return this.skip()
    const context = await page.prepareSmokeOnboarding()
    await page.verifySmokeOnboardingMobile(context)
    await page.verifyNamesStepOfflineIOS(context)
  })
})
