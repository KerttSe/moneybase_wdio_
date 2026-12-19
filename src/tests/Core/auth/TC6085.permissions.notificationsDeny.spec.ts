import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/AppLifecyclePage'

// wdio.conf starts this spec's BrowserStack session without auto-granted permissions.
describe('[TC6085] Notification permission prompt', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it("[TC6085] Don't allow on the notification prompt keeps the app usable with notifications off", async function () {
    // Android 13+ (BrowserStack Pixel/Samsung on Android 15/16).
    if (!browser.isAndroid) return this.skip()
    loginPage.keepAndroidPermissionPrompts = true
    await page.revokeNotificationPermissionAndroid()
    await loginPage.loginFlow(AUTH)
    await page.verifyNotificationPromptAndroid('deny')
  })
})
