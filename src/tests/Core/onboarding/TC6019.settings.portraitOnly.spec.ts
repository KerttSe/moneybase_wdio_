import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'

// Signed out, fresh install; no login. The device is put back to portrait at the end.
describe('[TC6019] App stays in portrait', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC6019] Rotating the device keeps Welcome and the mobile number screen in portrait', async function () {
    // Android 2.28; iOS is not mapped yet.
    if (!browser.isAndroid) return this.skip()
    await page.verifyAppStaysPortraitWhenRotatedAndroid()
  })
})
