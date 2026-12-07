import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: stops on the address screen, nothing is submitted.
describe('Lead [TC5811] Non-IBAN country beneficiary fields', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const page = new AddBeneficiaryPage()

  const details = {
    name: 'Automation',
    surname: 'NonIban',
    account: process.env.US_ACCOUNT_NUMBER_EXAMPLE || '123456789',
    bic: process.env.US_BIC_EXAMPLE || 'BOFAUS3NXXX',
    bankName: 'Bank of America',
  }

  before(async function () {
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) {
      await page.openAnotherPersonBeneficiaryIOS()
      await page.selectUnitedStatesUsdIOS()
    }
  })

  it('[TC5811] US beneficiary asks for an account number and needs BIC/SWIFT and Bank Name', async function () {
    if (browser.isIOS) await page.verifyNonIbanCountryFieldsIOS(details)
    else await page.verifyNonIbanCountryFieldsAndroid(details)
  })
})
