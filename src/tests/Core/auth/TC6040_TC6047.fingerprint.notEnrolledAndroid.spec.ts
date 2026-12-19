import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import page from '../../../pages/BiometricLoginPage'

// Android 2.28 on a BrowserStack device without simulated biometrics (no fingerprint set up). Nothing is saved.
describe('[TC6040] [TC6047] Fingerprint with no fingerprint set up (Android)', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  before(function () {
    if (!browser.isAndroid || process.env.WDIO_SIMULATED_BIOMETRICS === 'true') this.skip()
  })

  it('[TC6040] Login offers no fingerprint sign-in', async () => {
    await page.verifyNoFingerprintOfferWithoutEnrolmentAndroid(AUTH)
  })

  it('[TC6047] The Settings fingerprint switch cannot be turned on', async () => {
    await page.verifyFingerprintSwitchWithoutEnrolmentAndroid()
  })
})
