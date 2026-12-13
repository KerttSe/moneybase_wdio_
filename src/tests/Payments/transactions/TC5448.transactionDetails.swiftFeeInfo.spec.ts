import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. MUM40001 fixture: the outgoing SWIFT transfer "To Swift Beneficiary" (SWIFT Fee: Shared).
const SWIFT_TX = process.env.TX_SWIFT_TITLE || 'To Swift Beneficiary'

describe('[TC5448] Transaction Details — SWIFT fee information', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const tx = new TransactionsPage()

  it('[TC5448] The SWIFT Fee row opens the fee information sheet', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await tx.verifyRecentActivityVisible()
    await tx.tapShowAll()
    await tx.verifyTransactionsScreen()
    await tx.verifySwiftFeeInfoSheetIOS(SWIFT_TX)
  })
})
