import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// wdio.conf starts this spec's BrowserStack session in the New York time zone, only when it runs on its own (--spec);
// in a run of several specs the device stays in UTC and the spec skips itself. Read-only.
// VEG individual's latest transactions, as shown by sessions in UTC on 2026-12-12 (TC5699_TC5733). One of them in Recent
// Activity is enough; when newer transactions have pushed all five out, the spec reports a precondition.
const KNOWN = ['2026-12-10T12:34:00Z', '2026-12-07T10:03:00Z', '2026-12-05T12:59:00Z', '2026-12-04T09:31:00Z', '2026-12-03T11:10:00Z']

describe('[TC6024] Transaction dates in another time zone', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))
  before(async function () {
    if (!browser.isIOS) return this.skip()
    const deviceTime = String(await browser.execute('mobile: getDeviceTime', { format: 'YYYY-MM-DD HH:mm Z' }))
    console.log(`[TC6024] device time ${deviceTime}`)
    if (!/-0[45]:00$/.test(deviceTime)) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })
  it('[TC6024] Recent Activity shows transaction times in the device time zone', async function () {
    await home.verifyTransactionTimesInNewYorkIOS(KNOWN)
  })
})
