import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Types one character into a transaction's empty personal note, deletes it and leaves without saving.
// LAZ40012 fixture: daily outgoing P2P "To Sengali Manta" (added by bankTransfer.p2p.individual), no note.
const NOTE_TX = process.env.TX_EMPTY_NOTE_TITLE || 'To Sengali Manta'
describe('[TC5446] Empty personal note', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5446] An empty personal note cannot be saved', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.waitForHomeLoaded()
    if (browser.isIOS) await new TransactionsPage().verifyEmptyPersonalNoteCannotBeSavedIOS(NOTE_TX)
    else await new TransactionsPage().verifyEmptyPersonalNoteCannotBeSavedAndroid(NOTE_TX)
  })
})
