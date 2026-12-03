import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

describe('Lead [TC6058] Back on Home asks before closing Moneybase', function () {
  it('Shows the close prompt and NO keeps Moneybase on Home', async function () {
    // System Back exists on Android only.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.verifyBackOnHomeAsksBeforeClosingAndroid()
  })
})
