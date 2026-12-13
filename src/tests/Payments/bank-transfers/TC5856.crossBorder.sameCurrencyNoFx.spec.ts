import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import CrossBorderPaymentPage from '../../../pages/CrossBorderPaymentPage'

// MUM's "Swift Beneficiary" (USD). Review is opened and closed; the slider is never dragged, nothing is paid.
describe('[TC5856] Paying from the beneficiary currency wallet avoids FX', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5856] From the USD wallet the USD SWIFT payment shows no FX estimate and reaches Review', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await CrossBorderPaymentPage.openToPaymentScreenIOS(11)
    await CrossBorderPaymentPage.verifySwiftWalletFxIOS('USD', false, 'TC5856')
  })
})
