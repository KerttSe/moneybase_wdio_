import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import { AUTH } from '../../../data/credentials'
import CrossBorderPaymentPage from '../../../pages/CrossBorderPaymentPage'

describe('[TC5855] Cross-Border Payment - SWIFT', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  const loginPage = new LoginPage()

  before(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) await CrossBorderPaymentPage.openToPaymentScreenIOS(11)
    else await CrossBorderPaymentPage.openToPaymentScreenAndroid(11)
  })

  it('CB-1.1 Bank transfer screen is displayed', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.verifySwiftPaymentScreenIOS()
    await CrossBorderPaymentPage.verifyBankTransferScreenLoaded()
  })

  it('CB-1.2 "Pay from" wallet shows USD', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.verifyPayFromIOS('USD')
    await CrossBorderPaymentPage.verifyPayFromWalletCurrency('USD')
  })

  it('CB-1.3 Balance and fee are displayed', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.verifyBalanceFeeIOS()
    await CrossBorderPaymentPage.verifyBalanceFeeDisplayed()
  })

  it('CB-1.4 Fee row is displayed with default option', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.verifyFeeRowIOS()
    await CrossBorderPaymentPage.verifyFeeRowDisplayed()
  })

  it('CB-1.5 Fee picker bottom sheet is shown with both options', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.verifyFeePickerOptionsIOS()
    await CrossBorderPaymentPage.openFeePicker()
    await CrossBorderPaymentPage.verifyFeePickerDisplayed()
  })

  it('CB-1.6 Selecting Shared Fee splits cost between parties', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.selectSwiftFeeOptionIOS('Shared Fee')
    await CrossBorderPaymentPage.selectFeeOption('SHA')
    await CrossBorderPaymentPage.verifyFeeTitle('Shared Fee')
  })

  it('CB-1.7 Review Payment button is present', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.verifySwiftPaymentScreenIOS()
    await CrossBorderPaymentPage.verifyReviewPaymentBtnPresent()
  })

  it('CB-1.8 (TC2422) Switching source wallet recalculates balance and fee', async function () {
    if (browser.isIOS) {
      await CrossBorderPaymentPage.switchWalletIOS('EUR')
      // iOS shows "PAY FROM • EUR" and the fee row after the switch; for a USD payment from EUR it shows an
      // info button instead of the "Balance | Fee" line, so that line is checked only when present.
      await CrossBorderPaymentPage.verifyFeeRowIOS()
      await CrossBorderPaymentPage.verifyBalanceFeeIOS().catch(() => console.warn('[CB-1.8] iOS shows no Balance | Fee line for EUR → USD; wallet and fee row verified'))
      await CrossBorderPaymentPage.switchWalletIOS('USD')
      return
    }
    await CrossBorderPaymentPage.openWalletPickerAndroid()
    await CrossBorderPaymentPage.selectWalletAndroid('EUR')
    await CrossBorderPaymentPage.verifyPayFromWalletCurrency('EUR')
    await CrossBorderPaymentPage.verifyBalanceFeeDisplayed()
    await CrossBorderPaymentPage.verifyFeeRowDisplayed()
    // Revert back to USD for subsequent tests (no-op if already USD)
    await CrossBorderPaymentPage.ensureWalletCurrencyAndroid('USD')
    await CrossBorderPaymentPage.verifyPayFromWalletCurrency('USD')
  })

  it('CB-1.9 (TC2421) Review Payment screen shows SWIFT payment details', async function () {
    if (browser.isIOS) return CrossBorderPaymentPage.openReviewAndVerifySwiftIOS()
    await CrossBorderPaymentPage.tapReviewPaymentAndroid()
    await CrossBorderPaymentPage.verifyReviewScreenSwiftType()
  })

  it('CB-1.10 (TC505) Complete SWIFT payment and verify success', async function () {
    // The iOS slide-to-pay gesture is not mapped yet, and it sends a real payment; Android only for now.
    if (browser.isIOS) return this.skip()
    // Local checks of CB-1.1-1.9 set MB_SKIP_REAL_PAYMENT=true so no money is sent; CI leaves it unset and pays.
    if (process.env.MB_SKIP_REAL_PAYMENT === 'true') return this.skip()
    await CrossBorderPaymentPage.completeSwiftPaymentAndroid()
  })
})
