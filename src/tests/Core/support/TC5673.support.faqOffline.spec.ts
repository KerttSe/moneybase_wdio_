import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5673] SUPPORT-010 [TC2865] Support FAQ offline', function () {
  after(async function () {
    await setBrowserStackNetwork('reset').catch(() => {})
  })

  it('[TC2865] FAQ with no network shows cached FAQ content or an error, not a blank screen', async function () {
    // Android 2.28 Support sheet; iOS 2.26 Support from Home's help button.
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.openSupport()
    await setBrowserStackNetwork('no-network')
    if (browser.isIOS) await home.verifySupportFaqOfflineNotBlankIOS()
    else await home.verifySupportFaqOfflineNotBlankAndroid()
  })
})
