import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import cards from '../../../pages/CardManagementPage'

// Android 2.28 only: on iOS 2.26 Rename Card opens nothing (finding). The name is edited inline and saved with Enter;
// every check puts the card's original friendly name back. TC5914 (empty name) is a finding: the card becomes
// "NEW MONEYBASE CARD".
describe('[TC5912] [TC5913] Rename card', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 900000))
  before(async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })
  it('[TC5912] A new friendly name is saved and shown on the card', async function () {
    await cards.verifyRenameCardAndroid()
  })
  it('[TC5913] The card name keeps at most 60 characters', async function () {
    await cards.verifyCardNameLimitAndroid(60)
  })
})
