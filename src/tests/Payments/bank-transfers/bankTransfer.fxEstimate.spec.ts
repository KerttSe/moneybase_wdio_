import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: pays a EUR payee from the USD wallet on make payment only; Review is never tapped. iOS shows the
// estimate inline; Android 2.28 shows it in the Payment Breakdown sheet (closed again). MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('Lead [TC5881] FX estimate follows the amount', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5881] Changing the amount updates the FX estimate', async function () {
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) await sepaPage.verifyFxEstimateFollowsAmountIOS(PAYEE)
    else await sepaPage.verifyFxEstimateFollowsAmountAndroid(PAYEE)
  })
})
