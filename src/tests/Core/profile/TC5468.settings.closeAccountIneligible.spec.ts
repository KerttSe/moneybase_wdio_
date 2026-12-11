import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { authenticationPage } from '../../../pages/AuthenticationPage'

describe('[TC5468] PROFILE-013 [TC2967] Close Account when closure is blocked', function () {
  it('[TC2967] A personal account with money in it gets the closure problems screen, not a confirmation', async function () {
    // Android only: BrowserStack iOS auto-accepts alerts. The account (MUM) holds a positive balance, so it cannot close.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await authenticationPage.verifyCloseAccountIneligibleShowsProblemsAndroid()
  })
})
