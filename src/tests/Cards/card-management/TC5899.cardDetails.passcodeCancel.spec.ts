import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import offline from '../../../pages/OfflinePage'

describe('[TC5899] Card details stay hidden when the passcode is cancelled', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5899] Back on "Enter your passcode to view card details" keeps the card masked', async function () {
    // Android 2.28; MUM's physical card ·· 8537. No passcode, PIN or OTP is typed.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await offline.verifyCardDetailsStayHiddenWhenPasscodeCancelledAndroid()
  })
})
