import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'
import { AUTH } from '../../../data/credentials'

// Read-only: a P2P to the login's recent payee from a funded non-EUR wallet (USD, else GBP) reaches slide-to-pay; the slider is never dragged.
describe('[TC5861] P2P from a non-EUR wallet', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5861] A P2P payment from a non-EUR wallet reaches slide-to-pay', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await p2p.verifyP2PFromNonEurWalletIOS(['USD', 'GBP'])
  })
})
