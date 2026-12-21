import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5479] SUPPORT-007 [TC2862] Support chat offline', function () {
  after(async function () {
    await setBrowserStackNetwork('reset').catch(() => {})
  })

  it('[TC2862] Chat with no network shows an error instead of opening a conversation', async function () {
    // Android 2.28 and iOS 2.26 (iOS reaches Support from More).
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.openSupport()
    await setBrowserStackNetwork('no-network')
    if (browser.isIOS) await home.verifySupportChatOfflineErrorIOS()
    else await home.verifySupportChatOfflineErrorAndroid()
  })
})
