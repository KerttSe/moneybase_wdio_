import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: opens each beneficiary type and goes back; nothing is typed or submitted.
describe('[TC5805] PAY-032 [TC3303] Beneficiary type routes', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC3303] Another Person, A Business and In my name each open their own add-beneficiary flow', async function () {
    await loginPage.loginFlow(AUTH)
    const page = new AddBeneficiaryPage()
    if (browser.isIOS) await page.verifyBeneficiaryTypeRoutesIOS()
    else await page.verifyBeneficiaryTypeRoutesAndroid()
  })
})
