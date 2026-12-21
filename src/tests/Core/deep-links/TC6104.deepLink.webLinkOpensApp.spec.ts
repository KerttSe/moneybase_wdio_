import { browser } from '@wdio/globals'
import page from '../../../pages/DeepLinkPage'

describe('[TC6104] Moneybase web link opens the app', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC6104] A Moneybase web link tapped outside the app opens the app, not the browser', async function () {
    // Android 2.28 QA build, fresh install, no login.
    if (browser.isIOS) await page.verifyWebLinkOpensAppIOS()
    else await page.verifyWebLinkOpensAppAndroid()
  })
})
