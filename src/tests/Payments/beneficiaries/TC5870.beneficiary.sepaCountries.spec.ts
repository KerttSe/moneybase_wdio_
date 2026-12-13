import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Published example IBANs (valid checksums) from three EEA countries. Each flow stops on Review Beneficiary, before the
// SMS code, so nothing is saved.
const SEPA_CASES = [
  { country: 'Germany', iban: 'DE89370400440532013000', bic: 'COBADEFFXXX' },
  { country: 'France', iban: 'FR1420041010050500013M02606', bic: 'PSSTFRPPPAR' },
  { country: 'Spain', iban: 'ES9121000418450200051332', bic: 'CAIXESBBXXX' },
]

describe('[TC5870] Add Beneficiary — SEPA countries', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))

  it('[TC5870] SEPA beneficiaries from different EEA countries reach Review Beneficiary', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().verifySepaCountriesReachReviewIOS(SEPA_CASES)
  })
})
