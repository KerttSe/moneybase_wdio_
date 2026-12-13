import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// A US beneficiary (account number, not IBAN) with an address reaches Review Beneficiary; left with Back before the SMS code, nothing is saved.
describe('[TC5848] SWIFT beneficiary with address', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 800000))

  it('[TC5848] A US SWIFT beneficiary with an address reaches Review Beneficiary showing it', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const page = new AddBeneficiaryPage()
    await page.openAnotherPersonBeneficiaryIOS()
    await page.selectUnitedStatesUsdIOS()
    await page.fillUsdBeneficiaryDetailsIOS({ name: 'Automation', surname: 'Swift', account: '987654321', bic: 'CHASUS33', bankName: 'JPMorgan Chase' })
    await page.verifySwiftBeneficiaryAddressOnReviewIOS()
  })
})
