import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: searches the country picker; nothing is selected or submitted.
describe('Lead [TC5808] Beneficiary country picker search', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()

  it('[TC5808] Country picker search lists the matching countries only', async function () {
    await loginPage.loginFlow(AUTH)
    await page.verifyBeneficiaryCountryPickerSearch()
  })
})
