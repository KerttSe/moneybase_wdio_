import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Filters Transactions to the USD wallet and resets the filter to All Accounts at the end.
describe('[TC5735] Transactions wallet filter', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const step = stopAfterFailedStep()
  const page = new TransactionsPage()

  before(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('USD wallet filter lists only USD transactions; All Accounts on iOS, kept after reopening on Android [TC3327]', step(async function () {
    // iOS 2.26 resets the filter when Transactions is left, so iOS checks one wallet vs All Accounts (lead TC5735).
    if (browser.isIOS) await page.verifyWalletFilterAllOrSingleIOS()
    else await page.verifyWalletFilterPersistsAndroid()
  }))
})
