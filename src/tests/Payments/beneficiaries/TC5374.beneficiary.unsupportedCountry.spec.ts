import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Country search only; nothing is selected or saved.
describe('[TC5374] Unsupported beneficiary country', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5374] The beneficiary country search does not offer unsupported countries', async function () {
    // Android 2.28 addBeneficiaryCountrySelection_* ids; iOS is not mapped yet.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await new AddBeneficiaryPage().verifyUnsupportedCountryNotOfferedAndroid()
  })
})
