import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: types amounts on make payment for a EUR payee and never taps Review. MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('Lead [TC5837] Zero amount cannot be reviewed', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5837] Review Payment stays disabled for a zero amount', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyZeroAmountCannotBeReviewed(PAYEE)
  })
})
