import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: types an amount on make payment for a EUR payee and never taps Review. MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('Lead [TC5880] Amount decimals follow the currency', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5880] A EUR amount keeps two decimals and rejects a third', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyAmountDecimalsFollowCurrency(PAYEE)
  })
})
