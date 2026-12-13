import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. MUM40001 fixture: outgoing SWIFT transfers "To Swift Beneficiary" with SWIFT Fee Shared (10 Dec) and Paid by
// Originator (05 Dec). No account has a Beneficiary-paid transfer yet.
const SWIFT_TX = process.env.TX_SWIFT_TITLE || 'To Swift Beneficiary'

describe('[TC5448] Transaction Details — SWIFT fee information', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const tx = new TransactionsPage()

  it('[TC5448] The SWIFT Fee row opens the information sheet for each charge type', async function () {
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
