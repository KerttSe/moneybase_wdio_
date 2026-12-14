import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import offline from '../../../pages/OfflinePage'

// MUM's physical card ·· 8537. The passcode is typed once; the one-time code step is closed both times and no code is
// ever typed, so the card details are never shown.
describe('[TC5897] Card details passcode is not asked again within 2 minutes', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5897] A second tap on the card within 2 minutes of the passcode goes straight to the code step', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await offline.verifyCardPasscodeNotAskedAgainIOS(AUTH.pin)
  })
})
