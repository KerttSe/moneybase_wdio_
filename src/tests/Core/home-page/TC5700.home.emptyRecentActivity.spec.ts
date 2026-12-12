import { browser } from '@wdio/globals'
import { PD_AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5700] Empty Recent Activity', function () {
  it('[TC5700] An account without transactions shows the placeholder and no View All', async function () {
    // Android 2.28 and iOS 2.26; the PD account (TEC40001) has no transactions. Read-only.
    loginPage.closeVerificationRequired = true
    await loginPage.loginFlow(PD_AUTH)
    await home.ensureIndividualAccount(process.env.PD_INDIVIDUAL_CODE || 'TEC40001')
    if (browser.isIOS) await home.verifyEmptyRecentActivityPlaceholderIOS()
    else await home.verifyEmptyRecentActivityPlaceholderAndroid()
  })
})
