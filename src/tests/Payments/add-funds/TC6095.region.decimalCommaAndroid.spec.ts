import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'
import { AUTH } from '../../../data/credentials'

// wdio.conf starts this spec's BrowserStack session with a de_DE device region. Read-only: whole amounts are typed on
// Card Deposit; Continue is never tapped.
describe('[TC6095] Amounts with a decimal-comma device region (Android)', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AddFundsPage()
  before(async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
  })
  it('[TC6095] Amounts stay correct with a German (decimal-comma) region', async function () {
    await page.openFromHome()
    await page.goToTopUp()
    await page.verifyDecimalCommaRegionAmountsAndroid()
  })
})
