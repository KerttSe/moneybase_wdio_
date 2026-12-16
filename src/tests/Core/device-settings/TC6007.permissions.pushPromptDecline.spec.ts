import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import push from '../../../pages/PushPermissionPage'

// iOS 2.26. Only in a run of this one spec: wdio.conf (systemPrompts) then leaves the iOS prompts to the spec.
describe('[TC6007] Notifications prompt: Don\'t Allow', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC6007] Don\'t Allow leads on to Home and a later start does not ask again', async function () {
    if (!browser.isIOS || process.env.WDIO_IOS_SYSTEM_PROMPTS !== 'true') return this.skip()
    await push.verifyDecline(AUTH)
  })
})
