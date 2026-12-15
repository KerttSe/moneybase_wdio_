import { browser } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'
import offline from '../../../pages/OfflinePage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5646] Login while offline', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })

  it('[TC5646] Continue on the mobile number screen offline shows the offline alert and stays', async function () {
    // No login, nothing reaches the server.
    if (browser.isIOS) return offline.verifyLoginOfflineAlertIOS()
    if (!browser.isAndroid) return this.skip()
    await authenticationPage.restartToLoginScreen()
    await loginPage.selectCountry('Malta')
    await offline.verifyLoginOfflineAlertAndroid()
  })
})
