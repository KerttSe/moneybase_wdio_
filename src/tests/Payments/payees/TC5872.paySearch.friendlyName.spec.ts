import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import payeesSearchPage from '../../../pages/PayeesSearchPage'
import { AUTH } from '../../../data/credentials'

// Read-only. LAZ40012 fixture: the SEPA beneficiary listed as "test" has the full name "sepatest sepatest".
describe('[TC5872] Pay search — beneficiary friendly name', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5872] A beneficiary is listed under its friendly name', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await payeesSearchPage.verifyFriendlyNameInPayeeListIOS()
  })
})
