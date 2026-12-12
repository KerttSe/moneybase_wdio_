import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import { authenticationPage } from '../../../pages/AuthenticationPage'

describe('[TC5632] Welcome skipped after a number was used', function () {
  it('[TC5632] After logging in, reopening the app skips Welcome and asks for the passcode', async function () {
    // Android 2.28; BrowserStack installs the app fresh, so the first launch showed Welcome before this login.
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) await authenticationPage.verifyWelcomeSkippedAfterLoginIOS()
    else await authenticationPage.verifyWelcomeSkippedAfterLoginAndroid()
  })
})
