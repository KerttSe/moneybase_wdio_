import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. KER's individual account (KER40014) has incoming bank transfers ("From SeDeKE") that are still pending,
// so they are opened from Home's Pending section and have no received date yet (the sender-IBAN half of the case).
describe('[TC5741] Transaction Details — incoming bank transfer', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))
  const tx = new TransactionsPage()

  it('[TC5741] Incoming bank transfer shows the sender IBAN', async function () {
    // iOS 2.26 first (partial: no settled incoming transfer, so the received date is not checked); Android still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await tx.verifyPendingIncomingTransferSenderIbanIOS()
  })
})
