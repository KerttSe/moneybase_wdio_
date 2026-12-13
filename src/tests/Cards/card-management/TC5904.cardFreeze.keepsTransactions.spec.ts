import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import HomeScreenPage from '../../../pages/HomeScreenPage'
import CardManagementPage from '../../../pages/CardManagementPage'
import { AUTH } from '../../../data/credentials'

// The joint card of TC5901: frozen and unfrozen again; it ends in the state it started in.
describe('[TC5904] Frozen card keeps its transactions', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5904] A frozen card still shows its transactions', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await new LoginPage().loginFlow(AUTH)
    await HomeScreenPage.ensureJointAccount()
    await CardManagementPage.verifyFrozenCardKeepsTransactionsIOS()
  })
})
