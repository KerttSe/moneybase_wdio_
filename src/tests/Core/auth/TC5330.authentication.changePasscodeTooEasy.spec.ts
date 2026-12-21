import { browser } from '@wdio/globals'
import { AUTH_SECURITY } from '../../../data/credentials'
import { authenticationPage as page } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// Change Passcode with 0000 as the new code; the flow is left with Back, the passcode is not changed.
describe('[TC5330] Change passcode rejects a too-easy passcode', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5330] 0000 as the new passcode is not accepted', async function () {
    await loginPage.loginFlow(AUTH_SECURITY)
    if (browser.isIOS) await page.verifyTooEasyNewPasscodeNotAcceptedIOS(AUTH_SECURITY.pin)
    else {
      // Android 2.28: the too-easy warning is dismissed and the flow stays on New Passcode; left with Back.
      await page.openSettings()
      await page.verifyTooEasyNewPasscodeRejected(AUTH_SECURITY.pin)
      await browser.back().catch(() => {})
    }
  })
})
