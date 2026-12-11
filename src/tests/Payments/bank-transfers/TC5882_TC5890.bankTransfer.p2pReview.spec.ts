import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Opens Review Payment for a P2P bank transfer (Moneybase IBAN payee) and closes it without sliding: nothing is sent.
// TC5890 (no Fee row) is asserted on Android only; iOS 2.26 still lists Fee €0.00 (reported to the devs). MUM's payee by default.
const PAYEE = process.env.MAKE_PAYMENT_PAYEE || 'Xero Business One'

describe('[TC5882] [TC5890] [TC5882/TC5890] P2P bank transfer review rows', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5882/TC5890] Review Payment hides an empty reference and shows no fee for a P2P bank transfer', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifyP2PReviewRows(PAYEE)
  })
})
