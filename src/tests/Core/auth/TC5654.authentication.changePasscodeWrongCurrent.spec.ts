import { browser } from '@wdio/globals'
import { AUTH_SECURITY } from '../../../data/credentials'
import { authenticationPage as page } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// One wrong current passcode in Change Passcode, then the correct one (resets the counter); the passcode is not changed.
describe('[TC5654] Change passcode with a wrong current passcode', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5654] A wrong current passcode shows an error and does not open New Passcode', async function () {
    await loginPage.loginFlow(AUTH_SECURITY)
    if (browser.isIOS) await page.verifyWrongCurrentPasscodeOnChangeIOS(AUTH_SECURITY.pin)
    else await page.verifyWrongCurrentPasscodeOnChangeAndroid(AUTH_SECURITY.pin)
  })
})
