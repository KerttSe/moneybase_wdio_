import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AppLifecyclePage from '../../../pages/AppLifecyclePage'
import { AUTH } from '../../../data/credentials'

// Android only (iOS has the cold-launch case TC2847). Logs in, force-stops and relaunches; nothing is changed.
describe('Lead [TC6077] Force stop requires login', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  before(function () {
    if (!browser.isAndroid) this.skip()
  })

  it('[TC6077] After a force stop the relaunched app asks for the passcode', async function () {
    await loginPage.loginFlow(AUTH)
    await AppLifecyclePage.verifyForceStopRequiresLoginAndroid()
  })
})
