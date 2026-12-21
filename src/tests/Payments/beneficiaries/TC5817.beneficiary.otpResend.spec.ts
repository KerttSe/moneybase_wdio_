import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'
import { AUTH } from '../../../data/credentials'

// Goes as far as the add-beneficiary SMS code screen and asks for a new code; no code is typed, nothing is saved.
describe('[TC5817] Add Beneficiary — resend SMS code', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5817] Resend asks for a new code on the add-beneficiary code screen', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const page = new AddBeneficiaryPage()
    if (browser.isIOS) await page.verifyBeneficiaryOtpResendIOS(beneficiaryValidationData())
    else await page.verifyBeneficiaryOtpResendAndroid(beneficiaryValidationData())
  })
})
