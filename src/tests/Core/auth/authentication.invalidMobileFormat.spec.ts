import { browser } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

describe('AUTH-046 [TC3176] Invalid mobile number format', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC3176] An impossible Malta number keeps Continue disabled and the screen in place until the number is corrected', async function () {
    // Android 2.28; no login, Continue is never tapped with a valid number.
    if (!browser.isAndroid) return this.skip()
    await authenticationPage.restartToLoginScreen()
    await loginPage.selectCountry('Malta')
    await loginPage.verifyInvalidMobileFormatStaysAndroid()
  })
})
