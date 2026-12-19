import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import AppLifecyclePage from '../../../pages/AppLifecyclePage'

// iOS 2.26. BrowserStack hands out a phone with the app freshly installed, so the first login is one on a new device.
describe('[TC5640] Login on a new device', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5640] An existing customer logs in on a new device with passcode and SMS code', async function () {
    if (!browser.isIOS) return this.skip()
    await AppLifecyclePage.verifyLoginOnNewDeviceIOS(AUTH)
  })
})
