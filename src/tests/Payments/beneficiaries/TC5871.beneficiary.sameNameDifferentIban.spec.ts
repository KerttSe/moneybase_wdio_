import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// LAZ40012 fixture: a saved SEPA beneficiary with full name "sepatest sepatest" (IBAN MT47…). A new beneficiary with the
// same name and another IBAN must not be refused: the flow reaches Review Beneficiary and stops before the SMS code.
describe('[TC5871] Add Beneficiary — same name, different IBAN', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5871] A beneficiary with the same name as a saved one but another IBAN is accepted', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().verifySepaCountriesReachReviewIOS([
      { country: 'Germany', iban: 'DE89370400440532013000', bic: 'COBADEFFXXX', name: 'sepatest', surname: 'sepatest' },
    ], 'TC5871')
  })
})
