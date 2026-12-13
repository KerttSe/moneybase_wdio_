import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'
import { AUTH } from '../../../data/credentials'

// Read-only: opens Add Funds -> Card and leaves again; Continue is never tapped, nothing is paid or saved.
describe('[TC5790] Auto Top-Up from Card Deposit', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AddFundsPage()

  it('[TC5790] The Auto Top-Up button on Card Deposit opens Auto Top-Up', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await page.openFromHome()
    await page.goToTopUp()
    try {
      await page.verifyCardDepositOpensAutoTopUpIOS()
    } finally {
      await page.leaveCardDepositToHomeIOS().catch(() => {})
    }
  })
})
