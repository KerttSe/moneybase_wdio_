import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import page from '../../../pages/BiometricLoginPage'

// iOS 2.26 on BrowserStack with simulated Face ID (wdio.conf, only when this spec runs on its own with --spec).
describe('[TC5650] Declining the Face ID offer', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5650] Skip for now opens Home and the next start asks for the passcode only', async function () {
    if (!browser.isIOS || process.env.WDIO_SIMULATED_BIOMETRICS !== 'true') return this.skip()
    await page.verifyDeclineOffer(AUTH)
  })
})
