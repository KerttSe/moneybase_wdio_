import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'
import { AUTH } from '../../../data/credentials'

// One wrong SMS code on the add-beneficiary code screen (exactly one attempt), then Back; nothing is saved.
describe('[TC5816] Add Beneficiary — wrong SMS code', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5816] A wrong code is refused and the beneficiary is not saved', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const page = new AddBeneficiaryPage()
    if (browser.isIOS) await page.verifyBeneficiaryWrongOtpIOS(beneficiaryValidationData())
    else await page.verifyBeneficiaryWrongOtpAndroid(beneficiaryValidationData())
  })
})
