import { browser } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'

describe('[TC5629] Welcome Terms and Privacy links', function () {
  it('[TC5629] Terms and Privacy Policy on Welcome each open a browser sheet and Back returns to Welcome', async function () {
    // Android 2.28; no login (fresh BrowserStack install shows Welcome).
    if (browser.isIOS) await authenticationPage.verifyWelcomeTermsAndPrivacyLinksIOS()
    else await authenticationPage.verifyWelcomeTermsAndPrivacyLinksAndroid()
  })
})
