import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// LAZ → its first mobile payee, €1. The review is opened and closed; the slider is never moved, so nothing is sent.
describe('[TC6055] Back on the P2P review', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC6055] Closing the P2P review returns to the amount screen with the amount kept', async function () {
    // iOS 2.26 first; the Android branch and the result-screen part are still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await p2p.verifyBackOnP2PReviewIOS()
  })
})
