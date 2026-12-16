import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import page from '../../../pages/BiometricLoginPage'

// iOS 2.26 on BrowserStack with simulated Face ID (wdio.conf, only when this spec runs on its own with --spec). Face ID is
// set up on the session's device only; nothing changes on the account.
describe('[TC5648] [TC5651] [TC5652] [TC5314] [TC5459] Face ID sign-in', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  let enabled = false
  const needsFaceId = (fn: () => Promise<void>) => async function (this: Mocha.Context) {
    if (!enabled) return this.skip()
    await fn()
  }

  before(function () {
    if (!browser.isIOS || process.env.WDIO_SIMULATED_BIOMETRICS !== 'true') this.skip()
  })

  it('[TC5648] Face ID can be enabled on the offer after login', async () => {
    await page.verifyEnableAfterLogin(AUTH)
    enabled = true
  })

  it('[TC5651] After a restart Face ID opens Home without the passcode', needsFaceId(() => page.verifyLoginWithFaceId()))

  it('[TC5652] Cancelling Face ID keeps the passcode keypad', needsFaceId(() => page.verifyFallsBackToPasscode('cancel', 'TC5652', AUTH.pin)))

  it('[TC5314] A failed Face ID falls back to the passcode keypad', needsFaceId(() => page.verifyFallsBackToPasscode('fail', 'TC5314', AUTH.pin)))

  it('[TC5459] The Face ID switch in Settings turns it off and on', needsFaceId(() => page.verifySettingsSwitch(AUTH.pin)))
})
