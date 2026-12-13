import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { authenticationPage as settings } from '../../../pages/AuthenticationPage'

// Switches the in-app theme and the simulator/device appearance; both are restored (original theme, light device).
describe('[TC6015] [TC6016] Appearance — device and in-app theme', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC6015] [TC6016] Theme System follows the device; Light and Dark override it', async function () {
    // iOS 2.26 (mobile: setAppearance); Android has TC6092.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await settings.verifyThemeFollowsDeviceAppearanceIOS()
  })
})
