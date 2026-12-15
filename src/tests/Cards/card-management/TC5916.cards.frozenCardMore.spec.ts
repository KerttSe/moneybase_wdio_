import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import cards from '../../../pages/CardManagementPage'

// KER business (DON00003) holds a frozen virtual card ·· 7711. Read-only: the More sheet is only read, nothing in it is
// tapped; the login is switched back to its individual account.
describe('[TC5916] Frozen card More menu', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureBusinessAccount(process.env.KER_BUSINESS_CODE || 'DON00003')
  })
  after(async () => { if (browser.isIOS) await home.ensureIndividualAccount().catch(() => {}) })
  it('[TC5916] The frozen card\'s More offers no rename, primary or replace', async function () {
    const { actions, sheet } = await cards.verifyFrozenUnusedVirtualMoreIOS('7711')
    console.log(`[TC5916] More sheet of the frozen card: ${sheet.join(' | ')}`)
    if (actions.length) throw new Error(`TC5916: the frozen card's More still offers ${actions.join(', ')} (iOS)`)
  })
})
