import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import HomeScreenPage from '../../../pages/HomeScreenPage'
import CardManagementPage from '../../../pages/CardManagementPage'
import { AUTH } from '../../../data/credentials'

// The joint card of TC5901: frozen and unfrozen again; it ends in the state it started in. Nothing is added to a wallet.
describe('[TC5949] Add to Apple Wallet only for active cards', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5949] Add to Apple Wallet is offered for an active card, not for a frozen one', async function () {
    if (!browser.isIOS) return this.skip()
    await new LoginPage().loginFlow(AUTH)
    await HomeScreenPage.ensureJointAccount()
    await CardManagementPage.verifyAppleWalletOnlyForActiveCardIOS(AUTH.pin)
  })
})
