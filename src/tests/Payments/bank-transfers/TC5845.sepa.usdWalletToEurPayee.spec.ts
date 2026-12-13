import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// MUM's EUR payee from the USD wallet: Review Payment is opened and closed; the slider is never dragged, nothing is paid.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('[TC5845] Paying a EUR payee from the USD wallet', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5845] From the USD wallet the EUR payment shows an FX estimate and reaches Review', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyPayEurPayeeFromUsdWalletIOS(PAYEE)
  })
})
