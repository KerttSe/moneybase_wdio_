import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import biometric from '../../../pages/BiometricLoginPage'

describe('[TC5463] Rate us', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5463] Rate us on the App Store opens the App Store', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await biometric.verifyRateUsOpensAppStore()
  })
})
