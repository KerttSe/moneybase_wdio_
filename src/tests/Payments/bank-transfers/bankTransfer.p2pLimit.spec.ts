import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: types an over-limit amount on make payment for a P2P bank transfer payee; Review is never tapped.
// Android caps the amount at €100,000; iOS keeps the typed amount but disables Review above €100,000. MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('Lead [TC5866] P2P bank transfer limit', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5866] A P2P bank transfer amount is limited to €100,000', async function () {
    await loginPage.loginFlow(AUTH)
    if (browser.isAndroid) await sepaPage.verifyP2PBankTransferLimitAndroid(PAYEE)
    else await sepaPage.verifyP2PBankTransferLimitIOS(PAYEE)
  })
})
