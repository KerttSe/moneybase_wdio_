import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import page from '../../../pages/WalletPromptPage'

// iOS 2.26, LAZ (three active cards). Add to Apple Wallet is never tapped.
describe('[TC5952] Apple Wallet prompt with several cards', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5952] The first login lets a user with several active cards choose one', async function () {
    if (!browser.isIOS) return this.skip()
    await page.verifyChooseCardPromptIOS(AUTH)
  })
})
