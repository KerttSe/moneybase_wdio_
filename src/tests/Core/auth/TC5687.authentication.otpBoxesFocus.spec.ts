import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'

// Types 1-2 digits on the login SMS code screen and one Delete; no code is submitted, the login stays unfinished.
describe('[TC5687] SMS code boxes follow typing', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5687] Each digit fills the next box and Delete clears the last one', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.verifyOtpBoxesFollowTypingIOS(AUTH)
  })
})
