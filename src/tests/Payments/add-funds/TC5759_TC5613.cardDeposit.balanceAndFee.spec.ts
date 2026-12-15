import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'
import { AUTH } from '../../../data/credentials'

// Read-only: amounts are typed on Card Deposit; Continue is never tapped. TC5613 is Android only (iOS 2.26 has no fee
// information link, finding).
describe('[TC5759] [TC5613] Card Deposit — new balance and fee', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AddFundsPage()
  before(async function () {
    await loginPage.loginFlow(AUTH)
  })
  afterEach(async function () {
    if (browser.isAndroid) await page.leaveCardDepositToHomeAndroid().catch(() => {})
  })
  it('[TC5759] Typing an amount shows the new balance and the fee', async function () {
    await page.openFromHome()
    await page.goToTopUp()
    if (browser.isIOS) return page.verifyCardDepositBalanceAndFeeIOS()
    await page.verifyCardDepositBalanceAndFeeAndroid({ balanceAndFee: true, feeLink: false })
  })
  it('[TC5613] The fee information link shows the fee details', async function () {
    if (!browser.isAndroid) return this.skip()
    await page.openFromHome()
    await page.goToTopUp()
    await page.verifyCardDepositBalanceAndFeeAndroid({ balanceAndFee: false, feeLink: true })
  })
})
