import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import FXExchangePage from '../../../pages/FXExchangePage'
import { AUTH } from '../../../data/credentials'

// wdio.conf starts this spec's BrowserStack session with a de_DE device region (comma decimal). Read-only: amounts are
// typed on FX Exchange; Exchange is never tapped.
describe('[TC6022] Amount entry with a comma-decimal region', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))
  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
  })
  it('[TC6022] "10,50" typed with a comma-decimal region is taken as 10.50', async function () {
    await new FXExchangePage().verifyCommaDecimalAmountIOS()
  })
})
