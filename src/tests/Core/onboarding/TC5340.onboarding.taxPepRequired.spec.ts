import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'

// A new onboarding number reaches "Last few personal details"; nothing beyond that step is completed by intent.
describe('[TC5340] Onboarding tax country and PEP are mandatory', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5340] Next needs the PEP answer and a tax country on Last few personal details', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    const page = new OnboardingPage()
    await page.prepareEmploymentValidation({
      addressLine1: '12 Republic Street', city: 'Valletta', postCode: 'VLT 1117', country: 'Malta',
    })
    await page.verifyTaxCountryAndPepRequiredIOS()
  })
})
