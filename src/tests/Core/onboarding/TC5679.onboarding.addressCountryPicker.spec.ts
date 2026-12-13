import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'

// Onboarding address form only: the country is picked and changed back; nothing is submitted.
describe('[TC5679] Country picker in address forms', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5679] The address country picker searches, picks a country and can change it', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await new OnboardingPage().verifyAddressCountryPickerIOS()
  })
})
