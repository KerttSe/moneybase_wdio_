import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// Android only: iOS 2.26 shows a "Fee: 0,00 €" row on the P2P review.
// Read-only: opens the P2P review sheet and stops at slide-to-pay (the slider is never dragged).
describe('Lead [TC5886] P2P review has no fee', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  before(function () {
    if (!browser.isAndroid) this.skip()
  })

  it('[TC5886] The P2P review shows no fee and no breakdown', async function () {
    await loginPage.loginFlow(AUTH)
    await p2p.verifyP2PReviewHasNoFee()
  })
})
