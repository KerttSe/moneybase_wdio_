import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/AppLifecyclePage'

// Read-only. The device is put back to portrait at the end; TC6019 covers the signed-out screens.
describe('[TC5676] The app stays in portrait', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  after(async () => { await browser.setOrientation('PORTRAIT').catch(() => undefined) })

  it('[TC5676] Rotating the device keeps Home and Cards in portrait', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await page.verifyLoggedInScreensStayPortraitIOS()
  })
})
