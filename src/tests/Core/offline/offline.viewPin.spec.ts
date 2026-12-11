import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import offline from '../../../pages/OfflinePage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('Lead [TC5907] View PIN offline shows the offline alert instead of the passcode step', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })

  it('[TC5907] View PIN offline shows the offline alert instead of the passcode step', async function () {
    // Android 2.28; MUM's physical card ·· 8537; no PIN or OTP is entered.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await offline.verifyViewPinBlockedOfflineAndroid()
  })
})
