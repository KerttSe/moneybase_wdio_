import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import BusinessCardAdminPage from '../../../pages/BusinessCardAdminPage'
import { BH_AUTH } from '../../../data/credentials'

// Administrator on an employee's card: each Card Security switch is flipped and flipped straight back,
// so the card ends with the settings it started with.
describe('[TC5972] Business card security of an employee', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5972] The administrator can change each security option of an employee card', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await new LoginPage().loginFlow({ country: BH_AUTH.country, phone: BH_AUTH.phone, pin: BH_AUTH.pin })
    await BusinessCardAdminPage.ensureSeDeKEAccount()
    await BusinessCardAdminPage.openAdministration()
    await BusinessCardAdminPage.openManageCards()
    await BusinessCardAdminPage.openOtherUserCard()
    await BusinessCardAdminPage.verifyAdminChangesEachEmployeeSecurityOptionIOS()
  })
})
