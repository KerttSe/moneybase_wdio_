import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// Android only (iOS 2.26 shows no deposit link). Read-only: Add Funds is only opened.
describe('Lead [TC5612] Deposit link on the payment amount screen', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  before(function () {
    if (!browser.isAndroid) this.skip()
  })

  it('[TC5612] The deposit link shown for an amount above the balance opens Add Funds', async function () {
    await loginPage.loginFlow(AUTH)
    await p2p.verifyDepositLinkOpensAddFundsAndroid()
  })
})
