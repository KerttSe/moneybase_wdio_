import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

// Signed out, fresh install; no login. wdio.conf starts this spec's BrowserStack session with a de_DE device locale.
describe('[TC6020] [TC6096] App language on a non-English device', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC6020/TC6096] With a German device language the app stays in English', async function () {
    // Android 2.28 and iOS 2.26; the device language comes from the BrowserStack session (appium:language/locale).
    if (browser.isIOS) await page.verifyAppStaysEnglishOnNonEnglishDeviceIOS()
    else await page.verifyAppStaysEnglishOnNonEnglishDeviceAndroid()
  })
})
