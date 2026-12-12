import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Country step only; nothing is saved.
describe('[TC5681] Beneficiary country list search and selection', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5681] Searching the country list narrows it and the tapped country becomes the selected country', async function () {
    // Android 2.28 addBeneficiaryCountrySelection_* ids; iOS is not mapped yet.
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) await new AddBeneficiaryPage().verifyCountrySearchAndSelectIOS()
    else await new AddBeneficiaryPage().verifyCountrySearchAndSelectAndroid()
  })
})
