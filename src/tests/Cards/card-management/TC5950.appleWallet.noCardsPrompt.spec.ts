import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import page from '../../../pages/WalletPromptPage'

// iOS 2.26, KER's individual account (no cards of its own). No card is created and nothing is added to Apple Wallet.
describe('[TC5950] Apple Wallet prompt without cards', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5950] A user with no cards is asked to create one', async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await page.verifyNoCardsPromptIOS(AUTH.pin)
  })
})
