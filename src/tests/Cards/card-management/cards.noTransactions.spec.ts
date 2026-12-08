import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import HomeScreenPage from '../../../pages/HomeScreenPage'
import CardManagementPage from '../../../pages/CardManagementPage'
import { AUTH } from '../../../data/credentials'

// Read-only: opens the Cards tab only (ROG's virtual card ·· 8616 has no transactions). Never taps card actions.
describe('Lead [TC5926] Active card with no transactions', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it("[TC5926] An active card with no transactions shows 'No transactions yet'", async function () {
    // Android 2.28 does not list ROG's cards on staging (cards do not sync), so this runs on iOS.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await HomeScreenPage.ensureIndividualAccount()
    await CardManagementPage.verifyActiveCardWithoutTransactionsShowsEmptyState('8616')
  })
})
