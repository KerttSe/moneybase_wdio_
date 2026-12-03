import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

describe('Lead [TC5704] Home header IBAN copy', function () {
  it('Long-press on the header IBAN copies it to the clipboard', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.verifyHeaderIbanLongPressCopiesAndroid()
  })
})
