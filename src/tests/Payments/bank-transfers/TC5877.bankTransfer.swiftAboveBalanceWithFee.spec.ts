import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import sepaPage from '../../../pages/BankTransferSepaIndividualPage'

// Read-only (iOS 2.26): amounts are typed for MUM's SWIFT payee; Review Payment is never tapped.
const PAYEE = process.env.SWIFT_PAYEE || 'Swift Beneficiary'

describe('[TC5877] SWIFT amount above balance including the fee', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5877] Review Payment is disabled when the balance covers the SWIFT amount but not the fee', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await sepaPage.verifySwiftAboveBalanceWithFeeBlockedIOS(PAYEE)
  })
})
