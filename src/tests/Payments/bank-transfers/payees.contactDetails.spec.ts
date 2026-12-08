import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// Read-only: opens a Moneybase contact from Pay; Pay is not tapped.
describe('Lead [TC5834] Contact details', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5834] Contact details show the name, mobile number and Pay', async function () {
    await loginPage.loginFlow(AUTH)
    await p2p.verifyContactDetailsShowNameMobileAndPay()
  })
})
