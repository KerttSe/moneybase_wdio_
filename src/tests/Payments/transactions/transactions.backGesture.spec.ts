import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Android only. Read-only: opens Transactions and leaves it with Back and with the edge gesture.
describe('Lead [TC6059] Back gesture', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  before(function () {
    if (!browser.isAndroid) this.skip()
  })

  it('[TC6059] The back gesture leaves a screen like the Back button', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new TransactionsPage().verifyBackGestureMatchesBackButtonAndroid()
  })
})
