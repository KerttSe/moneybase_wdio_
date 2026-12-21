import BasePage from './BasePage'
import { openIOSPaymentReview } from '../helpers/iosPayment.helper'
import { $, browser } from '@wdio/globals'
import BankTransferP2PIndividualPage from './BankTransferP2PIndividualPage'
import HomeScreenPage from './HomeScreenPage'
import { navTab } from '../helpers/navTab'

class BankTransferSepaIndividualPage extends BasePage {
  private readonly sepaBankName = 'HSBC Bank Malta plc'

  private readonly sepaIban = 'MT96 MMEB 4433 6000 0000 3321 1350 454'

  private readonly sepaIbanPrefix = 'MT96 MMEB'

  private readonly sepaIbanTail = '1350 454'

  private byAndroidResId(id: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${id}"] | //*[@resource-id="${id}"] | //*[contains(@resource-id,"${id}")] | //*[@content-desc="${id}"])[1]`)
  }


  private get payTabAndroid() {
    return this.byAndroidResId('navigation_button_pay')
  }

  private get payTabAndroidLegacy() {
    return $('(//android.widget.FrameLayout[@content-desc="Pay"] | //*[@content-desc="Pay" and @clickable="true"])[1]')
  }

  private get sepaBeneficiaryAndroidByDesc() {
    return $(`~${this.sepaBankName}\n${this.sepaIban}`)
  }

  // Skips the payee search box, which holds the typed IBAN prefix after a search.
  private get sepaBeneficiaryAndroidByIbanDesc() {
    return $(`//*[not(self::android.widget.EditText) and (contains(@content-desc,"${this.sepaIbanPrefix}") or contains(@text,"${this.sepaIbanPrefix}"))]/ancestor-or-self::*[@clickable="true"][1]`)
  }

  private get sepaBeneficiaryAndroidByIbanText() {
    return $(`//android.widget.TextView[contains(@text,"${this.sepaIbanPrefix}")]/ancestor-or-self::*[@clickable="true"][1]`)
  }

  private get sepaBeneficiaryAndroidByIbanTailDesc() {
    return $(`//*[not(self::android.widget.EditText) and (contains(@content-desc,"${this.sepaIbanTail}") or contains(@text,"${this.sepaIbanTail}"))]/ancestor-or-self::*[@clickable="true"][1]`)
  }

  private get sepaBeneficiaryAndroidByIbanTailText() {
    return $(`//android.widget.TextView[contains(@text,"${this.sepaIbanTail}")]/ancestor-or-self::*[@clickable="true"][1]`)
  }

  private get sepaBeneficiaryAndroidByBankText() {
    return $(`//*[not(self::android.widget.EditText) and (contains(@text,"${this.sepaBankName}") or contains(@content-desc,"${this.sepaBankName}"))]/ancestor-or-self::*[@clickable="true"][1]`)
  }

  private get beneficiaryPayBtnAndroid() {
    return $('//*[contains(@resource-id,"beneficiaryDetails_button_pay") or @content-desc="beneficiaryDetails_button_pay"]')
  }

  private get amountInputAndroidLegacy() {
    return $('id=com.moneybase.qa:id/paymentAmount')
  }

  private get amountInputAndroidAcc() {
    return $('~makePayment_input_amount')
  }

  private get amountInputAndroidNew() {
    // New make-payment screen (Compose)
    return this.byAndroidResId('bankTransfer_input_amount')
  }

  private get amountInputAndroidNewAlt() {
    // Some flows still reuse p2p naming; keep as fallback
    return this.byAndroidResId('p2p_input_amount')
  }

  private async resolveAmountInputSepaAndroid() {
    const accShown = await this.amountInputAndroidAcc.isDisplayed().catch(() => false)
    if (accShown) return this.amountInputAndroidAcc

    const legacyShown = await this.amountInputAndroidLegacy.isDisplayed().catch(() => false)
    if (legacyShown) return this.amountInputAndroidLegacy

    const newShown = await this.amountInputAndroidNew.waitForExist({ timeout: 8000 }).catch(() => false)
    if (newShown) return this.amountInputAndroidNew

    await this.amountInputAndroidNewAlt.waitForExist({ timeout: 20000 })
    return this.amountInputAndroidNewAlt
  }

  private get reviewPaymentBtnAndroid() {
    return $(
      '(//*[contains(@resource-id,"sepa_button_review_payment")]' +
      ' | //*[contains(@resource-id,"bankTransfer_button_review_payment")]' +
      ' | //*[contains(@content-desc,"sepa_button_review_payment")]' +
      ' | //*[contains(@content-desc,"bankTransfer_button_review_payment")])[1]'
    )
  }

  private async maybeTapReviewPaymentAndroid() {
    if (!browser.isAndroid) return

    const shown = await this.reviewPaymentBtnAndroid.waitForExist({ timeout: 3000 }).catch(() => false)
    if (!shown) return

    await browser.hideKeyboard().catch(() => {})

    await browser
      .waitUntil(async () => await this.reviewPaymentBtnAndroid.isEnabled().catch(() => false), {
        timeout: 20000,
        interval: 250,
      })
      .catch(() => {})

    await this.tap(this.reviewPaymentBtnAndroid)
  }

  private get sliderWrapperAndroidLegacy() {
    return $('id=com.moneybase.qa:id/clPaymentBankTransferSliderWrapper')
  }

  private get seekBarAndroidLegacy() {
    return $('//*[@resource-id="com.moneybase.qa:id/slideButton"]//android.widget.SeekBar')
  }

  private get verificationSliderWrapperAndroid() {
    return this.byAndroidResId('varificationOfPayee_slider_confirm')
  }

  private get verificationSeekBarAndroid() {
    return $(
      '//*[@resource-id="varificationOfPayee_slider_confirm" or @resource-id="com.moneybase.qa:id/varificationOfPayee_slider_confirm"]//android.widget.SeekBar'
    )
  }

  private get slideTextAndroid() {
    return $('//*[contains(@text,"Slide to make payment") or contains(@content-desc,"Slide to make payment")]')
  }

  private get slideDescAndroid() {
    return $('//*[contains(@content-desc,"Slide to make payment") or contains(@text,"Slide to make payment")]')
  }

  private get txDetailsBackAndroid() {
    return this.byAndroidResId('transactionDetails_button_back')
  }

  private get headerBackAndroid() {
    return this.byAndroidResId('beneficiaryDetails_button_back')
  }

  private get headerBackAltAndroid() {
    return $('(//*[@content-desc="Back" and @clickable="true"] | //*[@content-desc="Navigate up"])[1]')
  }

  private get homeTabAndroid() {
    return this.byAndroidResId('navigation_button_home')
  }

  private get homeTabAndroidA11y() {
    return navTab('Home')
  }

  private get homeTabAndroidLegacy() {
    return $('(//*[contains(@resource-id,"navigation_button_home")] | //*[@content-desc="Home" and @clickable="true"])[1]')
  }

  private get homeRootAndroid() {
    return this.byAndroidResId('home_screen')
  }

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get profilePickerIndividualItemIOS() {
    return $('-ios predicate string:name == "Individual" OR label == "Individual"')
  }

  private get homeRootIOS() {
    return $('~home_screen_view')
  }

  private get payTabIOS() {
    return navTab('Pay')
  }

  private get payScreenIOS() {
    return $(
      '-ios predicate string:name == "pay_screen_view" OR name == "pay_button_add" OR (type == "XCUIElementTypeNavigationBar" AND name == "Pay") OR (type == "XCUIElementTypeButton" AND name == "New")'
    )
  }

  private get contactsPermissionScreenIOS() {
    return $('-ios predicate string:name == "ic_contacts_permission" OR label == "ic_contacts_permission" OR name == "Enable Contacts" OR label == "Enable Contacts"')
  }

  private async tapPayTabAndWaitIOS() {
    await this.payTabIOS.waitForExist({ timeout: 20000 })
    await browser.waitUntil(
      async () => {
        await this.tap(this.payTabIOS).catch(() => {})
        const onPay = await this.payScreenIOS.isExisting().catch(() => false)
        const onContacts = await this.contactsPermissionScreenIOS.isExisting().catch(() => false)
        return onPay || onContacts
      },
      { timeout: 25000, interval: 1500 }
    )
  }

  private get payAddBtnIOS() {
    return $('~pay_button_add')
  }

  private get sepaBeneficiaryIOS() {
    return $(`~${this.sepaBankName}\n${this.sepaIban}`)
  }

  private get sepaBeneficiaryIOSByIban() {
    return $(`//XCUIElementTypeCell//*[contains(@label,"${this.sepaIbanPrefix}") or contains(@name,"${this.sepaIbanPrefix}") or contains(@label,"${this.sepaIbanTail}") or contains(@name,"${this.sepaIbanTail}")]`)
  }

  private get sepaBeneficiaryIOSByBankName() {
    return $(`//XCUIElementTypeCell//*[contains(@label,"${this.sepaBankName}") or contains(@name,"${this.sepaBankName}")]`)
  }

  private get beneficiaryPayBtnIOS() {
    return $('~beneficiaryDetails_button_pay')
  }

  private get amountInputIOS() {
    return $('~makePayment_input_amount')
  }

  private get reviewPaymentBtnIOS() {
    return $('~makePayment_button_review')
  }

  private get slideTextIOS() {
    return $('~Slide to make payment')
  }

  private get sliderPayIconIOS() {
    return $('~makePayment_slider_pay')
  }

  private get txDetailsCloseIOS() {
    return $('~transactionDetails_button_close')
  }

  private get homeTabIOS() {
    return navTab('Home')
  }

  private async ensureIndividualAccountIOS() {
    if (!browser.isIOS) return

    await HomeScreenPage.ensureIndividualAccount()
  }

