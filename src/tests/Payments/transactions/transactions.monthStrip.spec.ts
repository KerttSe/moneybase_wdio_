import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Read-only: browses the Transactions month strip.
describe('Lead [TC5736] Transactions month strip', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5736] Tapping a month in the strip jumps to that month', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new TransactionsPage().verifyMonthStripJumpsToMonth()
  })
})
