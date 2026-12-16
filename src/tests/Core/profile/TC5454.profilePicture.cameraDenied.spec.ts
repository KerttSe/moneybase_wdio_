import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import picture from '../../../pages/ProfilePicturePage'

// iOS 2.26. Only in a run of this one spec: wdio.conf (systemPrompts) then leaves the iOS prompts to the spec.
describe('[TC5454] Profile picture without camera access', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5454] With the camera refused, no picture is taken and the profile picture stays', async function () {
    if (!browser.isIOS || process.env.WDIO_IOS_SYSTEM_PROMPTS !== 'true') return this.skip()
    await loginPage.loginFlow(AUTH)
    await picture.open()
    await picture.verifyCameraDeniedIOS()
  })
})
