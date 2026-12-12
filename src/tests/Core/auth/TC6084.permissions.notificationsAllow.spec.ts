import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/AppLifecyclePage'

// wdio.conf starts this spec's BrowserStack session without auto-granted permissions.
describe('[TC6084] Notification permission prompt', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it("[TC6084] Allow on the Android 13+ notification prompt after the first login grants notifications", async function () {
    // Android 13+ (BrowserStack Pixel/Samsung on Android 15/16).
    if (!browser.isAndroid) return this.skip()
    loginPage.keepAndroidPermissionPrompts = true
    await page.revokeNotificationPermissionAndroid()
    await loginPage.loginFlow(AUTH)
    await page.verifyNotificationPromptAndroid('allow')
  })
})
