import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import offline from '../../../pages/OfflinePage'

// Android 2.28. Read-only: the BrowserStack network goes to a 4G profile and back to Wi-Fi (reset) while Transactions
// and Cards are opened; the network is reset at the end.
describe('[TC6026] [TC6099] Switching between Wi-Fi and mobile data', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC6026/TC6099] The app keeps working when the network switches between Wi-Fi and mobile data', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await offline.verifyNetworkSwitchKeepsAppWorkingAndroid()
  })
})
