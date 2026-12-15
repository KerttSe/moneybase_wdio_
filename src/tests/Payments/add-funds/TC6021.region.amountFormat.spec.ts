import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'
import { AUTH } from '../../../data/credentials'

// wdio.conf starts this spec's BrowserStack session with a de_DE device region. Read-only: whole amounts are typed on
// Card Deposit; Continue is never tapped.
describe('[TC6021] Amounts with a German device region', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AddFundsPage()
  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
  })
  it('[TC6021] Amounts follow the region format and stay correct', async function () {
    await page.openFromHome()
    await page.goToTopUp()
    await page.verifyRegionAmountFormatIOS()
  })
})
