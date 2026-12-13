import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import TransactionsPage from '../../../pages/TransactionsPage'

// Read-only: opens and closes the Upload Files action list on a Recent Activity transaction; nothing is uploaded.
describe('[TC5683] Action list picker opens and closes', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5683] Upload Files opens its action list and a tap outside closes it', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await new TransactionsPage().verifyUploadFilesActionListIOS()
  })
})
