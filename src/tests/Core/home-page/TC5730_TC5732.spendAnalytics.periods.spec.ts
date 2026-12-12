import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import spend from '../../../pages/SpendAnalyticsPage'
import { AUTH } from '../../../data/credentials'

// Android 2.28 (Analytics ids) and iOS 2.26. Read-only: only Analytics periods are browsed.
describe('[TC5730] [TC5732] [TC5730/TC5732] Spend Analytics periods', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('[TC5730] Swiping the chart moves to the previous period', async function () {
    // iOS 2.26: the Analytics chart is a single page (no horizontal scroll), so swiping cannot change the period.
    if (browser.isIOS) return this.skip()
    await spend.verifySwipeMovesToPreviousPeriodAndroid()
  })

  it('[TC5732] A period without spending shows No transactions', async function () {
    if (browser.isIOS) await spend.verifyEmptyPeriodShowsNoTransactionsIOS()
    else await spend.verifyEmptyPeriodShowsNoTransactionsAndroid()
  })
})
