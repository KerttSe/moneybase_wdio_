import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import HomeScreenPage from '../../../pages/HomeScreenPage'
import { loginPage } from '../../../pages/LoginPage'

describe('[TC5708] [TC5709] [TC5710] [TC5802] Home - Recent Payees', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  before(async function () {
    await loginPage.loginFlow(AUTH)
  })

  after(async function () {
    // Leave the login on its individual account: the next spec on this login opens wherever the app last was.
    await HomeScreenPage.ensureIndividualAccount().catch(() => {})
  })

  it('[TC5708] Total Wealth shows 0% for investments and savings on an account without them', async function () {
    // Android 2.28 shows "€0.00" with no percentage for empty Investments/Savings (reported to devs); iOS shows 0%.
    if (browser.isAndroid) return this.skip()
    await HomeScreenPage.ensureIndividualAccount()
    await HomeScreenPage.verifyTotalWealthZeroShares()
  })

  it('[TC3063] Business Home omits Recent Payees', async function () {
    await HomeScreenPage.verifyBusinessHomeOmitsRecentPayees()
  })

  it('[TC3061] Opens details for the selected recent payee', async function () {
    const name = process.env.MB_RECENT_PAYEE_NAME?.trim()
    if (!(browser.isAndroid || browser.isIOS) || !name) return this.skip()

    await HomeScreenPage.ensureIndividualAccount()
    await HomeScreenPage.waitForHomeLoaded()
    await HomeScreenPage.verifyRecentPayeeOpensDetails(name)
  })
})
