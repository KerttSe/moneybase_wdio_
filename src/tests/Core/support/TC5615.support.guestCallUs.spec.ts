import { browser } from '@wdio/globals'
import page from '../../../pages/AppLifecyclePage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5615] Signed-out Call Us', function () {
  it('[TC5615] Call Us in Support on the mobile number screen opens the phone dialer', async function () {
    // Android 2.28 and iOS 2.26, fresh install, no login. The call is never placed.
    if (process.env.BROWSERSTACK !== 'true') return this.skip()
    await page.verifyWelcomeSignInAfterAdvancing()
    if (browser.isIOS) await home.verifyGuestCallUsOpensDialerIOS()
    else await home.verifyGuestCallUsOpensDialerAndroid()
  })
})
