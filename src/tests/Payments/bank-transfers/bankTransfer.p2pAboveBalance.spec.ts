import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import p2p from '../../../pages/BankTransferP2PIndividualPage'

// Read-only: fills the P2P amount, never taps Review payment.
describe('Lead [TC5859] P2P amount above balance', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5859] A P2P amount above the balance is blocked (Android also offers a deposit)', async function () {
    await loginPage.loginFlow(AUTH)
    await p2p.verifyP2PAboveBalanceBlocked()
  })
})
