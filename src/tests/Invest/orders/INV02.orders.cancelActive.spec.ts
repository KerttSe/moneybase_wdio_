import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import homeScreenPage from '../../../pages/HomeScreenPage'
import OrdersPage from '../../../pages/OrdersPage'
import { AUTH } from '../../../data/credentials'

// Cancels an ACTIVE BMW buy order from Invest > Orders (MUM40001). Also clears an order that a failed
// orders.regression run left ACTIVE. Skips when no ACTIVE order is listed, so it is not a pass by itself.
describe('[INV02] Orders: cancel an active order', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  const loginPage = new LoginPage()
  const orders = new OrdersPage()

  before(async function () {
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await homeScreenPage.ensureIndividualAccount()
    await homeScreenPage.waitForHomeLoaded()
  })

  it('cancels the ACTIVE BMW order and shows it CANCELLED', async function () {
    // Android: the order details have their own cancel flow inside orders.regression; not wired here yet.
    if (!browser.isIOS) return this.skip()
    const cancelled = await orders.cancelActiveOrderIOS('BMW')
    if (!cancelled) {
      console.log('[orders.cancelActive] no ACTIVE order listed; nothing to cancel')
      this.skip()
    }
  })
})
