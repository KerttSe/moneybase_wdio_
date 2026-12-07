import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// Read-only (no money moves). The account needs EUR and USD wallets; the header is switched back to EUR afterwards.
const OTHER_WALLET = process.env.HOME_SWITCH_WALLET || 'USD'

const currency = () => (browser.isIOS ? home.headerWalletCurrencyIOS() : home.headerWalletCurrencyAndroid())
const switchTo = (c: string) => (browser.isIOS ? home.switchHeaderWalletIOS(c) : home.switchHeaderWalletAndroid(c))

describe('Home header wallet switch [TC5694]', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  after(async function () {
    if ((await currency().catch(() => 'EUR')) !== 'EUR') await switchTo('EUR').catch(() => {})
  })

  it('[TC5694] Switches the active wallet from the Home header and back', async function () {
    const start = await currency()
    const balance = await switchTo(OTHER_WALLET)
    console.log(`[Home] header wallet ${start} -> ${OTHER_WALLET} (${balance})`)
    if (!/^[-]?[$£€]/.test(balance) || (OTHER_WALLET === 'USD' && !balance.includes('$'))) {
      throw new Error(`TC5694: header balance should be shown in ${OTHER_WALLET}, got "${balance}"`)
    }
    await switchTo(start || 'EUR')
  })
})
