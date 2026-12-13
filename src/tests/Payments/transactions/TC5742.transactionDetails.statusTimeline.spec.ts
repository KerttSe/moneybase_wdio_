import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. MUM40001 fixture: the outgoing SWIFT transfer "To Swift Beneficiary" (10 Dec) with three status steps.
const TIMELINE_TX = process.env.TX_TIMELINE_TITLE || 'To Swift Beneficiary'

describe('[TC5742] Transaction Details — payment status timeline', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))
  const tx = new TransactionsPage()

  it('[TC5742] A multi-step transfer shows its payment status timeline', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await tx.verifyRecentActivityVisible()
    await tx.tapShowAll()
    await tx.verifyTransactionsScreen()
    await tx.verifyTransferStatusTimelineIOS(TIMELINE_TX)
  })
})
