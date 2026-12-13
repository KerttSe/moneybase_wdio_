import { browser } from '@wdio/globals'
import { AUTH_SECURITY } from '../../../data/credentials'
import { authenticationPage as page } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// New-passcode keypad in Change Passcode: one digit is typed and deleted, then the flow is left with Back.
// The passcode is not changed.
describe('[TC5324] New passcode keypad delete key', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5324] The delete key is hidden until a digit is entered', async function () {
    // iOS 2.26 first (checked in Change Passcode, not in Forgot Passcode); the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH_SECURITY)
    await page.verifyNewPasscodeDeleteKeyHiddenUntilDigitIOS(AUTH_SECURITY.pin)
  })
})
