import { browser } from '@wdio/globals'
import { PD_AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/PersonalDetailsPage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5472] AUTH-036 [TC3166] Change mobile number requires a number', function () {
  it('[TC3166] Continue stays disabled while the new mobile number is empty', async function () {
    // Android 2.28 and iOS 2.26. Only the PD passcode is typed; no number is submitted.
    loginPage.closeVerificationRequired = true
    await loginPage.loginFlow(PD_AUTH)
    await home.ensureIndividualAccount(process.env.PD_INDIVIDUAL_CODE || 'TEC40001')
    await page.navigateToPersonalDetails()
    if (browser.isIOS) await page.verifyChangeMobileContinueDisabledWhenEmptyIOS(PD_AUTH.pin)
    else await page.verifyChangeMobileContinueDisabledWhenEmptyAndroid(PD_AUTH.pin)
  })
})
