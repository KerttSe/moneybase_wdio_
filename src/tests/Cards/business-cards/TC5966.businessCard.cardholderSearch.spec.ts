import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/BusinessCardTerminatePage'
import { BH_AUTH } from '../../../data/credentials'

// Read-only: the business holder's Manage Cards list is searched and nothing is changed.
describe('[TC5966] Manage Cards search by cardholder', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5966] The cardholder name finds the card; a name that matches no one shows No results', async function () {
    // iOS 2.26 first; the Android branch shares the page method and is still to be run.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow({ country: BH_AUTH.country, phone: BH_AUTH.phone, pin: BH_AUTH.pin })
    await page.ensureSeDeKEAccount()
    await page.openAdministration()
    await page.openManageCards()
    await page.verifyManageCardsSearchRequiresEveryWord()
  })
})
