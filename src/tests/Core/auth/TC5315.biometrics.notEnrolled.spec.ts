import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import biometric from '../../../pages/BiometricLoginPage'

// iOS 2.26 on an ordinary BrowserStack iPhone, which has no Face ID set up. Only in a run of this one spec: wdio.conf
// (systemPrompts) then leaves alerts to the spec.
describe('[TC5315] Face ID not set up on the phone', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5315] Biometric sign-in is not offered', async function () {
    if (!browser.isIOS || process.env.WDIO_IOS_SYSTEM_PROMPTS !== 'true') return this.skip()
    await biometric.verifyNotOfferedWhenNotEnrolled(AUTH)
  })
})
