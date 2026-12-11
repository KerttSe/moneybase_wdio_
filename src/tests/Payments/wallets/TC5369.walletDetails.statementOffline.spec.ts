import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5369] WALLET-029 [TC2938] Statement offline', function () {
  after(async function () {
    await setBrowserStackNetwork('reset').catch(() => {})
  })

  it('[TC2938] Generate Statement offline shows the offline alert and sends no request', async function () {
    // Android 2.28 Statement ids; iOS is not mapped yet.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.openCurrentWalletDetails()
    await home.verifyWalletStatementAction(true)
    await setBrowserStackNetwork('no-network')
    await home.verifyGenerateStatementOfflineAndroid()
  })
})
