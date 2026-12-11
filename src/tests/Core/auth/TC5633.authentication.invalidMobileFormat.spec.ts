import { browser } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

describe('[TC5633] AUTH-046 [TC3176] Invalid mobile number format', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC3176] An impossible Malta number is not accepted and the mobile number screen stays until the number is corrected', async function () {
    // Android 2.28 and iOS 2.26; no login, Continue is never tapped with a valid number.
    await authenticationPage.restartToLoginScreen()
    await loginPage.selectCountry('Malta')
    if (browser.isIOS) await loginPage.verifyInvalidMobileFormatStaysIOS()
    else await loginPage.verifyInvalidMobileFormatStaysAndroid()
  })
})
