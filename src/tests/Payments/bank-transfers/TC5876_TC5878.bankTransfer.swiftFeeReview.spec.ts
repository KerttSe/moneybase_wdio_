import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Opens SWIFT Review Payment and closes it without sliding: nothing is sent. MUM's USD SWIFT payee by default.
const PAYEE = process.env.SWIFT_PAYEE || 'Swift Beneficiary'

describe('[TC5876] [TC5878] [TC5876/TC5878] SWIFT fee and review', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5876/TC5878] The SWIFT fee loads after the amount and Review Payment has no name check', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifySwiftFeeLoadingAndNoNameCheck(PAYEE)
  })
})
