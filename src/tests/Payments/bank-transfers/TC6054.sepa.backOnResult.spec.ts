import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'
import { AUTH } from '../../../data/credentials'

// Android 2.28. Sends 1 EUR by SEPA to the smoke payee (the same flow as the daily SEPA smoke), then presses Back on the result.
describe('[TC6054] Back on the SEPA result screen', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC6054] Back on the transfer result screen leaves the flow like the close action', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await sepaPage.ensureIndividualAccount()
    await sepaPage.verifyBackOnResultLeavesFlowAndroid(1)
  })
})
