import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. ROG40015 fixture: card payments to "Google" (18 Feb), one of them still Pending.
const MERCHANT = process.env.TX_PENDING_MERCHANT || 'Google'

describe('[TC5786] [TC5935] Pending card transaction', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const tx = new TransactionsPage()

  it('[TC5786] [TC5935] A pending card payment shows Pending, the card and the merchant 30-day note', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await tx.verifyRecentActivityVisible()
    await tx.tapShowAll()
    await tx.verifyTransactionsScreen()
    await tx.verifyPendingCardTransactionIOS(MERCHANT)
  })
})
