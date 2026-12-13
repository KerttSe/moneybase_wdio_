import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'
import { AUTH } from '../../../data/credentials'

// Read-only: a 1 EUR P2P to the login's recent payee reaches slide-to-pay with an empty note; the slider is never dragged.
describe('[TC5858] P2P personal note is optional', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5858] A P2P payment with an empty personal note reaches slide-to-pay', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await p2p.verifyP2PNoteOptionalIOS()
  })
})
