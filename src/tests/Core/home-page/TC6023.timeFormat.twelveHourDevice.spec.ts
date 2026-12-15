import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// wdio.conf starts this spec's BrowserStack session with an en_US device region (12-hour clock). Read-only.
describe('[TC6023] Times with a 12-hour device clock', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))
  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
  })
  it('[TC6023] Recent Activity times stay in 24-hour form', async function () {
    await home.verifyRecentActivityTimes24hIOS()
  })
})
