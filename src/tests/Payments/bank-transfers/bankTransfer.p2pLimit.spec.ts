import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: types an over-limit amount on make payment for a P2P bank transfer payee; Review is never tapped.
// Android caps the amount at €100,000; iOS 2.26 shows no cap on this screen. MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('Lead [TC5866] P2P bank transfer limit', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5866] A P2P bank transfer amount is capped at the €100,000 limit', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyP2PBankTransferLimitAndroid(PAYEE)
  })
})
