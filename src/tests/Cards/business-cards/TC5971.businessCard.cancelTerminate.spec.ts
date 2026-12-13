import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import BusinessCardAdminPage from '../../../pages/BusinessCardAdminPage'
import BusinessCardTerminatePage from '../../../pages/BusinessCardTerminatePage'
import { BH_AUTH } from '../../../data/credentials'

// On the employee card TC5969 already freezes and unfreezes: Freeze -> Terminate -> close the confirmation without
// terminating -> the card is still there -> Unfreeze. The confirm button is never tapped.
describe('[TC5971] Business Cards - Cancelling termination keeps the card', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5971] Cancelling Terminate Card keeps the employee card', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await new LoginPage().loginFlow({ country: BH_AUTH.country, phone: BH_AUTH.phone, pin: BH_AUTH.pin })
    await BusinessCardAdminPage.ensureSeDeKEAccount()
    await BusinessCardAdminPage.openAdministration()
    await BusinessCardAdminPage.openManageCards()
    await BusinessCardAdminPage.openOtherUserCard()
    await BusinessCardAdminPage.freezeCard()
    await BusinessCardAdminPage.verifyCardFrozen()
    try {
      await BusinessCardTerminatePage.verifyCancelTerminateKeepsCardIOS()
    } finally {
      await BusinessCardAdminPage.unfreezeCard()
      await BusinessCardAdminPage.verifyCardUnfrozen()
    }
  })
})