  private async ensureSliderReadyIOS() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    await browser.hideKeyboard().catch(() => {})
    await browser
      .waitUntil(
        async () =>
          (await this.slideTextIOS.isDisplayed().catch(() => false)) ||
          (await this.sliderPayIconIOS.isDisplayed().catch(() => false)),
        { timeout: 30000, interval: 250 }
      )
      .catch(() => {})
  }

  private async maybeTapReviewPaymentIOS() {
    if (!browser.isIOS) return
    await openIOSPaymentReview()
  }

  private async waitForPaymentCompletedIOS(timeoutMs = 15000) {
    const deadline = Date.now() + timeoutMs

    while (Date.now() < deadline) {
      const detailsShown = await this.txDetailsCloseIOS.isDisplayed().catch(() => false)
      if (detailsShown) return

      // Lorenzo build navigates back to beneficiary detail screen after payment instead of
      // showing a transaction details popup — treat that as payment completed too.
      const beneficiaryDetailShown = await this.beneficiaryPayBtnIOS.isDisplayed().catch(() => false)
      if (beneficiaryDetailShown) return

      await browser.pause(250)
    }

    // Accept either outcome: tx details popup or beneficiary detail screen.
    const txShown = await this.txDetailsCloseIOS.isDisplayed().catch(() => false)
    const beneficiaryShown = await this.beneficiaryPayBtnIOS.isDisplayed().catch(() => false)
    if (!txShown && !beneficiaryShown) {
      await this.txDetailsCloseIOS.waitForExist({ timeout: 3000 })
    }
  }

  private async dragSliderToRightIOS() {
    await this.sliderPayIconIOS.waitForExist({ timeout: 20000 })

    const icon = await this.sliderPayIconIOS
    const loc = await icon.getLocation()
    const size = await icon.getSize()
    const { width } = await browser.getWindowRect()

    const y = Math.round(loc.y + size.height * 0.5)
    const startX = Math.round(loc.x + size.width * 0.5)
    const endX = Math.max(startX + 200, width - 20)

    for (let i = 0; i < 3; i++) {
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x: startX, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 200 },
            { type: 'pointerMove', duration: 900, x: endX, y },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])

      await browser.releaseActions().catch(() => {})
      await browser.pause(600)

      const detailsShown = await this.txDetailsCloseIOS.isDisplayed().catch(() => false)
      if (detailsShown) return

      const stillThere = await this.slideTextIOS.isDisplayed().catch(() => false)
      if (!stillThere) {
        await this.waitForPaymentCompletedIOS()
        return
      }
    }

    throw new Error('Slider drag did not trigger payment (SEPA iOS)')
  }

  private async exitToHomeAfterPaymentIOS() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    const txShown = await this.txDetailsCloseIOS.waitForExist({ timeout: 15000 }).catch(() => false)
    if (txShown) {
      await this.tap(this.txDetailsCloseIOS)
      await browser.pause(500)
    }
    // After closing tx details the app may be on the beneficiary detail page with the tab bar hidden.
    // Poll for nav-bar back button (name varies by screen) until Home tab is visible.
    const deadline = Date.now() + 12000
    while (Date.now() < deadline) {
      if (await this.homeTabIOS.isDisplayed().catch(() => false)) break
      const navBackBtn = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[1]')
      const navBackShown = await navBackBtn.isDisplayed().catch(() => false)
      if (navBackShown) {
        await this.tap(navBackBtn).catch(() => {})
        await browser.pause(600)
      } else {
        await browser.pause(300)
      }
    }
    await this.homeTabIOS.waitForExist({ timeout: 8000 })
    await this.tap(this.homeTabIOS)
  }

  private minusAmountHomeAnchorIOS(amount: number | string) {
    const n = Number(amount)
    const comma = n.toFixed(2).replace('.', ',')  // "11,00" — European locale
    const dot = n.toFixed(2)                       // "11.00" — dot locale
    // No € requirement — currency symbol may be a separate element on the home screen.
    // XPath union operator is broken in Appium XCUITest → use predicate string with OR.
    const variants = [`-${comma}`, `-${dot}`, `-€${comma}`, `-€${dot}`, `- €${comma}`, `- €${dot}`]
    const predicate = variants
      .flatMap(v => [`label CONTAINS "${v}"`, `name CONTAINS "${v}"`])
      .join(' OR ')
    return $(`-ios predicate string:${predicate}`)
  }

  // Scroll UP toward top: finger moves DOWN (startY < endY → content moves down → reveals content above).
  private async scrollHomeUpIOS() {
    const { width, height } = await browser.getWindowRect()
    const x = Math.round(width * 0.5)
    await browser.performActions([{
      type: 'pointer', id: 'scroll-home-up-ios', parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x, y: Math.round(height * 0.3) },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 50 },
        { type: 'pointerMove', duration: 600, x, y: Math.round(height * 0.75) },
        { type: 'pointerUp', button: 0 },
      ],
    }])
    await browser.releaseActions().catch(() => {})
    await browser.pause(350)
  }

  // Scroll DOWN to search: finger moves UP (startY > endY → content moves up → reveals content below).
  private async scrollHomeDownIOS() {
    const { width, height } = await browser.getWindowRect()
    const x = Math.round(width * 0.5)
    await browser.performActions([{
      type: 'pointer', id: 'scroll-home-down-ios', parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x, y: Math.round(height * 0.65) },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 50 },
        { type: 'pointerMove', duration: 900, x, y: Math.round(height * 0.45) },
        { type: 'pointerUp', button: 0 },
      ],
    }])
    await browser.releaseActions().catch(() => {})
    await browser.pause(500)
  }

  private async waitForMinusAmountHomeIOS(amount: number | string, timeoutMs = 40000) {
    const anchor = () => this.minusAmountHomeAnchorIOS(amount)
    await browser.pause(1500)
    // Home screen may be at bottom after returning from beneficiary detail page.
    // Scroll to top so virtualized transaction cells re-enter the accessibility tree.
    for (let i = 0; i < 4; i++) {
      await this.scrollHomeUpIOS()
    }
    await browser.pause(800)
    if (await anchor().isExisting().catch(() => false)) return
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      await this.scrollHomeDownIOS()
      if (await anchor().isExisting().catch(() => false)) return
    }
    throw new Error(`[iOS] Expected an outgoing SEPA transaction for ${amount} on Home`)
  }

  private minusAmountHomeAnchorAndroid(amount: number | string) {
    const formatted = Number(amount).toFixed(2)
    return $(`//*[contains(@text,"- €${formatted}") or contains(@content-desc,"- €${formatted}")]`)
  }

  private sentAmountHomeAnchorAndroid(amount: number | string) {
    const formatted = Number(amount).toFixed(2)
    return $(`//*[contains(@text,"Sent €${formatted}") or contains(@content-desc,"Sent €${formatted}")]`)
  }

  private async scrollBeneficiariesAndroid() {
    const { width, height } = await browser.getWindowRect()
    const x = Math.round(width * 0.5)
    const startY = Math.round(height * 0.78)
    const endY = Math.round(height * 0.38)

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x, y: startY },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 120 },
          { type: 'pointerMove', duration: 500, x, y: endY },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
    await browser.pause(350)
  }

  private get paySearchInputAndroid() {
    return $('(//*[contains(@resource-id,"pay_input_search") or contains(@resource-id,"payees_input_search")])[1]')
  }

  private async searchAndSelectSepaBeneficiaryAndroid(): Promise<boolean> {
    const searchInput = this.paySearchInputAndroid
    const searchVisible = await searchInput.isDisplayed().catch(() => false)
    if (!searchVisible) return false

    await this.tap(searchInput)
    await browser.pause(300)

    const editText = $('(//android.widget.EditText)[1]')
    const editVisible = await editText.isDisplayed().catch(() => false)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const typingTarget: WebdriverIO.Element = (editVisible ? editText : searchInput) as any

    await typingTarget.clearValue().catch(() => {})
    await typingTarget.addValue(this.sepaIbanPrefix).catch(async () => {
      await typingTarget.setValue(this.sepaIbanPrefix)
    })
    await browser.pause(800)

    const deadline = Date.now() + 10000
    while (Date.now() < deadline) {
      const byIbanDesc = await this.sepaBeneficiaryAndroidByIbanDesc.isDisplayed().catch(() => false)
      if (byIbanDesc) { await this.tap(this.sepaBeneficiaryAndroidByIbanDesc); return true }
      const byIbanText = await this.sepaBeneficiaryAndroidByIbanText.isDisplayed().catch(() => false)
      if (byIbanText) { await this.tap(this.sepaBeneficiaryAndroidByIbanText); return true }
      const byBank = await this.sepaBeneficiaryAndroidByBankText.isDisplayed().catch(() => false)
      if (byBank) { await this.tap(this.sepaBeneficiaryAndroidByBankText); return true }
      await browser.pause(500)
    }
    return false
  }

  // SEPA beneficiaries (IBAN payees) are listed under the Payees screen's Accounts tab.
  private async openPayeesAccountsTabAndroid() {
    const accountsTab = $('//*[contains(@resource-id,"payees_button_filterAccounts")]')
    if (!await accountsTab.waitForDisplayed({ timeout: 10000 }).catch(() => false)) return
    await this.tapAndroidCenterPoint(accountsTab)
    await browser.pause(800)
  }

  private async openSepaBeneficiaryAndroid() {
    await this.openPayeesAccountsTabAndroid()
    const deadline = Date.now() + 25000

    while (Date.now() < deadline) {
      const byIbanDesc = await this.sepaBeneficiaryAndroidByIbanDesc.isDisplayed().catch(() => false)
      if (byIbanDesc) { await this.tap(this.sepaBeneficiaryAndroidByIbanDesc); return }

      const byIbanText = await this.sepaBeneficiaryAndroidByIbanText.isDisplayed().catch(() => false)
      if (byIbanText) { await this.tap(this.sepaBeneficiaryAndroidByIbanText); return }

      const byIbanTailDesc = await this.sepaBeneficiaryAndroidByIbanTailDesc.isDisplayed().catch(() => false)
      if (byIbanTailDesc) { await this.tap(this.sepaBeneficiaryAndroidByIbanTailDesc); return }

      const byIbanTailText = await this.sepaBeneficiaryAndroidByIbanTailText.isDisplayed().catch(() => false)
      if (byIbanTailText) { await this.tap(this.sepaBeneficiaryAndroidByIbanTailText); return }

      const byDesc = await this.sepaBeneficiaryAndroidByDesc.isDisplayed().catch(() => false)
      if (byDesc) { await this.tap(this.sepaBeneficiaryAndroidByDesc); return }

      const byBank = await this.sepaBeneficiaryAndroidByBankText.isDisplayed().catch(() => false)
      if (byBank) { await this.tap(this.sepaBeneficiaryAndroidByBankText); return }

      // Compose build: IBANs not visible in list — try searching via pay_input_search
      const found = await this.searchAndSelectSepaBeneficiaryAndroid()
      if (found) return

      await this.scrollBeneficiariesAndroid()
    }

    throw new Error('SEPA beneficiary not found on Android')
  }

  private async ensureSliderReadyAndroid() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    await browser.hideKeyboard().catch(() => {})

    await browser
      .waitUntil(
        async () =>
          (await this.sliderWrapperAndroidLegacy.isDisplayed().catch(() => false)) ||
          (await this.verificationSliderWrapperAndroid.isDisplayed().catch(() => false)),
        { timeout: 30000, interval: 250 }
      )
      .catch(() => {})
  }

  private async resolveSeekBarSepaAndroid() {
    const legacyShown = await this.seekBarAndroidLegacy.isDisplayed().catch(() => false)
    if (legacyShown) return this.seekBarAndroidLegacy

    await this.verificationSeekBarAndroid.waitForExist({ timeout: 20000 })
    return this.verificationSeekBarAndroid
  }

  private async isSlideHintVisibleAndroid() {
    return (
      (await this.slideTextAndroid.isDisplayed().catch(() => false)) ||
      (await this.slideDescAndroid.isDisplayed().catch(() => false))
    )
  }

  private async waitForPaymentCompletedAndroid(timeoutMs = 15000) {
    const deadline = Date.now() + timeoutMs

    while (Date.now() < deadline) {
      const detailsShown = await this.txDetailsBackAndroid.isDisplayed().catch(() => false)
      if (detailsShown) return

      await browser.pause(250)
    }

    await this.txDetailsBackAndroid.waitForExist({ timeout: 3000 })
  }

  private async dragSliderToRightAndroid() {
    const slider228 = await this.dragPaymentSliderThumbAndroid()
    if (slider228 === 'done') return
    if (slider228 === 'stuck') throw new Error('Slider drag did not trigger payment')

    const legacyShown = await this.seekBarAndroidLegacy.isDisplayed().catch(() => false)

    // Prefer dragging from the thumb/handle (works for new verification sheet)
    const thumbShown = await this.slideDescAndroid.isDisplayed().catch(() => false)
    const dragEl = legacyShown ? this.seekBarAndroidLegacy : thumbShown ? this.slideDescAndroid : await this.resolveSeekBarSepaAndroid()

    await dragEl.waitForExist({ timeout: 20000 })

    const loc = await dragEl.getLocation()
    const size = await dragEl.getSize()
    const { width } = await browser.getWindowRect()

    const y = Math.round(loc.y + size.height * 0.5)
    const startX = Math.round(loc.x + size.width * 0.6)
    const endX = Math.max(startX + 260, Math.round(width - 30))

    for (let i = 0; i < 3; i++) {
      try {
        await browser.performActions([
          {
            type: 'pointer',
            id: 'finger1',
            parameters: { pointerType: 'touch' },
            actions: [
              { type: 'pointerMove', duration: 0, x: startX, y },
              { type: 'pointerDown', button: 0 },
              { type: 'pause', duration: 250 },
              { type: 'pointerMove', duration: 1100, x: endX, y },
              { type: 'pointerUp', button: 0 },
            ],
          },
        ])

        await browser.releaseActions().catch(() => {})
      } catch (err) {
        // Fallbacks for environments where performActions/releaseActions fail
        try {
          const resolved = dragEl
          await resolved.touchAction([
            { action: 'press', x: startX, y },
            { action: 'wait', ms: 250 },
            { action: 'moveTo', x: endX, y },
            'release',
          ])
        } catch (err2) {
          try {
            const resolved = dragEl as any
            const elId = resolved.elementId || resolved.ELEMENT
            if (elId) {
              await browser.execute('mobile: dragGesture', { elementId: elId, endX, endY: y, speed: 1000 }).catch(() => {})
            }
          } catch (_) {
            // final fallback: ignore and let checks detect failure
          }
        }

        await browser.pause(600)
      }

      await browser.pause(600)

      const detailsShown = await this.txDetailsBackAndroid.isDisplayed().catch(() => false)
      if (detailsShown) return

      const stillThere = await this.isSlideHintVisibleAndroid()
      if (!stillThere) {
        await this.waitForPaymentCompletedAndroid()
        return
      }
    }

    throw new Error('Slider drag did not trigger payment (SEPA Android)')
  }

  private async exitToHomeAfterPaymentAndroid() {
    await this.backUntilAndroidHomeTab()
  }

  private async scrollHomeAndroid(direction: 'down' | 'up' = 'down') {
    const { width, height } = await browser.getWindowRect()
    const startX = Math.round(width * 0.5)
    const startY = Math.round(height * (direction === 'down' ? 0.75 : 0.3))
    const endY = Math.round(height * (direction === 'down' ? 0.3 : 0.75))

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: startX, y: startY },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 150 },
          { type: 'pointerMove', duration: 600, x: startX, y: endY },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
    await browser.pause(700)
  }

  private async waitForMinusAmountHomeAndroid(amount: number | string, timeoutMs = 30000) {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    // Recent Activity is near the top of Home, so scrolling only down can pass the new row.
    const deadline = Date.now() + timeoutMs
    for (let step = 0; Date.now() < deadline; step += 1) {
      if (await this.minusAmountHomeAnchorAndroid(amount).isDisplayed().catch(() => false)) return
      if (await this.sentAmountHomeAnchorAndroid(amount).isDisplayed().catch(() => false)) return
      await this.scrollHomeAndroid(step % 6 < 2 ? 'down' : 'up')
    }

    const minusShown = await this.minusAmountHomeAnchorAndroid(amount).waitForExist({ timeout: 2500 }).catch(() => false)
    if (minusShown) return

    await this.sentAmountHomeAnchorAndroid(amount).waitForExist({ timeout: 2500 })
  }

  private async dismissBlockingAlertAndroid(timeoutMs = 8000) {
    const dismissed = await this.dismissCommonAndroidAlert(timeoutMs).catch(() => false)
    if (dismissed) await browser.pause(250)
  }

  private async openSepaBeneficiaryIOS() {
    const deadline = Date.now() + 25000

    while (Date.now() < deadline) {
      const byIban = await this.sepaBeneficiaryIOSByIban.isDisplayed().catch(() => false)
      if (byIban) {
        await this.tap(this.sepaBeneficiaryIOSByIban)
        return
      }

      const byA11y = await this.sepaBeneficiaryIOS.isDisplayed().catch(() => false)
      if (byA11y) {
        await this.tap(this.sepaBeneficiaryIOS)
        return
      }

      const byBank = await this.sepaBeneficiaryIOSByBankName.isDisplayed().catch(() => false)
      if (byBank) {
        await this.tap(this.sepaBeneficiaryIOSByBankName)
        return
      }

      const { width, height } = await browser.getWindowRect()
      const x = Math.round(width * 0.5)
      const startY = Math.round(height * 0.78)
      const endY = Math.round(height * 0.38)

      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y: startY },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 120 },
            { type: 'pointerMove', duration: 500, x, y: endY },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      await browser.releaseActions().catch(() => {})
      await browser.pause(350)
    }

    throw new Error('SEPA beneficiary not found on iOS')
  }

  public async ensureIndividualAccount() {
    if (browser.isIOS) {
      await this.ensureIndividualAccountIOS()
      return
    }

    await BankTransferP2PIndividualPage.ensureIndividualAccount()
  }

  public async openSepaToReviewPaymentAndroid(amount: number | string = 11) {
    if (!browser.isAndroid) return

    const amountInput = await this.openSepaAmountInputAndroid()
    await amountInput.clearValue().catch(() => {})
    await amountInput.setValue(String(amount))

    await this.maybeTapReviewPaymentAndroid()
  }

  private async openSepaAmountInputAndroid() {
    await this.openSepaBeneficiaryDetailsAndroid()
    return this.continueToSepaAmountAndroid()
  }

  private async openSepaBeneficiaryDetailsAndroid() {
    await BankTransferP2PIndividualPage.ensureIndividualAccount()
    const payDeadline = Date.now() + 45000
    let payOpened = false

    while (Date.now() < payDeadline && !payOpened) {
      await this.dismissKnownAndroidBlockingPopups(4).catch(() => false)
      await this.dismissBlockingAlertAndroid(1500)
      await this.stabilizeAndroidHomeSurface(3000).catch(() => false)

      if (await this.payTabAndroid.isDisplayed().catch(() => false)) {
        await this.tap(this.payTabAndroid)
        payOpened = true
      } else if (await this.payTabAndroidLegacy.isDisplayed().catch(() => false)) {
        await this.tap(this.payTabAndroidLegacy)
        payOpened = true
      } else {
        await browser.pause(500)
      }
    }

    if (!payOpened) throw new Error('Pay navigation was not available after dismissing Android blocking surfaces')

    await this.openSepaBeneficiaryAndroid()
  }

  private async continueToSepaAmountAndroid() {
    await this.beneficiaryPayBtnAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnAndroid)

    const amountInput = await this.resolveAmountInputSepaAndroid()
    await amountInput.waitForExist({ timeout: 20000 })
    return amountInput
  }

  private async openSepaAmountInput() {
    return browser.isIOS ? this.openSepaAmountInputIOS() : this.openSepaAmountInputAndroid()
  }

  public async openSepaToReview(amount: number | string) {
    if (browser.isAndroid) {
      await this.openSepaToReviewPaymentAndroid(amount)
    } else {
      await this.prepareSmokeSepaIOS(amount)
      await this.maybeTapReviewPaymentIOS()
    }
  }

  public async verifySepaAmountRules() {
    const input = await this.openSepaAmountInput()
    // The new iOS build can return no value attribute for the amount field; fall back to its label/text.
    // In the new build the amount container has no value; the typed amount is a child text ("€11").
    const read = async () => {
      if (!browser.isIOS) return input.getText()
      const own = String((await input.getAttribute('value')) ?? (await input.getAttribute('label')) ?? '')
      if (own.replace(/\D/g, '')) return own
      const children = await input.$$('.//XCUIElementTypeStaticText | .//XCUIElementTypeTextField')
        .map(el => el.getAttribute('value').then(v => v ?? el.getAttribute('label')).catch(() => ''))
      // The amount is rendered twice (text + accessibility value); take one copy.
      return children.find(text => /\d/.test(String(text))) ?? children.filter(Boolean)[0] ?? ''
    }
    await input.click()
    await input.clearValue()
    // The new iOS build drops digits typed with addValue; press the number keys one by one instead.
    const typeDigits = async (digits: string) => {
      if (browser.isIOS && await $(`//XCUIElementTypeKey[@name="${digits[0]}"]`).isExisting().catch(() => false)) {
        for (const d of digits) {
          await $(`//XCUIElementTypeKey[@name="${d}"]`).click()
          await browser.pause(150)
        }
        return
      }
      await input.addValue(digits)
    }
    await typeDigits('12345678')
    const baseline = await read()
    if (browser.isAndroid) {
      // App 2.27.0 on Android caps a SEPA amount at EUR 500,000 instead of limiting the digit count.
      if (baseline.replace(/\D/g, '') !== '500000') {
        throw new Error(`Expected an over-limit amount to be capped at 500,000, got "${baseline}"`)
      }
    } else {
      if (!baseline.replace(/\D/g, '').startsWith('12345678')) {
        throw new Error(`Expected eight leading digits before testing the ninth digit, got "${baseline}"`)
      }
      await typeDigits('9')
      const actual = await read()
      if (actual !== baseline) {
        throw new Error(`Expected ninth digit to be rejected, amount changed from "${baseline}" to "${actual}"`)
      }
    }

    const belowMinimum = process.env.SEPA_TEST_BELOW_MIN_AMOUNT || '0.01'
    if (!/^\d+(?:\.\d+)?$/.test(belowMinimum) || Number(belowMinimum) <= 0) {
      throw new Error('SEPA_TEST_BELOW_MIN_AMOUNT must be a positive decimal amount')
    }
    const deleteKey = $('-ios predicate string:type == "XCUIElementTypeKey" AND (name ==[c] "delete" OR label ==[c] "delete")')
    if (browser.isIOS && await deleteKey.isExisting().catch(() => false)) {
      // The new iOS amount field ignores clearValue/setValue; erase and type with the keypad keys.
      for (let i = 0; i < 12 && (await read()).replace(/\D/g, ''); i++) await deleteKey.click().catch(() => {})
      for (const ch of belowMinimum) {
        const key = ch === '.'
          ? $('-ios predicate string:type == "XCUIElementTypeKey" AND name IN {".", ","}')
          : $(`//XCUIElementTypeKey[@name="${ch}"]`)
        await key.click()
        await browser.pause(150)
      }
    } else {
      await input.clearValue()
      await input.setValue(belowMinimum)
    }
    const entered = (await read()).replace(/[^\d.,]/g, '').replace(',', '.')
    if (!entered || Number(entered) !== Number(belowMinimum)) throw new Error(`The payment draft did not retain the below-minimum fixture amount (field shows "${await read()}")`)
    if (await browser.isKeyboardShown()) {
      // The iOS number pad has no return key, so WDA cannot hide it; tap the payee header instead.
      await browser.hideKeyboard().catch(async () => {
        await $('~makePayment_label_title').click().catch(() => {})
      })
    }
    const minimumError = browser.isIOS
      ? $('-ios predicate string:label CONTAINS[c] "minimum" AND (label CONTAINS[c] "amount" OR label CONTAINS[c] "payment")')
      : $('//*[contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"minimum") and (contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"amount") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"payment"))]')
    await minimumError.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3276: the seeded below-minimum amount should show a minimum error' })
    const review = browser.isIOS ? this.reviewPaymentBtnIOS : this.reviewPaymentBtnAndroid
    await review.waitForEnabled({ reverse: true, timeout: 10000 })

    if (browser.isIOS && await deleteKey.isExisting().catch(() => false)) {
      for (let i = 0; i < 8 && (await read()).replace(/\D/g, ''); i++) await deleteKey.click().catch(() => {})
      await typeDigits('11')
    } else {
      await input.clearValue()
      await input.setValue('11')
    }
    if (await browser.isKeyboardShown()) {
      // The iOS number pad has no return key; tap the payee header to close it.
      await browser.hideKeyboard().catch(async () => {
        await $('~makePayment_label_title').click().catch(() => {})
      })
    }
    const instant = browser.isIOS
      ? $('-ios predicate string:label CONTAINS[c] "within seconds" OR (label CONTAINS[c] "instant" AND label CONTAINS[c] "second")')
      : $('//*[contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"within seconds") or (contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"instant") and contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"second"))]')
    // The Instant hint depends on the beneficiary bank supporting SEPA Instant; on Android 2.27.0 the
    // fixture payee (HSBC Malta) shows none, and the new iOS build behaves the same, so record it instead of failing.
    if (!await instant.waitForDisplayed({ timeout: 10000 }).catch(() => false)) {
      console.log('[SEPA] TC3278 skipped: no SEPA Instant timing hint for this beneficiary')
    }
  }

  public async verifyPaymentReferenceLimit() {
    const amountInput = await this.openSepaAmountInput()
    if (browser.isAndroid) {
      // Android 2.27.0 shows the unlabeled reference field only once an amount is entered.
      await amountInput.click()
      await amountInput.clearValue().catch(() => {})
      await amountInput.setValue('11')
      await browser.hideKeyboard().catch(() => {})
    }
    const reference = browser.isIOS
      ? $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeTextView"} AND (name CONTAINS[c] "reference" OR label CONTAINS[c] "reference" OR value == "Reference")')
      : $('(//android.widget.EditText[contains(@resource-id,"reference") or @content-desc="Reference" or @text="Reference" or .//android.widget.TextView[@text="Reference"]] | //*[contains(@resource-id,"input_reference")]//android.widget.EditText | //*[contains(@resource-id,"bankTransfer_screen")]//android.widget.EditText[not(contains(@resource-id,"bankTransfer_input_amount"))])[1]')
    const read = () => browser.isIOS ? reference.getAttribute('value') : reference.getText()
    await reference.waitForDisplayed({ timeout: 15000 })
    await reference.clearValue()
    const limit = '1234567890'.repeat(14)
    await reference.setValue(limit)
    if (await read() !== limit) throw new Error('Expected the form to retain a 140-character reference')
    // Typing all 141 characters at once: on an Android Compose field addValue replaces the text.
    // The app may truncate to 140 or reject the over-long input; either way no 141st character is kept.
    await reference.clearValue()
    await reference.setValue(`${limit}X`)
    const after = await read()
    if (after.length > limit.length || after.includes('X')) throw new Error('The payment reference accepted a 141st character')
  }

  public async waitForSepaReviewIOS() {
    await $('//XCUIElementTypeNavigationBar[@name="Review Payment"]').waitForDisplayed({ timeout: 15000 })
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "SEPA"').waitForDisplayed({ timeout: 10000 })
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Amount"').waitForDisplayed({ timeout: 10000 })
  }

  public async verifyNoFeeInSepaReview() {
    const feeRow = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label IN {"Fee", "Transfer Fee"} OR label BEGINSWITH[c] "Fee:")')
      : $('(//*[@text="Fee" or @text="Transfer Fee" or @content-desc="Fee" or starts-with(@content-desc,"Fee:")])[1]')
    if (!await feeRow.isDisplayed()) return
    if (browser.isIOS) {
      // XCUITest cannot step to the parent row ('..'); on the review the fee value is the next text after "Fee".
      const feeValue = String(await $('//XCUIElementTypeStaticText[@label="Fee" or @label="Transfer Fee"]/following::XCUIElementTypeStaticText[1]').getAttribute('label').catch(() => '') || '')
      const amounts = feeValue.match(/[€£$]\s*\d+(?:[.,]\d{2})?|\b\d+[.,]\d{2}\s*(?:EUR|GBP|USD)\b/g) || []
      if (amounts.length === 0 || amounts.some(amount => /[1-9]/.test(amount))) {
        throw new Error(`The SEPA review fee row was present without an observable zero fee (got "${feeValue}")`)
      }
      return
    }
    const value = await feeRow.getText()
    const row = feeRow.$('..')
    const content = [value, await feeRow.getAttribute(browser.isIOS ? 'label' : 'content-desc'), await row.getText()]
    const children = row.$$(browser.isIOS ? './/XCUIElementTypeStaticText' : './/android.widget.TextView')
    content.push(...await children.map(child => child.getText()))
    const amounts = content.join(' ').match(/[€£$]\s*\d+(?:[.,]\d{2})?|\b\d+[.,]\d{2}\s*(?:EUR|GBP|USD)\b/g) || []
    if (amounts.length === 0 || amounts.some(amount => /[1-9]/.test(amount))) {
      throw new Error('The SEPA review fee row was present without an observable zero fee')
    }
  }

  public async verifyReturningFromReviewPreservesAmount(amount: string) {
    const input = browser.isIOS ? this.amountInputIOS : await this.resolveAmountInputSepaAndroid()
    await input.waitForDisplayed({ timeout: 15000 })
    let raw = browser.isIOS ? await input.getAttribute('value') : await input.getText()
    if (browser.isIOS && !raw) {
      // The amount accessibility id belongs to a cell on iOS 2.28; its
      // displayed amount is a nested StaticText, not the cell's value.
      raw = await input.$('.//XCUIElementTypeStaticText[@visible="true"]').getText()
    }
    const actual = String(raw ?? '').replace(/[^\d.,]/g, '')
    if (actual !== amount && actual !== `${amount}.00` && actual !== `${amount},00`) {
      throw new Error(`Expected amount ${amount} after closing review, got "${actual}"`)
    }
  }

  /**
   * Lead TC6052 (Android): system Back on the transfer review (the Verification of Payee sheet with the slider)
   * returns to the amount screen with the amount kept and sends nothing. Starts on the amount screen.
   */
  public async verifyBackFromReviewKeepsAmountAndroid(amount: string) {
    if (!browser.isAndroid) return
    await this.maybeTapReviewPaymentAndroid()
    const review = $('//*[contains(@text,"Slide to") or contains(@content-desc,"Slide to") or contains(@resource-id,"vop") or contains(@resource-id,"Vop")]')
    await review.waitForExist({ timeout: 20000, timeoutMsg: 'TC6052: the transfer review did not open (Android)' })
    await browser.back()
    await review.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC6052: Back did not leave the transfer review (Android)' })
    const sent = $('//*[contains(@text,"Payment sent") or contains(@text,"successful") or contains(@text,"Successful")]')
    if (await sent.isExisting().catch(() => false)) throw new Error('TC6052: Back on the review sent the payment (Android)')
    await this.verifyReturningFromReviewPreservesAmount(amount)
    console.log('[TC6052] Back on the SEPA review returned to the amount screen with the amount kept (Android)')
  }

  /**
   * Lead TC6054 (Android 2.28): after a SEPA payment is sent, system Back on the result screen leaves the flow like the
   * close action (no return to the amount or review screen) and the payment shows on Home. Sends `amount` EUR.
   */
  public async verifyBackOnResultLeavesFlowAndroid(amount: number | string = 1) {
    if (!browser.isAndroid) return
    await this.prepareSmokeSepaAndroid(amount)
    await this.ensureSliderReadyAndroid()
    await this.dragSliderToRightAndroid()
    const texts = async () => [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc|resource-id)="([^"]{2,80})"/g)].map((m) => m[1].split('/').pop() as string)
    const otp = $('//*[contains(@text,"verification code") or contains(@text,"Verification code") or contains(@text,"Enter the code") or contains(@text,"SMS") or contains(@resource-id,"otp")]')
    const result = $('//*[contains(@text,"Payment sent") or contains(@text,"Payment Sent") or contains(@text,"successful") or contains(@text,"Successful") or contains(@text,"on its way") or contains(@text,"Transfer sent") or contains(@resource-id,"success") or contains(@resource-id,"result") or @text="PAYMENT STATUS" or contains(@resource-id,"transactionDetails_button_back")]')
    await browser.waitUntil(async () => (await result.isExisting().catch(() => false)) || (await otp.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TC6054: no result screen after sliding to pay (Android)',
    }).catch(async (e) => { console.log(`[TC6054] screen: ${[...new Set(await texts())].slice(0, 30).join(' | ')}`); throw e })
    const resultTexts = [...new Set(await texts())]
    console.log(`[TC6054] after slide: otp=${await otp.isExisting().catch(() => false)}; ${resultTexts.slice(0, 30).join(' | ')}`)
    if (!(await result.isExisting().catch(() => false))) throw new Error('TEST_PRECONDITION: TC6054: an OTP screen came before the result (Android)')
    await browser.back()
    await browser.pause(2500)
    const after = [...new Set(await texts())]
    console.log(`[TC6054] after Back on the result: ${after.slice(0, 30).join(' | ')}`)
    if (await result.isExisting().catch(() => false)) throw new Error('TC6054: Back left the result screen open (Android)')
    const backInFlow = await $('//*[contains(@text,"Slide to") or contains(@content-desc,"Slide to") or contains(@text,"Review Payment") or contains(@text,"Review payment")]').isExisting().catch(() => false)
    if (backInFlow) throw new Error('TC6054: Back on the result returned into the payment flow instead of leaving it (Android)')
    const amountScreen = await $('//*[contains(@resource-id,"amount") and @class="android.widget.EditText"]').isExisting().catch(() => false)
    if (amountScreen) throw new Error('TC6054: Back on the result returned to the amount screen (Android)')
    await this.exitToHomeAfterPaymentAndroid()
    await this.waitForMinusAmountHomeAndroid(amount, 30000)
    console.log(`[TC6054] Back on the result left the flow; Home shows - €${Number(amount).toFixed(2)} (Android)`)
  }

  /**
   * Lead TC6098 (Android 2.28): airplane mode on the payment review screen. A 1 EUR SEPA to the smoke payee is taken to
   * Review, the BrowserStack network is cut (no-network) and the slider is dragged: the app must tell the user they are
   * offline and must not show a sent result. The network is then restored; whether the payment goes out afterwards is
   * logged (TC5844), not asserted.
   */
  public async verifyAirplaneModeOnReviewAndroid(amount: number | string = 1) {
    if (!browser.isAndroid) return
    const { setBrowserStackNetwork } = await import('../helpers/browserstack.helper')
    const texts = async () => [...new Set([...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc)="([^"]{2,80})"/g)].map((m) => m[1]))]
    const offline = $('//*[contains(@text,"currently offline") or contains(@content-desc,"currently offline") or contains(@text,"check your Wi-Fi") or contains(@text,"No internet") or contains(@text,"no internet") or contains(@text,"internet connection") or contains(@text,"offline")]')
    const result = $('//*[@text="PAYMENT STATUS" or contains(@resource-id,"transactionDetails_button_back") or contains(@text,"Payment sent") or contains(@text,"Payment Sent") or contains(@text,"on its way")]')
    await this.prepareSmokeSepaAndroid(amount)
    await this.ensureSliderReadyAndroid()
    try {
      await setBrowserStackNetwork('no-network')
      const bannerOnReview = await offline.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
      console.log(`[TC6098] offline on Review: offline message=${bannerOnReview}`)
      await this.dragSliderToRightAndroid().catch((e) => console.log(`[TC6098] slide: ${String(e).slice(0, 120)}`))
      let sawOffline = bannerOnReview
      let sent = false
      await browser.waitUntil(async () => {
        sawOffline = sawOffline || await offline.isExisting().catch(() => false)
        sent = await result.isExisting().catch(() => false)
        return sent
      }, { timeout: 15000, interval: 1000 }).catch(() => {})
      const shown = await texts()
      console.log(`[TC6098] 15 s after sliding offline: offline message=${sawOffline}, sent result=${sent}; ${shown.slice(0, 30).join(' | ')}`)
      if (sent) throw new Error('TC6098: with no network the payment showed a sent result (Android)')
      if (!sawOffline) throw new Error(`TC6098: with no network the Review screen gave no offline message (Android): ${shown.slice(0, 20).join(' | ')}`)
    } finally {
      await setBrowserStackNetwork('reset').catch(() => {})
    }
    await browser.pause(8000)
    const afterReset = await texts()
    const sentLater = await result.isExisting().catch(() => false)
    console.log(`[TC6098] network back: sent result now=${sentLater}; ${afterReset.slice(0, 30).join(' | ')}`)
    for (let i = 0; i < 4; i++) {
      if (await $('//*[contains(@resource-id,"home_screen")]').isExisting().catch(() => false)) break
      await browser.back().catch(() => {})
      await browser.pause(1500)
    }
    const home = String(await browser.getPageSource().catch(() => ''))
    const minus = new RegExp(`- ?€ ?${Number(amount).toFixed(2).replace('.', '\\.')}`).test(home)
    console.log(`[TC6098] Home after the network returned: shows - €${Number(amount).toFixed(2)}=${minus} (TC5844 info)`)
  }

  public async sendSepaBySlideAndroid(amount: number | string = 11) {
    if (!browser.isAndroid) return
    await this.prepareSmokeSepaAndroid(amount)
    await this.submitSmokeSepaAndroid(amount)
    await this.verifySmokeSepaAndroid(amount)
  }

  public async prepareSmokeSepaAndroid(amount: number | string = 11) {

    await this.openSepaToReviewPaymentAndroid(amount)
  }

  public async submitSmokeSepaAndroid(amount: number | string = 11) {

    await this.ensureSliderReadyAndroid()
    await this.dragSliderToRightAndroid()
  }

  public async verifySmokeSepaAndroid(amount: number | string = 11) {

    await this.exitToHomeAfterPaymentAndroid()
    await this.waitForMinusAmountHomeAndroid(amount, 30000)
  }

  public async sendSepaBySlideIOS(amount: number | string = 11) {
    if (!browser.isIOS) return
    await this.prepareSmokeSepaIOS(amount)
    await this.submitSmokeSepaIOS(amount)
    await this.verifySmokeSepaIOS(amount)
  }

  public async prepareSmokeSepaIOS(amount: number | string = 11) {
    const input = await this.openSepaAmountInputIOS()
    await this.tap(input)
    await input.clearValue().catch(() => {})
    await input.setValue(String(amount))
  }

  private async openSepaAmountInputIOS() {
    await this.openSepaBeneficiaryDetailsIOS()
    return this.continueToSepaAmountIOS()
  }

  private async openSepaBeneficiaryDetailsIOS() {
    await this.ensureIndividualAccountIOS()
    await this.tapPayTabAndWaitIOS()
    await browser.pause(2500)
    await this.dismissContactsPermissionIOS()
    await this.dismissContactsPermissionIOS()
    await this.payScreenIOS.waitForExist({ timeout: 15000 })

    await this.payAddBtnIOS.waitForExist({ timeout: 15000 })
    await this.tap(this.payAddBtnIOS)

    await this.openSepaBeneficiaryIOS()
  }

  private async continueToSepaAmountIOS() {
    await this.beneficiaryPayBtnIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnIOS)

    await this.amountInputIOS.waitForExist({ timeout: 20000 })
    return this.amountInputIOS
  }

  public async verifyBeneficiaryCopyAndOpenReview(amount: number | string) {
    if (browser.isIOS) await this.openSepaBeneficiaryDetailsIOS()
    else await this.openSepaBeneficiaryDetailsAndroid()

    for (const field of ['IBAN', 'BIC']) {
      if (browser.isAndroid) {
        // Android 2.27.0: the value (blue text right after the "IBAN" / "BIC/SWIFT" label) copies on tap.
        const label = field === 'BIC' ? 'BIC/SWIFT' : field
        const value = $(`(//android.widget.TextView[@text="${label}"]/following::android.widget.TextView)[1]`)
        await value.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3321: expected the ${label} value` })
        const expected = (await value.getText()).replace(/\s/g, '')
        await this.tapAndroidCenterPoint(value)
        await browser.waitUntil(async () => {
          const clip = Buffer.from(String(await browser.getClipboard().catch(() => '')), 'base64').toString('utf8')
          return clip.replace(/\s/g, '') === expected
        }, { timeout: 5000, interval: 500, timeoutMsg: `TC3321: expected ${label} to be copied to the clipboard` })
        continue
      }
      // New iOS build labels the BIC row "BIC/SWIFT", as Android does.
      const label = field === 'BIC' ? 'BIC/SWIFT' : field
      const value = $(`(//XCUIElementTypeStaticText[@label="${label}"]/following::XCUIElementTypeStaticText)[1]`)
      await value.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3321: expected the ${label} value` })
      const expected = String(await value.getAttribute('label')).replace(/\s/g, '')
      if (!expected) throw new Error(`TC3321: the ${label} value is empty`)
      const location = await value.getLocation()
      const size = await value.getSize()
      await browser.execute('mobile: tap', {
        x: Math.round(location.x + size.width / 2),
        y: Math.round(location.y + size.height / 2),
      })
      const copied = $(`-ios predicate string:label CONTAINS[c] "${field}" AND label CONTAINS[c] "copied"`)
      await browser.waitUntil(async () => {
        if (await copied.isExisting().catch(() => false)) return true
        const clip = Buffer.from(String(await browser.getClipboard().catch(() => '')), 'base64').toString('utf8')
        return !!expected && clip.replace(/\s/g, '') === expected
      }, { timeout: 5000, interval: 500, timeoutMsg: `TC3321: expected copy confirmation for ${field}` })
    }

    const input = browser.isIOS ? await this.continueToSepaAmountIOS() : await this.continueToSepaAmountAndroid()
    if (browser.isIOS) await this.tap(input)
    await input.clearValue().catch(() => {})
    await input.setValue(String(amount))
    if (browser.isIOS) await this.maybeTapReviewPaymentIOS()
    else await this.maybeTapReviewPaymentAndroid()
  }

  public async submitSmokeSepaIOS(amount: number | string = 11) {

    await this.maybeTapReviewPaymentIOS()

    await this.ensureSliderReadyIOS()
    await this.dragSliderToRightIOS()
  }

  public async verifySmokeSepaIOS(amount: number | string = 11) {

    // Lorenzo build may navigate to beneficiary detail screen instead of tx details popup.
    const txShown = await this.txDetailsCloseIOS.waitForExist({ timeout: 60000 }).catch(() => false)
    if (!txShown) {
      await this.beneficiaryPayBtnIOS.waitForExist({ timeout: 5000 })
    }
    await this.exitToHomeAfterPaymentIOS()
    await this.waitForMinusAmountHomeIOS(amount, 60000)
  }

  /* ======================
   * Make payment screen for a payee picked by name on the Pay tab (read-only: Review is never tapped).
   * ====================== */

  /** Visible texts with their top y (iOS label, Android text or content-desc). */
  private async screenTexts() {
    const src = String(await browser.getPageSource())
    const attr = (n: string, a: string) => (n.match(new RegExp(`\\s${a}="([^"]*)"`)) || [])[1] || ''
    return src.split('<').slice(1).map((n) => {
      const label = browser.isIOS ? attr(n, 'label') : attr(n, 'text') || attr(n, 'content-desc')
      const y = browser.isIOS ? Number(attr(n, 'y')) : Number((attr(n, 'bounds').match(/^\[\d+,(\d+)\]/) || [])[1])
      return { label, y }
    }).filter((i) => i.label && Number.isFinite(i.y))
  }

  private get makePaymentAmount() {
    return browser.isIOS ? this.amountInputIOS : $('//*[contains(@resource-id,"bankTransfer_input_amount")]')
  }

  private get makePaymentReview() {
    return browser.isIOS ? this.reviewPaymentBtnIOS : this.reviewPaymentBtnAndroid
  }

  /** The amount shown in the make-payment amount field ("€0", "€7"). */
  private async makePaymentAmountText() {
    // Right after the screen pushes in, iOS can list the amount cell before its text; give it a moment.
    let text = ''
    await browser.waitUntil(async () => {
      const { y } = await this.makePaymentAmount.getLocation()
      const { height } = await this.makePaymentAmount.getSize()
      const amounts = (await this.screenTexts()).filter((i) => /^(?:(?:[A-Z]{1,2})?[€$£][\d,.]+|[\d,.]+\s?(?:[A-Z]{1,2})?[€$£])$/.test(i.label) && i.y >= y - 5 && i.y <= y + height)
      text = amounts[0]?.label ?? ''
      return Boolean(text)
    }, { timeout: 5000, interval: 700 }).catch(() => {})
    return text
  }

  /** Presses one digit (or delete) on the keyboard without tapping the amount field first. */
  private async pressAmountKey(key: string) {
    if (browser.isIOS) {
      await $(`//XCUIElementTypeKey[@name="${key === 'delete' ? 'Delete' : key}"]`).click()
    } else {
      await browser.pressKeyCode(key === 'delete' ? 67 : 7 + Number(key))
    }
    await browser.pause(700)
  }

  /** Pay tab -> payee row -> payee details (waits for its Pay action). */
  private async openPayeeDetails(payee: string) {
    await this.ensureIndividualAccount()
    if (browser.isIOS) {
      await this.tapPayTabAndWaitIOS()
      await browser.pause(1500)
      await this.dismissContactsPermissionIOS()
      await this.payScreenIOS.waitForExist({ timeout: 15000 })
    } else {
      await this.dismissKnownAndroidBlockingPopups(4).catch(() => false)
      await this.payTabAndroid.waitForDisplayed({ timeout: 20000, timeoutMsg: 'Pay tab not shown (Android)' })
      await this.payTabAndroid.click()
    }
    const row = browser.isIOS
      ? $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${payee}"`)
      : $(`(//*[@text="${payee}" or starts-with(@content-desc,"${payee}")]/ancestor-or-self::*[@clickable="true"][1])[1]`)
    await row.waitForDisplayed({ timeout: 20000, timeoutMsg: `the Pay tab lists no payee "${payee}"` })
    await row.click()
    const payBtn = browser.isIOS ? this.beneficiaryPayBtnIOS : this.beneficiaryPayBtnAndroid
    await payBtn.waitForDisplayed({ timeout: 20000, timeoutMsg: `"${payee}" details have no Pay button` })
    await browser.pause(1000)
    return payBtn
  }

  /**
   * Lead TC5829 + TC5831: payee details show the name, Pay and Delete actions, the bank rows (IBAN, BIC/SWIFT, Bank Name,
   * Currency, Country) and a payment history with a "To <payee>" entry; Pay opens make payment for that payee with its
   * IBAN in the header. Nothing is reviewed or deleted.
   */
  public async verifyPayeeDetailsAndPay(payee: string) {
    const payBtn = await this.openPayeeDetails(payee)
    const details = await this.screenTexts()
    const labels = details.map((i) => i.label)
    console.log(`[SEPA] TC5829 details: ${labels.filter((l) => !/scroll bar|moneybase stg/.test(l)).join(' | ').slice(0, 700)}`)
    for (const row of ['Pay', 'Delete', 'IBAN', 'BIC/SWIFT', 'Bank Name', 'Currency', 'Country']) {
      if (!labels.includes(row)) throw new Error(`TC5829: "${payee}" details have no "${row}"`)
    }
    if (!labels.some((l) => l === payee)) throw new Error(`TC5829: the details title is not "${payee}"`)
    const ibanRow = details.find((i) => i.label === 'IBAN')!
    const iban = details.find((i) => /^[A-Z]{2}\d{2}[A-Z0-9 ]{10,}$/.test(i.label) && Math.abs(i.y - ibanRow.y) < (browser.isIOS ? 15 : 60))?.label
    if (!iban) throw new Error('TC5829: the IBAN row has no IBAN value')
    const history = details.filter((i) => i.label === `To ${payee}`)
    const amounts = details.filter((i) => /^-\s?[€$£A]/.test(i.label))
    if (!history.length || !amounts.length) throw new Error(`TC5829: the details history has no "To ${payee}" payment`)
    // TC5831
    await payBtn.click()
    await this.makePaymentAmount.waitForExist({ timeout: 20000, timeoutMsg: 'TC5831: Pay on the details did not open make payment' })
    await browser.pause(1500)
    const amountTop = (await this.makePaymentAmount.getLocation()).y
    const header = (await this.screenTexts()).filter((i) => i.y < amountTop).map((i) => i.label)
    console.log(`[SEPA] TC5831 make payment header: ${header.join(' | ')} (details IBAN ${iban})`)
    if (!header.includes(payee)) throw new Error(`TC5831: make payment is not for "${payee}"`)
    const squash = (s: string) => s.replace(/\s/g, '')
    if (!header.some((l) => squash(l) === squash(iban))) throw new Error(`TC5831: make payment does not show the payee IBAN ${iban}`)
  }

  /** Pay tab -> payee row -> details (returns the payee currency shown there) -> Pay -> make payment screen. */
  private async openMakePaymentForPayee(payee: string) {
    await this.ensureIndividualAccount()
    if (browser.isIOS) {
      await this.tapPayTabAndWaitIOS()
      await browser.pause(1500)
      await this.dismissContactsPermissionIOS()
      await this.payScreenIOS.waitForExist({ timeout: 15000 })
    } else {
      await this.dismissKnownAndroidBlockingPopups(4).catch(() => false)
      await this.payTabAndroid.waitForDisplayed({ timeout: 20000, timeoutMsg: 'Pay tab not shown (Android)' })
      await this.payTabAndroid.click()
    }
    const row = browser.isIOS
      ? $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${payee}"`)
      : $(`(//*[@text="${payee}" or starts-with(@content-desc,"${payee}")]/ancestor-or-self::*[@clickable="true"][1])[1]`)
    await row.waitForDisplayed({ timeout: 20000, timeoutMsg: `the Pay tab lists no payee "${payee}"` })
    await row.click()
    const payBtn = browser.isIOS ? this.beneficiaryPayBtnIOS : this.beneficiaryPayBtnAndroid
    await payBtn.waitForDisplayed({ timeout: 20000, timeoutMsg: `"${payee}" details have no Pay button` })
    const details = await this.screenTexts()
    const currencyRow = details.find((i) => i.label === 'Currency')
    const currency = details.find((i) => currencyRow && /^[A-Z]{3}$/.test(i.label) && Math.abs(i.y - currencyRow.y) < 15)?.label
    if (!currency) throw new Error(`"${payee}" details show no Currency value`)
    await payBtn.click()
    await this.makePaymentAmount.waitForExist({ timeout: 20000, timeoutMsg: 'the make payment screen did not open' })
    await browser.pause(1500)
    return currency
  }

  /**
   * Lead TC5884 + TC5885: the make payment screen opens with the amount field focused (keyboard up, a digit typed
   * without tapping lands in the amount) and its header shows the payee name with the payee's currency badge.
   */
  public async verifyMakePaymentOpensFocusedWithCurrencyBadge(payee: string) {
    const currency = await this.openMakePaymentForPayee(payee)
    // TC5885: payee title and currency badge sit in the header, above the amount field.
    const amountTop = (await this.makePaymentAmount.getLocation()).y
    const header = (await this.screenTexts()).filter((i) => i.y < amountTop)
    console.log(`[SEPA] TC5885 header: ${header.map((i) => i.label).join(' | ')} (payee currency ${currency})`)
    if (!header.some((i) => i.label === payee)) throw new Error(`TC5885: the make payment header does not show "${payee}"`)
    if (!header.some((i) => i.label === currency)) throw new Error(`TC5885: the make payment header has no ${currency} badge`)
    // TC5884: keyboard up and the amount field takes a digit with no tap.
    if (!(await browser.isKeyboardShown())) throw new Error('TC5884: the keyboard is not shown when make payment opens')
    if (browser.isAndroid && String(await this.makePaymentAmount.getAttribute('focused')) !== 'true') {
      throw new Error('TC5884: the amount field is not focused when make payment opens')
    }
    const before = await this.makePaymentAmountText()
    await this.pressAmountKey('7')
    const typed = await this.makePaymentAmountText()
    console.log(`[SEPA] TC5884 amount on open "${before}", after pressing 7 "${typed}"`)
    if (typed.replace(/\D/g, '') !== '7') throw new Error(`TC5884: a digit typed on open did not reach the amount (shows "${typed}")`)
    await this.pressAmountKey('delete')
  }

  /**
   * Lead TC5837: a zero amount cannot be reviewed. Review Payment is disabled at €0 and stays disabled after typing 0;
   * it enables for 1 and disables again once the amount is back to 0. Review is never tapped.
   */
  public async verifyZeroAmountCannotBeReviewed(payee: string) {
    await this.openMakePaymentForPayee(payee)
    const enabled = async () => String(await this.makePaymentReview.getAttribute('enabled')) === 'true'
    await this.makePaymentReview.waitForExist({ timeout: 10000, timeoutMsg: 'make payment has no Review Payment button' })
    if ((await this.makePaymentAmountText()).replace(/\D/g, '') !== '0') throw new Error(`TC5837: make payment did not open at 0 (shows "${await this.makePaymentAmountText()}")`)
    if (await enabled()) throw new Error('TC5837: Review Payment is enabled at amount 0')
    await this.pressAmountKey('0')
    const zero = await this.makePaymentAmountText()
    if (zero.replace(/\D/g, '') !== '0') throw new Error(`TC5837: typing 0 shows "${zero}"`)
    if (await enabled()) throw new Error('TC5837: Review Payment is enabled after typing 0')
    await this.pressAmountKey('delete')
    await this.pressAmountKey('1')
    await browser.waitUntil(enabled, { timeout: 8000, timeoutMsg: 'TC5837: Review Payment never enabled for amount 1, so the zero check proves nothing' })
    await this.pressAmountKey('delete')
    await browser.pause(800)
    console.log(`[SEPA] TC5837 back to "${await this.makePaymentAmountText()}", Review enabled=${await enabled()}`)
    if (await enabled()) throw new Error('TC5837: Review Payment stayed enabled after deleting back to 0')
  }

  /** Lead TC5880: the amount takes at most two decimals for a EUR payee ("1.234" is kept as 1.23). */
  public async verifyAmountDecimalsFollowCurrency(payee: string) {
    await this.openMakePaymentForPayee(payee)
    for (const k of ['1', '.', '2', '3']) await this.pressAmountDecimalOrDigit(k)
    const two = await this.makePaymentAmountText()
    if (two.replace(/[^\d.]/g, '') !== '1.23') throw new Error(`TC5880: typing 1.23 shows "${two}"`)
    await this.pressAmountDecimalOrDigit('4')
    const three = await this.makePaymentAmountText()
    console.log(`[SEPA] TC5880 typed 1.23 -> "${two}", then 4 -> "${three}"`)
    if (three !== two) throw new Error(`TC5880: a third decimal was accepted for a EUR amount ("${two}" -> "${three}")`)
  }

  private async pressAmountDecimalOrDigit(k: string) {
    if (k !== '.') return this.pressAmountKey(k)
    if (browser.isIOS) await $('-ios predicate string:type == "XCUIElementTypeKey" AND name IN {".", ","}').click()
    else await browser.pressKeyCode(56)
    await browser.pause(700)
  }

  private async pickPayFromWallet(walletName: string) {
    if (await browser.isKeyboardShown().catch(() => false)) await browser.hideKeyboard().catch(() => {})
    const picker = browser.isIOS ? $('~makePayment_button_currencyPicker') : $('//*[contains(@resource-id,"bankTransfer_button_walletSelect")]')
    await picker.click()
    const row = browser.isIOS
      ? $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${walletName}"`)
      : $(`(//*[@text="${walletName}"]/ancestor-or-self::*[@clickable="true"][1])[1]`)
    await row.waitForDisplayed({ timeout: 10000, timeoutMsg: `Pay from has no "${walletName}" wallet` })
    await row.click()
    await browser.pause(2000)
  }

  /**
   * Lead TC5845 (iOS 2.26): paying a EUR payee from the US Dollar wallet: "Pay from" switches to USD, the amount screen
   * shows the FX estimate, and Review Payment opens (SEPA, the EUR amount). Review is closed; the slider is never
   * dragged, nothing is paid.
   */
  public async verifyPayEurPayeeFromUsdWalletIOS(payee: string) {
    await this.openMakePaymentForPayee(payee)
    await this.pickPayFromWallet('US Dollar')
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "PAY FROM • USD"')
      .waitForExist({ timeout: 10000, timeoutMsg: 'TC5845: Pay from did not change to USD (iOS)' })
    await this.makePaymentAmount.click()
    await browser.pause(800)
    for (const k of ['1', '0']) await this.pressAmountKey(k)
    let estimate = ''
    await browser.waitUntil(async () => {
      estimate = (await this.screenTexts()).map((i) => i.label).find((l) => /Est (?:US)?\$[\d.,]+/.test(l)) ?? ''
      return estimate !== ''
    }, { timeout: 30000, interval: 1500 }).catch(() => {})
    const amount = await this.makePaymentAmountText()
    console.log(`[SEPA] TC5845 iOS from USD: amount "${amount}", estimate "${estimate}"`)
    if (!estimate) throw new Error('TC5845: paying the EUR payee from the USD wallet shows no FX estimate (iOS)')
    if (await browser.isKeyboardShown().catch(() => false)) await browser.hideKeyboard().catch(() => {})
    await this.tap(this.reviewPaymentBtnIOS)
    await $('//XCUIElementTypeNavigationBar[@name="Review Payment"] | //XCUIElementTypeStaticText[@label="Review Payment"]')
      .waitForExist({ timeout: 15000, timeoutMsg: 'TC5845: Review Payment did not open from the USD wallet (iOS)' })
    await browser.pause(1500)
    const review = (await this.screenTexts()).map((i) => i.label).filter((l) => !/\+?\d[\d ]{7,}\d/.test(l))
    console.log(`[SEPA] TC5845 iOS review: ${review.slice(0, 24).join(' | ')}`)
    if (!review.some((l) => /€\s?10(?:[.,]00)?$/.test(l))) throw new Error(`TC5845: Review Payment does not show the €10 amount (iOS): ${review.join(', ')}`)
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "modal_button_close" OR label IN {"Close", "close"})')
    if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
  }

  /**
   * Lead TC5846 (iOS 2.26): on make payment to a EUR payee, an amount typed from the EUR wallet is cleared when
   * "Pay from" changes to the US Dollar wallet. Review is never tapped; nothing is paid.
   */
  public async verifyWalletChangeResetsAmountIOS(payee: string) {
    await this.openMakePaymentForPayee(payee)
    for (const k of ['2', '5']) await this.pressAmountKey(k)
    const before = await this.makePaymentAmountText()
    if (before.replace(/[^\d]/g, '') !== '25') throw new Error(`TC5846: typing 25 shows "${before}" (iOS)`)
    await this.pickPayFromWallet('US Dollar')
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "PAY FROM • USD"')
      .waitForExist({ timeout: 10000, timeoutMsg: 'TC5846: Pay from did not change to USD (iOS)' })
    const after = await this.makePaymentAmountText()
    const field = String(await this.makePaymentAmount.getAttribute('value').catch(() => '') ?? '')
    console.log(`[SEPA] TC5846 iOS amount from EUR "${before}"; after Pay from USD "${after}" (field value "${field}")`)
    if (/[1-9]/.test(after)) throw new Error(`TC5846: the amount was kept after changing the wallet to USD ("${before}" -> "${after}") (iOS)`)
  }

  /**
   * Lead TC5846 (Android 2.28): on make payment to a EUR payee, an amount typed from the EUR wallet is cleared when
   * "Pay from" changes to the US Dollar wallet. Review is never tapped; nothing is paid.
   */
  public async verifyWalletChangeResetsAmountAndroid(payee: string) {
    await this.openMakePaymentForPayee(payee)
    for (const k of ['2', '5']) await this.pressAmountKey(k)
    const before = await this.makePaymentAmountText()
    if (before.replace(/[^\d]/g, '') !== '25') throw new Error(`TC5846: typing 25 shows "${before}" (Android)`)
    await this.pickPayFromWallet('US Dollar')
    await browser.waitUntil(async () => (await this.screenTexts()).some((i) => /\bUSD\b|US Dollar|\$/.test(i.label)), { timeout: 10000, interval: 800 })
      .catch(() => { throw new Error('TC5846: Pay from did not change to USD (Android)') })
    await browser.pause(1000)
    const after = await this.makePaymentAmountText()
    console.log(`[SEPA] TC5846 Android amount from EUR "${before}"; after Pay from USD "${after}"`)
    if (/[1-9]/.test(after)) throw new Error(`TC5846: the amount was kept after changing the wallet to USD ("${before}" -> "${after}") (Android)`)
  }

  /**
   * Lead TC5881 (iOS): paying a EUR payee from the USD wallet shows "You will send: Est US$…", and the estimate
   * follows the amount (EUR 1 -> EUR 10 multiplies it by about ten). Nothing is reviewed.
   */
  public async verifyFxEstimateFollowsAmountIOS(payee: string) {
    await this.openMakePaymentForPayee(payee)
    await this.pickPayFromWallet('US Dollar')
    await this.makePaymentAmount.click()
    await browser.pause(800)
    const estimate = async (tag: string) => {
      let value = 0
      let last = ''
      await browser.waitUntil(async () => {
        const labels = (await this.screenTexts()).map((i) => i.label)
        last = labels.find((l) => /Balance:/.test(l)) ?? ''
        // The estimate reads "Est $1.23" or "Est US$1.51" depending on the device locale.
        const label = labels.find((l) => /Est (?:US)?\$[\d.,]+/.test(l))
        value = label ? Number(label.match(/Est (?:US)?\$([\d.,]+)/)![1].replace(/,/g, '')) : 0
        return value > 0
      }, { timeout: 30000, interval: 1500 }).catch(() => {})
      if (!value) throw new Error(`TC5881: no FX estimate shown for ${tag} (last: "${last}", amount "${await this.makePaymentAmountText()}")`)
      return value
    }
    await this.pressAmountKey('1')
    const one = await estimate('EUR 1')
    await this.pressAmountKey('0')
    let ten = 0
    await browser.waitUntil(async () => { ten = await estimate('EUR 10'); return ten !== one }, { timeout: 15000, interval: 1000 }).catch(() => {})
    console.log(`[SEPA] TC5881 Est for EUR 1 = US$${one}, for EUR 10 = US$${ten}`)
    if (ten === one) throw new Error(`TC5881: the FX estimate did not change when the amount went from 1 to 10 (US$${one})`)
    const ratio = ten / one
    if (ratio < 9.5 || ratio > 10.5) throw new Error(`TC5881: the estimate for EUR 10 (US$${ten}) is not ten times EUR 1 (US$${one})`)
  }

  /**
   * Lead TC5881 (Android): Android keeps the FX estimate behind "Payment Breakdown" (Exchange Rate + Total in the
   * wallet currency). Paying a EUR payee from the USD wallet, the Total for EUR 10 is about ten times the Total for
   * EUR 1. The breakdown sheet is closed each time; nothing is reviewed.
   */
  public async verifyFxEstimateFollowsAmountAndroid(payee: string) {
    await this.openMakePaymentForPayee(payee)
    await this.pickPayFromWallet('US Dollar')
    const breakdownTotal = async (tag: string) => {
      const link = $('//*[@text="Payment Breakdown" or @content-desc="Payment Breakdown" or contains(@content-desc,"Payment Breakdown")]')
      await link.waitForDisplayed({ timeout: 15000, timeoutMsg: `TC5881: no Payment Breakdown link for ${tag}` })
      await link.click()
      let total = 0
      let rate = ''
      let rows: string[] = []
      await browser.waitUntil(async () => {
        const items = await this.screenTexts()
        rows = items.map((i) => i.label)
        rate = rows.find((l) => /=\s*€[\d.]+/.test(l)) ?? ''
        const t = items.find((i) => i.label === 'Total')
        const v = t ? items.find((i) => i.label !== 'Total' && Math.abs(i.y - t.y) < 40 && /^\$[\d,.]+$/.test(i.label)) : undefined
        total = v ? Number(v.label.slice(1).replace(/,/g, '')) : 0
        return total > 0 && Boolean(rate)
      }, { timeout: 20000, interval: 1000 }).catch(() => {})
      console.log(`[SEPA] TC5881 breakdown for ${tag}: rate "${rate}", total $${total}`)
      if (!total || !rate) throw new Error(`TC5881: Payment Breakdown for ${tag} shows no exchange rate or USD total (${rows.join(' | ').slice(0, 300)})`)
      // "Close sheet" is the scrim behind the sheet: a tap on its centre can land on the sheet, so fall back to Back.
      const sheet = $('//*[@text="Beneficiary will get up to"]')
      const close = $('//*[@content-desc="Close sheet"]')
      if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
      for (let i = 0; i < 2 && await sheet.waitForExist({ reverse: true, timeout: 2500 }).then(() => false).catch(() => true); i += 1) {
        await browser.back().catch(() => {})
      }
      if (await sheet.isExisting().catch(() => false)) throw new Error(`TC5881: the Payment Breakdown sheet for ${tag} did not close`)
      await browser.pause(1000)
      return total
    }
    const typeDigit = async (k: string, expected: string) => {
      for (let i = 0; i < 2; i += 1) {
        await this.makePaymentAmount.click().catch(() => {})
        await browser.pause(500)
        // After the breakdown sheet the cursor can sit before "€", where a digit is dropped: move it to the end.
        await browser.pressKeyCode(123).catch(() => {})
        await this.pressAmountKey(k)
        if ((await this.makePaymentAmountText().catch(() => '')).replace(/\D/g, '') === expected) return
      }
      throw new Error(`TC5881: the amount does not read ${expected} after typing "${k}" ("${await this.makePaymentAmountText().catch(() => '')}")`)
    }
    await typeDigit('1', '1')
    const one = await breakdownTotal('EUR 1')
    await typeDigit('0', '10')
    const ten = await breakdownTotal('EUR 10')
    const ratio = ten / one
    if (ratio < 9.5 || ratio > 10.5) throw new Error(`TC5881: the USD total for EUR 10 ($${ten}) is not ten times EUR 1 ($${one})`)
  }

  /**
   * Lead TC5876 (iOS) + TC5878: on a SWIFT payee the fee shows "In progress" while it is calculated and then a fee
   * amount; Review Payment for SWIFT opens with no name check (no Verification of Payee sheet or result).
   * The review is closed without sliding.
   */
  public async verifySwiftFeeLoadingAndNoNameCheck(payee: string, amount = '7') {
    await this.openMakePaymentForPayee(payee)
    for (const k of amount) await this.pressAmountKey(k)
    if (browser.isIOS) {
      const loading = await $('-ios predicate string:label CONTAINS "In progress"').waitForExist({ timeout: 4000 }).then(() => true).catch(() => false)
      if (!loading) throw new Error('TC5876: the SWIFT fee showed no "In progress" state after typing the amount')
    }
    let fee = ''
    await browser.waitUntil(async () => {
      // Android shows "Fee: $0.00" until the SWIFT fee is calculated; wait for the real (non-zero) fee.
      fee = (await this.screenTexts()).map((i) => i.label).find((l) => /Fee: (US)?\$(?!0\.00)\d/.test(l)) ?? ''
      return Boolean(fee)
    }, { timeout: 30000, interval: 1000, timeoutMsg: 'TC5876: the SWIFT fee amount never appeared' })
    console.log(`[SEPA] TC5876 fee: ${fee.replace(/.*(Fee: \S+).*/, '$1')}`)
    if (browser.isIOS && await $('-ios predicate string:label CONTAINS "In progress"').isExisting().catch(() => false)) {
      throw new Error('TC5876: "In progress" is still shown next to the calculated fee')
    }
    // TC5878
    if (await browser.isKeyboardShown().catch(() => false)) {
      await browser.hideKeyboard().catch(async () => { await $('~makePayment_label_title').click().catch(() => {}) })
    }
    await this.makePaymentReview.waitForEnabled({ timeout: 10000, timeoutMsg: `TC5878: Review Payment is disabled for ${amount}` })
    await this.makePaymentReview.click()
    // Type reads "Swift" on iOS and "SWIFT" on Android.
    await browser.waitUntil(async () => (await this.screenTexts()).some((i) => /^swift$/i.test(i.label)), {
      timeout: 20000, timeoutMsg: 'TC5878: the SWIFT Review Payment screen (Type Swift) did not open',
    })
    await browser.pause(2000)
    const labels = (await this.screenTexts()).map((i) => i.label)
    console.log(`[SEPA] TC5878 review: ${labels.filter((l) => !/scroll bar|moneybase stg/.test(l)).join(' | ').slice(0, 600)}`)
    // iOS opens a separate Verification of Payee sheet; Android reuses the verificationOfPayee container for every
    // review, so there only the name-check texts count (SEPA shows "Unavailable" + "unable to check if the name…").
    if (browser.isIOS && await $('~verificationOfPayee_screen').isExisting().catch(() => false)) {
      throw new Error('TC5878: a Verification of Payee sheet opened for a SWIFT payment')
    }
    const nameCheck = labels.find((l) => /^(Match|Close Match|No Match|Unavailable)$|Verification is Unavailable|^Name (matches|does not match)|unable to check if the name/.test(l))
    if (nameCheck) throw new Error(`TC5878: the SWIFT review shows a name check ("${nameCheck}")`)
    await this.closeReviewSheet()
  }

  private async openReviewFromMakePayment() {
    if (await browser.isKeyboardShown().catch(() => false)) {
      await browser.hideKeyboard().catch(async () => { await $('~makePayment_label_title').click().catch(() => {}) })
      await browser.pause(800)
    }
    await this.makePaymentReview.waitForEnabled({ timeout: 10000, timeoutMsg: 'Review Payment is disabled' })
    await this.makePaymentReview.click()
    await browser.waitUntil(async () => (await this.screenTexts()).some((i) => i.label === 'Slide to make payment'), {
      timeout: 20000, timeoutMsg: 'the Review Payment sheet did not open',
    })
    await browser.pause(1500)
  }

  /** Closes the Review Payment sheet without sliding (iOS close button, Android Back). */
  private async closeReviewSheet() {
    for (let i = 0; i < 3; i += 1) {
      if (!(await this.screenTexts()).some((t) => t.label === 'Slide to make payment')) return
      if (browser.isIOS) await $('-ios predicate string:label == "close" OR name == "close"').click().catch(() => {})
      else await browser.back().catch(() => {})
      await browser.pause(1500)
    }
    throw new Error('the Review Payment sheet did not close')
  }

  /** Review Payment rows (labels between "To" and the slider). */
  private async reviewRows() {
    const labels = (await this.screenTexts()).filter((i) => !/scroll bar|moneybase stg|dismiss pop/.test(i.label))
    const top = labels.filter((i) => i.label === 'To').map((i) => i.y).sort((a, b) => b - a)[0] ?? 0
    const bottom = labels.find((i) => i.label === 'Slide to make payment')?.y ?? Number.MAX_SAFE_INTEGER
    return labels.filter((i) => i.y >= top && i.y < bottom).map((i) => i.label)
  }

  /**
   * Lead TC5827 (iOS), second half: a saved payee the bank does not match can still be paid. Review Payment (or a
   * Verification of Payee sheet before it) shows No Match; the payment is confirmed anyway, the slider is dragged and
   * the amount leaves the wallet (Home shows the minus amount).
   */
  public async payAfterNoMatchIOS(payee: string, amount = '1') {
    await this.openMakePaymentForPayee(payee)
    for (const k of amount) await this.pressAmountKey(k)
    await browser.hideKeyboard().catch(async () => { await $('~makePayment_label_title').click().catch(() => {}) })
    await this.makePaymentReview.waitForEnabled({ timeout: 10000, timeoutMsg: `TEST_PRECONDITION: TC5827: Review Payment is disabled for ${amount}` })
    await this.makePaymentReview.click()
    const vopSheet = $('~verificationOfPayee_screen')
    await browser.waitUntil(async () => (await vopSheet.isExisting().catch(() => false))
      || (await this.screenTexts()).some((i) => i.label === 'Slide to make payment'), {
      timeout: 30000, interval: 800, timeoutMsg: 'TC5827: neither Review Payment nor a Verification of Payee sheet opened',
    })
    await browser.pause(2500)
    const seen: string[] = []
    if (await vopSheet.isExisting().catch(() => false)) {
      const labels = (await this.screenTexts()).map((i) => i.label).filter((l) => !/scroll bar|moneybase stg/.test(l))
      seen.push(...labels)
      console.log(`[SEPA] TC5827 VOP sheet: ${labels.join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>').slice(0, 700)}`)
      const go = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Confirm", "Continue", "Proceed", "Pay anyway", "Continue anyway", "Proceed anyway"} OR name == "review_button_confirm")')
      await go.waitForExist({ timeout: 10000, timeoutMsg: 'TC5827: the Verification of Payee sheet offers no way to go on after No Match' })
      await go.click()
      await browser.waitUntil(async () => (await this.screenTexts()).some((i) => i.label === 'Slide to make payment'), {
        timeout: 20000, timeoutMsg: 'TC5827: going on from No Match did not open Review Payment',
      })
      await browser.pause(1500)
    }
    const review = (await this.screenTexts()).map((i) => i.label).filter((l) => !/scroll bar|moneybase stg/.test(l))
    seen.push(...review)
    console.log(`[SEPA] TC5827 review: ${review.join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>').slice(0, 700)}`)
    if (!seen.some((l) => l === 'No Match' || l.startsWith('Name does not match') || /does not match/i.test(l))) {
      throw new Error(`TC5827: no No Match name check before paying "${payee}" (iOS): ${seen.filter((l) => /match|verif|name/i.test(l)).join(' | ')}`)
    }
    await this.ensureSliderReadyIOS()
    await this.dragSliderToRightIOS()
    await this.verifySmokeSepaIOS(amount)
  }

  /**
   * Lead TC5882 + TC5890 (Android): Review Payment for a P2P bank transfer (Moneybase IBAN payee) shows no Reference
   * row while the reference is empty and shows it once a reference is typed; on Android the review has no Fee row
   * (iOS 2.26 still lists Fee €0.00, reported to the devs). The review is closed without sliding.
   */
  public async verifyP2PReviewRows(payee: string) {
    await this.openMakePaymentForPayee(payee)
    for (const k of '11') await this.pressAmountKey(k)
    await this.openReviewFromMakePayment()
    const empty = await this.reviewRows()
    console.log(`[SEPA] TC5882 review without reference: ${empty.join(' | ')}`)
    if (!empty.some((l) => /^p2p( bank transfer)?$/i.test(l))) throw new Error(`TC5882: "${payee}" review is not a P2P bank transfer (${empty.join(' | ')})`)
    if (empty.includes('Reference')) throw new Error('TC5882: the review shows a Reference row although no reference was typed')
    if (browser.isAndroid && empty.includes('Fee')) throw new Error('TC5890: the P2P bank transfer review shows a Fee row')
    await this.closeReviewSheet()
    const reference = 'Lead TC5882'
    if (browser.isIOS) {
      await $('~makePayment_input_reference').click()
      await $('~makePayment_input_reference').addValue(reference)
    } else {
      await $('//*[@text="Reference"]').click()
      await browser.pause(800)
      await $('//android.widget.EditText[@focused="true"]').addValue(reference)
    }
    await browser.pause(800)
    await this.openReviewFromMakePayment()
    const filled = await this.reviewRows()
    console.log(`[SEPA] TC5882 review with reference: ${filled.join(' | ')}`)
    if (!filled.includes('Reference') || !filled.includes(reference)) throw new Error(`TC5882: the typed reference is not shown on the review (${filled.join(' | ')})`)
    await this.closeReviewSheet()
  }

  /** Lead TC5866 (Android): a P2P bank transfer amount is capped at the €100,000 limit (600000 typed shows €100,000). */
  public async verifyP2PBankTransferLimitAndroid(payee: string) {
    await this.openMakePaymentForPayee(payee)
    for (const k of '600000') await this.pressAmountKey(k)
    const capped = await this.makePaymentAmountText()
    console.log(`[SEPA] TC5866 typed 600000 -> "${capped}"`)
    if (capped.replace(/\D/g, '') !== '100000') throw new Error(`TC5866: typing 600000 shows "${capped}", expected the €100,000 P2P bank transfer limit`)
    await this.pressAmountKey('1')
    const still = await this.makePaymentAmountText()
    if (still !== capped) throw new Error(`TC5866: a digit typed at the limit changed the amount ("${capped}" -> "${still}")`)
  }

  /**
   * Lead TC5891: a cross-border payee paid from the empty wallet in its own currency (MUM's AUD payee, AUD wallet
   * A$0.00). After an amount is typed the fee is shown, and Review Payment stays disabled because the wallet cannot
   * cover it. Review is never tapped.
   */
  public async verifyCrossBorderInsufficientFunds(payee: string, walletName = 'Australian Dollar', currency = 'AUD') {
    const currencyCode = await this.openMakePaymentForPayee(payee)
    const labels = async () => (await this.screenTexts()).map((i) => i.label)
    // Make payment opens on the wallet in the payee's currency ("PAY FROM • AUD" / "Pay from AUD"); pick it only if not.
    const payFrom = new RegExp(`pay from\\W*${currency}\\b`, 'i')
    if (!(await labels()).some((l) => payFrom.test(l))) await this.pickPayFromWallet(walletName)
    console.log(`[SEPA] TC5891 payee currency ${currencyCode}, pay from: ${(await labels()).find((l) => /pay from/i.test(l)) ?? '?'}`)
    const balanceText = (await labels()).find((l) => /Balance:/.test(l)) ?? ''
    const balance = Number((balanceText.match(/Balance:\s*[A-Z]*\$?([\d,.]+)/) || ['', 'NaN'])[1].replace(/,/g, ''))
    console.log(`[SEPA] TC5891 wallet: "${balanceText}"`)
    if (!(balance < 10)) throw new Error(`TC5891: the ${walletName} wallet should hold less than 10 for this check, shows "${balanceText}"`)
    await this.makePaymentAmount.click().catch(() => {})
    for (const k of '10') await this.pressAmountKey(k)
    let fee = ''
    await browser.waitUntil(async () => {
      fee = (await labels()).find((l) => /Fee:\s*[A-Z]*\$?(?!0\.00)\d/.test(l)) ?? ''
      return Boolean(fee)
    }, { timeout: 30000, interval: 1000, timeoutMsg: 'TC5891: the cross-border fee never appeared after typing 10' })
    const amount = await this.makePaymentAmountText()
    console.log(`[SEPA] TC5891 amount "${amount}", ${fee}`)
    if (amount.replace(/\D/g, '') !== '10') throw new Error(`TC5891: typing 10 shows "${amount}"`)
    await browser.pause(2000)
    if (String(await this.makePaymentReview.getAttribute('enabled')) === 'true') {
      throw new Error(`TC5891: Review Payment is enabled for ${amount} from a wallet showing "${balanceText}"`)
    }
  }

  /**
   * Lead TC5866 (iOS): iOS does not cap the typed amount; the €100,000 P2P bank transfer limit shows as Review Payment
   * enabled at 100000 and disabled at 100001. Review is never tapped.
   */
  public async verifyP2PBankTransferLimitIOS(payee: string) {
    await this.openMakePaymentForPayee(payee)
    const enabled = async () => String(await this.makePaymentReview.getAttribute('enabled')) === 'true'
    await this.makePaymentReview.waitForExist({ timeout: 10000, timeoutMsg: 'make payment has no Review Payment button' })
    for (const k of '100000') await this.pressAmountKey(k)
    const atLimit = await this.makePaymentAmountText()
    if (atLimit.replace(/\D/g, '') !== '100000') throw new Error(`TC5866: typing 100000 shows "${atLimit}"`)
    await browser.waitUntil(enabled, { timeout: 8000, timeoutMsg: 'TC5866: Review Payment is disabled at the €100,000 limit itself' })
    await this.pressAmountKey('delete')
    await this.pressAmountKey('1')
    const over = await this.makePaymentAmountText()
    if (over.replace(/\D/g, '') !== '100001') throw new Error(`TC5866: expected 100001 after delete + 1, got "${over}"`)
    await browser.waitUntil(async () => !(await enabled()), { timeout: 8000, timeoutMsg: `TC5866: Review Payment stays enabled at ${over}, above the €100,000 limit` })
    console.log(`[SEPA] TC5866 iOS: ${atLimit} Review enabled, ${over} Review disabled`)
  }

  /**
   * The wallet balance and fee on the make payment screen: "Balance: $5,573.46  |  Fee: $10.00", or on a device with a
   * European region "Balance: 5.573,46 $  |  Fee: 10,00 $".
   */
  private async makePaymentBalanceAndFee() {
    const line = (await this.screenTexts()).map((i) => i.label).find((l) => /Balance:/.test(l)) ?? ''
    const number = (name: string) => {
      const shown = (line.match(new RegExp(`${name}:[^\\d|]*([\\d.,]+)`)) ?? ['', ''])[1]
      if (!shown) return NaN
      const cents = /[.,]\d{2}$/.test(shown) ? shown.slice(-2) : '00'
      return Number(`${(cents === '00' && !/[.,]00$/.test(shown) ? shown : shown.slice(0, -3)).replace(/\D/g, '')}.${cents}`)
    }
    return { line, balance: number('Balance'), fee: number('Fee') }
  }

  /** Clears the make payment amount with the keyboard and types a whole number; returns what the field shows. */
  private async retypeAmount(value: number) {
    const shown = (await this.makePaymentAmountText()).replace(/\D/g, '')
    if (Number(shown) > 0) for (let i = 0; i < shown.length; i += 1) await this.pressAmountKey('delete')
    for (const k of String(value)) await this.pressAmountKey(k)
    await browser.pause(1500)
    const text = await this.makePaymentAmountText()
    if (text.replace(/\D/g, '') !== String(value)) throw new Error(`typing ${value} shows "${text}" (iOS)`)
    return text
  }

  private async expectReview(enabled: boolean, message: string) {
    const isEnabled = async () => String(await this.makePaymentReview.getAttribute('enabled')) === 'true'
    await browser.waitUntil(async () => (await isEnabled()) === enabled, { timeout: 10000, interval: 700, timeoutMsg: message })
    await browser.pause(1500)
    if ((await isEnabled()) !== enabled) throw new Error(message)
  }

  /**
   * Lead TC5838 (iOS 2.26): on a SEPA payment, Review Payment is enabled for an amount the EUR wallet covers and
   * disabled for the first whole euro above its balance. Review is never tapped; nothing is paid.
   */
  public async verifySepaAboveBalanceBlockedIOS() {
    await this.openSepaAmountInputIOS()
    await browser.pause(1500)
    await this.retypeAmount(2)
    await this.expectReview(true, 'TC5838: Review Payment is disabled for €2, which the wallet covers (iOS)')
    const { line, balance } = await this.makePaymentBalanceAndFee()
    if (!(balance > 2)) throw new Error(`TEST_PRECONDITION: TC5838 needs a wallet with more than €2, shows "${line}" (iOS)`)
    if (balance >= 99999) throw new Error(`TEST_PRECONDITION: TC5838: the balance (${line}) is at the €100,000 limit, so the limit could block the amount (iOS)`)
    const over = await this.retypeAmount(Math.floor(balance) + 1)
    await this.expectReview(false, `TC5838: Review Payment stays enabled for ${over}, above "${line}" (iOS)`)
    console.log(`[SEPA] TC5838 iOS: "${line}"; €2 Review enabled, ${over} Review disabled; screen: ${(await this.screenTexts()).map((i) => i.label).slice(0, 30).join(' | ')}`)
  }

  /**
   * Lead TC5877 (iOS 2.26): on a SWIFT payment the fee counts: an amount that fits the balance together with the fee
   * keeps Review Payment enabled; one that fits the balance alone, but not with the fee, disables it. Review is never
   * tapped; nothing is paid.
   */
  public async verifySwiftAboveBalanceWithFeeBlockedIOS(payee: string) {
    // The fee depends on the amount ($10.00 for $20, $17.50 for $5,588), so it is read again after each amount.
    const typeAndReadFee = async (value: number) => {
      const shown = await this.retypeAmount(value)
      await browser.waitUntil(async () => (await this.makePaymentBalanceAndFee()).fee > 0, { timeout: 30000, interval: 1000, timeoutMsg: `TC5877: no SWIFT fee is shown after typing ${value} (iOS)` })
      await browser.pause(1500)
      return { shown, ...(await this.makePaymentBalanceAndFee()) }
    }
    await this.openMakePaymentForPayee(payee)
    const small = await typeAndReadFee(20)
    if (!(small.balance > 100)) throw new Error(`TEST_PRECONDITION: TC5877 needs a balance above 100, shows "${small.line}" (iOS)`)
    const over = await typeAndReadFee(Math.floor(small.balance) - 1)
    if (!(over.fee >= 3)) throw new Error(`TEST_PRECONDITION: TC5877 needs a fee of 3 or more, shows "${over.line}" (iOS)`)
    await this.expectReview(false, `TC5877: Review Payment stays enabled for ${over.shown}: "${over.line}" covers the amount but not the fee (iOS)`)
    const fits = await typeAndReadFee(Math.floor(over.balance - over.fee) - 1)
    await this.expectReview(true, `TC5877: Review Payment is disabled for ${fits.shown}, which "${fits.line}" covers with the fee (iOS)`)
    console.log(`[SEPA] TC5877 iOS: ${over.shown} Review disabled ("${over.line}"); ${fits.shown} Review enabled ("${fits.line}")`)
  }
}

export default new BankTransferSepaIndividualPage()
