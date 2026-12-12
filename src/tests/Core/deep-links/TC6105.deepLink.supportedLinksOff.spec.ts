import { browser } from '@wdio/globals'
import page from '../../../pages/DeepLinkPage'

describe('[TC6105] Moneybase web link with open supported links off', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC6105] With Open supported links off, a Moneybase web link does not open the app', async function () {
    // Android 2.28 QA build, fresh install, no login; the setting is turned back on at the end.
    if (!browser.isAndroid) return this.skip()
    await page.verifyWebLinkWithSupportedLinksOffAndroid()
  })
})
