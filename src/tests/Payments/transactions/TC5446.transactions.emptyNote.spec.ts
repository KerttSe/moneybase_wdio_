import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// iOS: taps the note's save button with the note empty, then reopens the transaction; nothing is typed or saved.
// LAZ40012 fixture: daily outgoing P2P "To Sengali Manta" (added by bankTransfer.p2p.individual), no note.
const NOTE_TX = process.env.TX_EMPTY_NOTE_TITLE || 'To Sengali Manta'
describe('[TC5446] Empty personal note', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5446] An empty personal note cannot be saved', async function () {
    // iOS 2.26 first; the Android branch is not green yet (staging login down on 2026-12-12/13).
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.waitForHomeLoaded()
    await new TransactionsPage().verifyEmptyPersonalNoteCannotBeSavedIOS(NOTE_TX)
  })
})
