import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'
import { AUTH } from '../../../data/credentials'

// Read-only: opens Add Funds -> Card and leaves again; Continue is never tapped, nothing is paid or saved.
describe('[TC5790] Auto Top-Up from Card Deposit', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AddFundsPage()

  it('[TC5790] The Auto Top-Up button on Card Deposit opens Auto Top-Up', async function () {
    await loginPage.loginFlow(AUTH)
    await page.openFromHome()
    await page.goToTopUp()
    try {
      if (browser.isIOS) await page.verifyCardDepositOpensAutoTopUpIOS()
      else await page.verifyCardDepositOpensAutoTopUpAndroid()
    } finally {
      if (browser.isIOS) await page.leaveCardDepositToHomeIOS().catch(() => {})
      else await page.leaveCardDepositToHomeAndroid().catch(() => {})
    }
  })
})
