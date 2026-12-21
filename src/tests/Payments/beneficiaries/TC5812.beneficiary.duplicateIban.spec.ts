import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import payees from '../../../pages/PayeesSearchPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'

// Reads the IBAN of a beneficiary the account already has (Pay search, Accounts) and enters it on a new Malta
// beneficiary. Stops at the refusal; nothing is confirmed and no OTP is requested.
describe('[TC5812] Duplicate beneficiary IBAN', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()
  const data = beneficiaryValidationData()

  it('[TC5812] An IBAN that is already a saved beneficiary is rejected', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const saved = browser.isIOS ? await payees.firstBeneficiaryIbanIOS('MT') : await payees.firstBeneficiaryIbanAndroid('MT')
    await page.openValidationBankDetails(data)
    if (browser.isIOS) await page.verifyDuplicateIbanRejectedIOS(saved)
    else await page.verifyDuplicateIbanRejectedAndroid(saved)
  })
})
