import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: opens payee details and Pay; Review and Delete are never tapped. MUM's EUR payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('[TC5829] [TC5831] [TC5829/TC5831] Payee details and Pay', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5829/TC5831] Payee details show bank rows and history, and Pay opens make payment for that payee', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyPayeeDetailsAndPay(PAYEE)
  })
})
