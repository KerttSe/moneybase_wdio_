import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import contacts from '../../../pages/ContactsPermissionPage'

describe('[TC5997] Contacts intro', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5997] The contacts intro is shown only once per install', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    // On a business account Pay is the bank transfer page and uses no contacts.
    await home.ensureIndividualAccount()
    await contacts.verifyIntroOnlyOnce(AUTH.pin)
  })
})
