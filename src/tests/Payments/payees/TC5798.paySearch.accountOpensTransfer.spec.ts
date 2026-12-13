import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import payeesSearchPage from '../../../pages/PayeesSearchPage'
import { AUTH } from '../../../data/credentials'

// Read-only: opens the transfer from a saved bank account in Pay search and closes it before any amount is entered.
describe('[TC5798] Pay search — bank account result', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5798] Selecting a bank account result opens a bank transfer', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await payeesSearchPage.verifyAccountResultOpensBankTransferIOS()
  })
})
