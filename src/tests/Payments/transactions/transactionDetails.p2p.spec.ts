import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. LAZ40012 fixture: outgoing P2P payments to "Sengali Manta" (bankTransfer.p2p.individual adds one daily).
// Call and Pay again are only checked for presence, never tapped.
const P2P_PAYEE = process.env.TX_DETAILS_P2P_PAYEE || 'Sengali Manta'

describe('Transaction Details — outgoing P2P [TC5744]', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const tx = new TransactionsPage()

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await tx.verifyRecentActivityVisible()
    await tx.tapShowAll()
    await tx.verifyTransactionsScreen()
  })

  it('[TC5744] Outgoing P2P shows Call and Pay again, the payee mobile and the sent date', async function () {
    if (browser.isIOS) {
      await tx.openTransactionDetailsIOS(`To ${P2P_PAYEE}`)
      await tx.verifyOutgoingP2PDetailsIOS(P2P_PAYEE)
      await tx.backToTransactionsListIOS()
    } else {
      await tx.openTransactionDetailsAndroid(`To ${P2P_PAYEE}`)
      await tx.verifyOutgoingP2PDetailsAndroid(P2P_PAYEE)
      await tx.backToTransactionsListAndroid()
    }
  })
})
