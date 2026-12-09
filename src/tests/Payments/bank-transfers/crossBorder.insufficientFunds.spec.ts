import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only: types an amount for a cross-border payee from the empty wallet in the payee's currency; Review is never
// tapped. MUM's AUD payee and AUD wallet (A$0.00) by default.
const PAYEE = process.env.CROSS_BORDER_PAYEE || 'Aud Ala Aud boudhraa'
const WALLET = process.env.CROSS_BORDER_WALLET || 'Australian Dollar'

describe('Lead [TC5891] Cross-border payment with insufficient funds', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5891] Review stays disabled when the payee-currency wallet cannot cover the payment', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyCrossBorderInsufficientFunds(PAYEE, WALLET)
  })
})
