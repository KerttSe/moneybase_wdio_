import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import page from '../../../pages/BiometricLoginPage'

// Android 2.28 on BrowserStack with simulated biometrics (wdio.conf, only when this spec runs on its own with --spec). The
// fingerprint is set up on the session's device only; nothing changes on the account.
describe('[TC6036] [TC6035] [TC6038] [TC6039] [TC6046] Fingerprint sign-in (Android)', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  let enabled = false
  const needsFingerprint = (fn: () => Promise<void>) => async function (this: Mocha.Context) {
    if (!enabled) return this.skip()
    await fn()
  }

  before(function () {
    if (!browser.isAndroid || process.env.WDIO_SIMULATED_BIOMETRICS !== 'true') this.skip()
  })

  it('[TC6036] Fingerprint login can be enabled on the offer after login', async () => {
    await page.verifyEnableFingerprintAfterLoginAndroid(AUTH)
    enabled = true
  })

  it('[TC6035] After a restart the fingerprint opens Home', needsFingerprint(() => page.verifyLoginWithFingerprintAndroid()))

  it('[TC6038] A failed fingerprint falls back to the passcode', needsFingerprint(() => page.verifyFingerprintFallsBackToPasscodeAndroid('fail', 'TC6038', AUTH.pin)))

  it('[TC6039] Cancelling the fingerprint prompt keeps the passcode', needsFingerprint(() => page.verifyFingerprintFallsBackToPasscodeAndroid('cancel', 'TC6039', AUTH.pin)))

  it('[TC6046] The fingerprint switch in Settings turns it off and on', needsFingerprint(() => page.verifyFingerprintSwitchAndroid()))
})
