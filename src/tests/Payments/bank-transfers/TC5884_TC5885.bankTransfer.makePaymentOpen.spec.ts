import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: opens make payment for a EUR payee and never taps Review. MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('[TC5884] [TC5885] [TC5884/TC5885] Make payment screen on open', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5884/TC5885] Make payment opens with the amount focused and the payee currency badge in the header', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyMakePaymentOpensFocusedWithCurrencyBadge(PAYEE)
  })
})
