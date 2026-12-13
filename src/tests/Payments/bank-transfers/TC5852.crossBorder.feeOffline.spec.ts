import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import CrossBorderPaymentPage from '../../../pages/CrossBorderPaymentPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5852] PAY-009 [TC3280] SWIFT fee offline', function () {
  after(async function () {
    await setBrowserStackNetwork('reset').catch(() => {})
  })

  it('[TC3280] Offline, a new amount shows a dash fee and the offline note', async function () {
    // Android 2.28 bankTransfer_* ids, iOS 2.26 makePayment_* ids. Review is never opened, nothing is paid.
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) await CrossBorderPaymentPage.openToPaymentScreenIOS(11)
    else await CrossBorderPaymentPage.openToPaymentScreenAndroid(11)
    const changeAmountOffline = browser.isIOS
      ? await CrossBorderPaymentPage.verifyFeeOfflineStateIOS('12')
      : await CrossBorderPaymentPage.verifyFeeOfflineStateAndroid('12')
    await setBrowserStackNetwork('no-network')
    await changeAmountOffline()
  })
})
