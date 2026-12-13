import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import pricePlan from '../../../pages/PricePlanPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5420] PROFILE-037 [TC2991] Moneybase Club offline', function () {
  after(async function () {
    await setBrowserStackNetwork('reset').catch(() => {})
  })

  // Case A of TC2991 (offline); the tier-mismatch case needs a backend state the test cannot set.
  it('[TC2991] Opening Moneybase Club offline shows a connection alert', async function () {
    // Android 2.28 and iOS 2.26 (iOS opens More from the Home profile header).
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await pricePlan.openMoreTab()
    await setBrowserStackNetwork('no-network')
    if (browser.isIOS) await pricePlan.verifyClubOfflineAlertIOS()
    else await pricePlan.verifyClubOfflineAlertAndroid()
  })
})
