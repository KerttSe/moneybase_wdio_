import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. ROG40015 fixtures: a processed card payment at "Google" and a payment at "Revolut**0011*"
// declined because contactless payments were disabled on the card.
const PROCESSED_MERCHANT = process.env.TX_DETAILS_CARD_MERCHANT || 'Google'
const DECLINED_MERCHANT = process.env.TX_DETAILS_DECLINED_MERCHANT || 'Revolut**0011*'

describe('[TC5734] [TC5739] [TC5748] Transaction Details — card payments [TC5739/TC5748/TC5734]', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const tx = new TransactionsPage()

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await tx.verifyRecentActivityVisible()
    await tx.tapShowAll()
    await tx.verifyTransactionsScreen()
  })

  it('[TC5739] Card payment shows merchant, amount, date, status and the card used', async function () {
    if (browser.isIOS) {
      await tx.openTransactionDetailsIOS(PROCESSED_MERCHANT)
      await tx.verifyCardTransactionDetailsIOS(PROCESSED_MERCHANT)
      await tx.backToTransactionsListIOS()
    } else {
      await tx.openTransactionDetailsAndroid(PROCESSED_MERCHANT)
      await tx.verifyCardTransactionDetailsAndroid(PROCESSED_MERCHANT)
      await tx.backToTransactionsListAndroid()
    }
  })

  it('[TC5748] Declined card payment shows Denied and the decline reason', async function () {
    if (browser.isIOS) {
      await tx.openTransactionDetailsIOS(DECLINED_MERCHANT)
      await tx.verifyDeclinedCardTransactionDetailsIOS(DECLINED_MERCHANT)
      await tx.backToTransactionsListIOS()
    } else {
      await tx.openTransactionDetailsAndroid(DECLINED_MERCHANT)
      await tx.verifyDeclinedCardTransactionDetailsAndroid(DECLINED_MERCHANT)
      await tx.backToTransactionsListAndroid()
    }
  })

  it('[TC5734] Search narrows the list to the matching merchant and finds nothing for nonsense', async function () {
    if (browser.isIOS) await tx.verifyTransactionsSearchByTitleIOS(PROCESSED_MERCHANT)
    else await tx.verifyTransactionsSearchByTitleAndroid(PROCESSED_MERCHANT)
  })
})
