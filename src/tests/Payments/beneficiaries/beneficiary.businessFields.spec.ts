import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: opens the business beneficiary details and checks its fields; nothing is typed or submitted.
describe('Lead [TC5806] Business beneficiary uses company fields', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()

  before(async function () {
    await loginPage.loginFlow(AUTH)
  })

  it('[TC5806] "A Business" asks for a Company Name with IBAN and BIC, not a first and last name', async function () {
    if (browser.isIOS) await page.verifyBusinessBeneficiaryFieldsIOS()
    else await page.verifyBusinessBeneficiaryFieldsAndroid()
  })
})
