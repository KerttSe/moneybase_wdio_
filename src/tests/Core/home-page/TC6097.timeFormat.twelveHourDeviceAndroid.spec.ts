import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// wdio.conf starts this spec's BrowserStack session with an en_US device region (12-hour clock). Read-only.
describe('[TC6097] Times with a 12-hour device clock (Android)', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))
  before(async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
  })
  it('[TC6097] Recent Activity times stay in 24-hour form on a 12-hour device', async function () {
    await home.verifyRecentActivityTimes24hAndroid()
  })
})
