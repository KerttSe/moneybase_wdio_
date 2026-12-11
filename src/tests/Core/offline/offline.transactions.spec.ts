import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import offline from '../../../pages/OfflinePage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('Lead [TC5784] Transactions list offline', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  after(async () => { await setBrowserStackNetwork('reset').catch(() => {}) })

  it('[TC5784] Offline, View All opens Transactions with the loaded list', async function () {
    // Android 2.28; read-only.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await offline.verifyTransactionsListOfflineAndroid()
  })
})
