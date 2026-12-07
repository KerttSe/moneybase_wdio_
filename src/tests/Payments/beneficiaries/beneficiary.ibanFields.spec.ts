import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'
import { beneficiaryValidationData } from '../../../data/beneficiaryValidation'

// One matrix case per validation spec (tests/unit guard). Form only: stops on Review Beneficiary, before OTP.
describe('Lead [TC5810] IBAN country beneficiary fields', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))
  const page = new AddBeneficiaryPage()
  const data = beneficiaryValidationData()

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await page.openValidationBankDetails(data)
  })

  it('[TC5810] Malta beneficiary asks for an IBAN and moves on with BIC and Bank Name left empty', async function () {
    await page.verifyIbanCountryOptionalFields()
  })
})
