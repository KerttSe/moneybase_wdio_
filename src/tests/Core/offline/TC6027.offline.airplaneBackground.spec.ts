import { browser } from '@wdio/globals'
import offline from '../../../pages/OfflinePage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC6027] Airplane mode while the app is in the background', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })

  it('[TC6027] Signed out, the network going off in the background leaves the app on Welcome and usable', async function () {
    // Android 2.28 on BrowserStack (network switched through the App Automate API); fresh install, no login.
    if (!browser.isAndroid || process.env.BROWSERSTACK !== 'true') return this.skip()
    await offline.verifyAirplaneWhileBackgroundSignedOutAndroid()
  })
})
