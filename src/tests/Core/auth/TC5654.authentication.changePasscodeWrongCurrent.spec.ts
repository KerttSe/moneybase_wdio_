import { browser } from '@wdio/globals'
import { AUTH_SECURITY } from '../../../data/credentials'
import { authenticationPage as page } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// One wrong current passcode in Change Passcode, then the correct one (resets the counter); the passcode is not changed.
describe('[TC5654] Change passcode with a wrong current passcode', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5654] A wrong current passcode shows an error and does not open New Passcode', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH_SECURITY)
    await page.verifyWrongCurrentPasscodeOnChangeIOS(AUTH_SECURITY.pin)
  })
})
