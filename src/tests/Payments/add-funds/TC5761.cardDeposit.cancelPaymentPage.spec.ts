import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { LoginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'

// Card Deposit 11 -> Continue -> the Shift4 page is closed; "Pay Processing" is never tapped, nothing is charged.
describe('[TC5761] Cancelling the card payment page', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5761] Closing the card payment page returns to the app without a deposit', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await new LoginPage().loginFlow(AUTH)
    await new AddFundsPage().verifyCancelCardPaymentPageIOS()
  })
})
