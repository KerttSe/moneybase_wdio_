import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import attachments from '../../../pages/TransactionAttachmentsPage'

// iOS 2.26: files are added to LAZ's latest Recent Activity transaction from the device's own photos and camera, and
// removed again at the end.
describe('[TC5439] [TC5440] [TC5441] [TC5442] Transaction attachments', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))

  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await attachments.openTransaction()
  })

  after(async () => {
    if (browser.isIOS) await attachments.deleteAll().catch((e: Error) => console.log(`[Attachments] clean-up: ${e.message}`))
  })

  it('[TC5439] A photo from the library is attached to the transaction', async () => {
    await attachments.verifyAttachFromLibrary()
  })

  it('[TC5441] An attached image opens in the preview', async () => {
    await attachments.verifyPreview()
  })

  it('[TC5440] A photo taken with the camera is attached to the transaction', async () => {
    await attachments.verifyAttachFromCamera()
  })

  it('[TC5442] An attached file can be deleted', async () => {
    await attachments.verifyDelete()
  })
})
