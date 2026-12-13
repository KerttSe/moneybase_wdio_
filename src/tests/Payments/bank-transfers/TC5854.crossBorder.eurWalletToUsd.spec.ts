import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import CrossBorderPaymentPage from '../../../pages/CrossBorderPaymentPage'

// MUM's "Swift Beneficiary" (USD). Review is opened and closed; the slider is never dragged, nothing is paid.
describe('[TC5854] SWIFT payment from a EUR wallet to a USD beneficiary', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5854] From the EUR wallet the USD SWIFT payment shows an FX estimate and reaches Review', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await CrossBorderPaymentPage.openToPaymentScreenIOS(11)
    await CrossBorderPaymentPage.verifySwiftWalletFxIOS('EUR', true, 'TC5854')
  })
})
