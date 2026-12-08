import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: goes to the bank details screen and back; nothing is filled or submitted.
describe('Lead [TC5874] Back from beneficiary bank details', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()

  it('[TC5874] Back from bank details returns to country and currency with the choices kept', async function () {
    await loginPage.loginFlow(AUTH)
    await page.verifyBackFromDetailsKeepsCountryAndCurrency()
  })
})
