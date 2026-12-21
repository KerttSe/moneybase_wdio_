import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// MUM40001 fixture: the saved US beneficiary "Swift Beneficiary" has account 123456789 at JPMorgan Chase (CHASUS33).
// Re-enters that account; the flow must refuse it. No SMS code is typed, so nothing is saved.
describe('[TC5813] Add Beneficiary — duplicate account number', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5813] An account number that is already saved is refused', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const details = {
      name: 'Automation', surname: 'Duplicate', account: process.env.DUP_US_ACCOUNT || '123456789',
      bic: 'CHASUS33', bankName: 'JPMorgan Chase Bank',
    }
    const page = new AddBeneficiaryPage()
    if (browser.isIOS) await page.verifyDuplicateAccountNumberRejectedIOS(details)
    else await page.verifyDuplicateAccountNumberRejectedAndroid(details)
  })
})
