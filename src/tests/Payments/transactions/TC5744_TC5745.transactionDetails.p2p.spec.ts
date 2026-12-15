import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. LAZ40012 fixture: outgoing P2P payments to "Sengali Manta" (bankTransfer.p2p.individual adds one daily).
// Call and Pay again are only checked for presence, never tapped.
const P2P_PAYEE = process.env.TX_DETAILS_P2P_PAYEE || 'Sengali Manta'
// LAZ40012 (and POP40015) card top-up fixture.
const CARD_TOP_UP = process.env.TX_DETAILS_CARD_TOP_UP || 'Deposit by Card *0036'

describe('[TC5744] [TC5745] Transaction Details — outgoing P2P and card top-up [TC5744/TC5745]', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const tx = new TransactionsPage()

  before(async function () {
    await loginPage.loginFlow(AUTH)
    // LAZ can be left on a business sub-account by an earlier spec (TC5708 checks the business Home).
    await home.ensureIndividualAccount()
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

  it('[TC5745] Card top-up shows the incoming amount, the card and the Auto Top-Up action', async function () {
    if (browser.isIOS) await tx.openTransactionDetailsIOS(CARD_TOP_UP)
    else await tx.openTransactionDetailsAndroid(CARD_TOP_UP)
    await tx.verifyCardTopUpDetails(CARD_TOP_UP)
    if (browser.isIOS) await tx.backToTransactionsListIOS()
    else await tx.backToTransactionsListAndroid()
  })
})
