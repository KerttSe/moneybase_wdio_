import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import push from '../../../pages/PushPermissionPage'

// iOS 2.26. Only in a run of this one spec: wdio.conf (systemPrompts) then leaves the iOS prompts to the spec.
describe('[TC6006] Notifications prompt: Allow', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC6006] The first login asks for notifications and Allow switches them on', async function () {
    if (!browser.isIOS || process.env.WDIO_IOS_SYSTEM_PROMPTS !== 'true') return this.skip()
    await push.verifyAllow(AUTH)
  })
})
