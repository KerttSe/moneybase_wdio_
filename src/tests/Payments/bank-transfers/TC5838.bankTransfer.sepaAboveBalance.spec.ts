import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only (iOS 2.26): amounts are typed on a SEPA payment; Review Payment is never tapped.
describe('[TC5838] SEPA amount above balance', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5838] Review Payment is disabled for a SEPA amount above the wallet balance', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifySepaAboveBalanceBlockedIOS()
  })
})
