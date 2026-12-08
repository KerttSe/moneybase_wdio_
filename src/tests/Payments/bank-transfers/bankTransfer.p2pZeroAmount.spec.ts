import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// Read-only: fills the P2P amount, never taps Review payment.
describe('Lead [TC5888] P2P zero amount', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5888] A zero P2P amount cannot be sent (Review payment stays disabled)', async function () {
    await loginPage.loginFlow(AUTH)
    await p2p.verifyP2PZeroAmountBlocked()
  })
})
