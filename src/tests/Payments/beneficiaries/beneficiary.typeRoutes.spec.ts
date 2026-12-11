import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: opens each beneficiary type and goes back; nothing is typed or submitted.
describe('PAY-032 [TC3303] Beneficiary type routes', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC3303] Another Person, A Business and In my name each open their own add-beneficiary flow', async function () {
    // Android 2.28 beneficiaryTypeSelection_* ids; iOS is not mapped yet.
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await new AddBeneficiaryPage().verifyBeneficiaryTypeRoutesAndroid()
  })
})
