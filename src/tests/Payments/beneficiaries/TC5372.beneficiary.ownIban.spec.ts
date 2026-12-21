import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'

describe('[TC5372] Own Moneybase IBAN as beneficiary', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()
  const data = beneficiaryValidationData()

  it('Rejects the account\'s own IBAN without reaching OTP', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const ownIban = browser.isIOS ? await home.readHeaderIbanIOS() : await home.readHeaderIbanAndroid()
    await page.openValidationBankDetails(data)
    if (browser.isIOS) await page.verifyOwnIbanRejectedIOS(ownIban)
    else await page.verifyOwnIbanRejectedAndroid(ownIban)
  })
})
