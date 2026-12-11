import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

describe('[TC5387] [TC5841] [TC5842] SEPA amount rules', function () {
  it('[TC3274/TC3276/TC3278] Checks digit cap, minimum amount and Instant timing hint', async function () {
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifySepaAmountRules()
  })
})
