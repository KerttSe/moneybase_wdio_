import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import offline from '../../../pages/OfflinePage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5717] [TC5598] Home offline and recovery', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })

  it('[TC5717/TC5598] Offline Home keeps its content under the offline banner, which clears when back online', async function () {
    // Android 2.28 and iOS 2.26; read-only.
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    if (browser.isIOS) await offline.verifyHomeOfflineAndRecoveryIOS()
    else await offline.verifyHomeOfflineAndRecoveryAndroid()
  })
})
