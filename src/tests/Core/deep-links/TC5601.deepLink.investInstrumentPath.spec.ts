import { browser } from '@wdio/globals'
import page from '../../../pages/DeepLinkPage'

describe('[TC5601] Web link with an /invest/instrument/ path', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5601] A Moneybase web link with /invest/instrument/ does not open Instrument details', async function () {
    // Android 2.28 QA build; the link is resolved by Android like a tapped link. No login needed.
    if (browser.isIOS) await page.verifyInvestInstrumentWebPathNotOpenedIOS()
    else await page.verifyInvestInstrumentWebPathNotOpenedAndroid()
  })
})
