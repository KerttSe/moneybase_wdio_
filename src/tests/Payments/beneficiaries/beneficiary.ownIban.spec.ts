import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'

describe('Lead [TC5372] Own Moneybase IBAN as beneficiary', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()
  const data = beneficiaryValidationData()

  it('Rejects the account\'s own IBAN without reaching OTP', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const ownIban = await home.readHeaderIbanAndroid()
    await page.openValidationBankDetails(data)
    await page.verifyOwnIbanRejectedAndroid(ownIban)
  })
})
