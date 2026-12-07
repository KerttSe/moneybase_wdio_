import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { AUTH } from '../../../data/credentials'

// Read-only (no money moves). LAZ40012 has EUR and USD wallets; the header is switched back to EUR afterwards.
const OTHER_WALLET = process.env.HOME_SWITCH_WALLET || 'USD'

describe('Home header wallet switch [TC5694]', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  before(async function () {
    if (!browser.isIOS) return this.skip() // Android screens are not mapped yet
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  after(async function () {
    if (browser.isIOS && (await home.headerWalletCurrencyIOS().catch(() => 'EUR')) !== 'EUR') {
      await home.switchHeaderWalletIOS('EUR').catch(() => {})
    }
  })

  it('[TC5694] Switches the active wallet from the Home header and back', async function () {
    const start = await home.headerWalletCurrencyIOS()
    const balance = await home.switchHeaderWalletIOS(OTHER_WALLET)
    console.log(`[Home] header wallet ${start} -> ${OTHER_WALLET} (${balance})`)
    if (!/^[-]?[$£€]/.test(balance) || (OTHER_WALLET === 'USD' && !balance.includes('$'))) {
      throw new Error(`TC5694: header balance should be shown in ${OTHER_WALLET}, got "${balance}"`)
    }
    await home.switchHeaderWalletIOS(start || 'EUR')
  })
})
