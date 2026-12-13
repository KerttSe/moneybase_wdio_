import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Published example IBAN (Commerzbank); the flow stops on Review Beneficiary and is left with Back, nothing is saved.
const BUSINESS = { company: 'Automation Biz Ltd', country: 'Germany', iban: 'DE89370400440532013000', bic: 'COBADEFFXXX' }

describe('[TC5873] Business beneficiary company name', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5873] A business beneficiary is named by its company on Review Beneficiary', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().verifyBusinessBeneficiaryCompanyNameIOS(BUSINESS)
  })
})
