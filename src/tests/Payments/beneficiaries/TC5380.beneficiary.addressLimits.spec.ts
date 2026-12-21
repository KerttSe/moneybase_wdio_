import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// A US beneficiary (account number, not IBAN) reaches the address screen; the flow is left there, nothing is saved.
describe('[TC5380] Beneficiary address field limits', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5380] Address fields on the beneficiary address screen are limited in length', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const page = new AddBeneficiaryPage()
    const details = { name: 'Automation', surname: 'Address', account: '987654321', bic: 'CHASUS33', bankName: 'JPMorgan Chase' }
    if (browser.isAndroid) return page.verifyAddressFieldLimitsAndroid(details)
    await page.openAnotherPersonBeneficiaryIOS()
    await page.selectUnitedStatesUsdIOS()
    await page.fillUsdBeneficiaryDetailsIOS(details)
    await page.verifyAddressFieldLimitsIOS()
  })
})
