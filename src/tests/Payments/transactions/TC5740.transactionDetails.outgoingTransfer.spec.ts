import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only. Opens the first outgoing "To …" transfer to an IBAN. VEG40002 sends SEPA transfers (bankTransfer.sepa.individual).
describe('[TC5740] Transaction Details — outgoing bank transfer', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))
  const tx = new TransactionsPage()

  it('[TC5740] Outgoing bank transfer shows the beneficiary, IBAN and BIC (fees and reference when shown)', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await tx.verifyRecentActivityVisible()
    await tx.tapShowAll()
    await tx.verifyTransactionsScreen()
    if (browser.isIOS) await tx.verifyOutgoingBankTransferDetailsIOS()
    // Android searches the list by title: VEG's outgoing SEPA transfer to a saved IBAN beneficiary.
    else await tx.verifyOutgoingBankTransferDetailsAndroid(process.env.TX_OUTGOING_TITLE || 'To sfsdf sdfsdf')
  })
})
