import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'

// Form only: no OTP is reached and nothing is saved.
describe('[TC5377] IBAN and BIC from different countries', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5377] A Malta IBAN with a German BIC is not accepted', async function () {
    // Android 2.28 and iOS 2.26.
    const page = new AddBeneficiaryPage()
    await loginPage.loginFlow(AUTH)
    await page.openValidationBankDetails(beneficiaryValidationData())
    if (browser.isIOS) await page.verifyIbanBicCountryMismatchRejectedIOS()
    else await page.verifyIbanBicCountryMismatchRejectedAndroid()
  })
})
