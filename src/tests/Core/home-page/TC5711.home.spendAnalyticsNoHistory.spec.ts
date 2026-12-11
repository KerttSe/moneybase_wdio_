import { PD_AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5711] DASH-021 [TC3069] Spend Analytics without history', function () {
  it('[TC3069] Spend Analytics is hidden for an account without transactions', async function () {
    // The PD account (TEC40001) has no transactions and €0.00; Android 2.28 and iOS 2.26.
    loginPage.closeVerificationRequired = true
    await loginPage.loginFlow(PD_AUTH)
    await home.ensureIndividualAccount(process.env.PD_INDIVIDUAL_CODE || 'TEC40001')
    await home.verifySpendAnalyticsHiddenWithoutHistoryAndroid()
  })
})
