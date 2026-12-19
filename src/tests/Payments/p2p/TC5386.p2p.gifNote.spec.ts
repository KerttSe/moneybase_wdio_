import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// Android 2.28 (on iOS 2.26 the chosen GIF does not show, finding). Read-only: Review Payment is never tapped.
describe('[TC5386] GIF on a P2P personal note', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5386] A GIF chosen from the Gif button is attached to the P2P payment', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await p2p.verifyGifOnPersonalNoteAndroid()
  })
})
