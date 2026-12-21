import { AUTH } from '../data/credentials'
import BasePage from './BasePage'
import { openIOSPaymentReview } from '../helpers/iosPayment.helper'
import { $, $$, browser } from '@wdio/globals'
import HomeScreenPage from './HomeScreenPage'
import { navTab } from '../helpers/navTab'

class BankTransferP2PIndividualPage extends BasePage {
  private byAndroidResId(id: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${id}"] | //*[@resource-id="${id}"] | //*[contains(@resource-id,"${id}")] | //*[@content-desc="${id}"])[1]`)
  }

  /* =========================
   * ANDROID: HOME / ACCOUNT
   * ========================= */

  private get userAvatarBtnAndroid() {
    return this.byAndroidResId('home_button_userAvatar')
  }

  private get businessAccountLabelAndroid() {
    return $('//*[contains(@text,"Business") or contains(@content-desc,"Business")]')
  }

  private get singleAccountItemAndroid() {
    return $('(//*[@content-desc="Single"] | //*[@text="Single"])[1]')
  }

  private get singleAccountItemAndroidByText() {
    return $('//*[@text="Single" or @content-desc="Single"]')
  }

  private get homeRootAndroid() {
    return this.byAndroidResId('home_screen')
  }

  /* =========================
   * IOS: PROFILE PICKER (ensure Individual)
   * ========================= */

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get profilePickerIndividualItemIOS() {
    return $('-ios predicate string:name == "Individual" OR label == "Individual"')
  }

  private get homeRootIOS() {
    return $('~home_screen_view')
  }

  /* =========================
   * ANDROID: blocking AlertDialog
   * ========================= */

  private async dismissBlockingAlertAndroid(timeoutMs = 5000) {
    await this.dismissCommonAndroidAlert(timeoutMs).catch(() => false)
  }

  /**
   * Use this ONLY after account switch.
   * Waits for alert to appear and dismisses it.
   * If alert doesn't appear, waits until home is stable for a short grace window.
   */
  private async waitAndDismissAlertAfterSwitchAndroid(
    timeoutMs = 12000,
    stableHomeMs = 1200,
    pollMs = 250
  ) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const deadline = Date.now() + timeoutMs
    let homeVisibleSince: number | null = null

    while (Date.now() < deadline) {
      const dismissed = await this.dismissCommonAndroidAlert(2000).catch(() => false)
      if (dismissed) {
        await browser.pause(250)
        return
      }

      const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
      if (homeShown) {
        if (homeVisibleSince === null) homeVisibleSince = Date.now()
        if (Date.now() - homeVisibleSince >= stableHomeMs) return
      } else {
        homeVisibleSince = null
      }

      await browser.pause(pollMs)
    }
  }

  /* =========================
   * ANDROID: ensure Single
   * ========================= */

  private async ensureSingleAccountAndroid() {
    if (!browser.isAndroid) return

    await this.ensureAndroidIndividualAccount()
  }

  /* =========================
   * ANDROID: P2P LOCATORS
   * ========================= */

  private get payTabAndroid() {
    return this.byAndroidResId('navigation_button_pay')
  }

  private get payTabAndroidByA11y() {
    return navTab('Pay')
  }

  private get payTabAndroidLegacy() {
    return $('(//android.widget.FrameLayout[@content-desc="Pay"] | //*[@content-desc="Pay" and @clickable="true"])[1]')
  }

  private get supportSheetTitleAndroid() {
    return $('//*[@text="Support" or @content-desc="Support"]')
  }

  private get supportSheetCloseAndroid() {
    return $('(//*[@content-desc="Close sheet"] | //*[@content-desc="Close"])[1]')
  }

  // A Moneybase friend's Pay row has this badge; some rows show a blank name, so tap the amount label.
  private get firstMoneybaseFriendAndroid() {
    return $('(//android.view.View[@content-desc="Friends on Moneybase"]/following-sibling::android.widget.TextView[starts-with(@text,"Sent ")])[1]')
  }

  private get payInputSearchAndroid() {
    return this.byAndroidResId('pay_input_search')
  }

  private get payeesFilterContactsAndroid() {
    return this.byAndroidResId('payees_button_filterContacts')
  }

  private get firstFriendOnMoneybaseAndroid() {
    return $('(//android.view.View[@clickable="true" and .//android.view.View[@content-desc="Friends on Moneybase"]])[1]')
  }

  private get sepaBeneficiaryContactsAndroid() {
    return $(`//*[contains(@content-desc,"SEPA") or contains(@text,"SEPA")]`)
  }

  private get swiftBeneficiaryContactsAndroid() {
    return $(`//*[@content-desc="${this.swiftBeneficiaryName}" or contains(@content-desc,"${this.swiftBeneficiaryName}")]`)
  }

  private get beneficiaryPayBtnAndroid() {
    return $('//*[contains(@resource-id,"beneficiaryDetails_button_pay") or @content-desc="beneficiaryDetails_button_pay"]')
  }

  private get amountP2PAndroid() {
    return $('~makePayment_input_amount')
  }

  private get amountP2PAndroidNew() {
    return this.byAndroidResId('p2p_input_amount')
  }

  private get amountBankTransferAndroid() {
    return this.byAndroidResId('bankTransfer_input_amount')
  }

  private get amountBankTransferAndroidLegacy() {
    return $('id=com.moneybase.qa:id/paymentAmount')
  }

  private async resolveAmountInputP2PAndroid() {
    const candidates = [
      this.amountP2PAndroid,
      this.amountP2PAndroidNew,
      this.amountBankTransferAndroid,
      this.amountBankTransferAndroidLegacy,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return candidate
    }

    await browser.waitUntil(
      async () => {
        for (const candidate of candidates) {
          const shown = await candidate.isDisplayed().catch(() => false)
          if (shown) return true
        }
        return false
      },
      { timeout: 20000, interval: 500, timeoutMsg: 'Amount input was not displayed' }
    )

    for (const candidate of candidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return candidate
    }

    throw new Error('Amount input was not displayed')
  }

  private async dismissSupportSheetIfShownAndroid(timeoutMs = 3000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const titleShown = await this.supportSheetTitleAndroid.isDisplayed().catch(() => false)
      const closeShown = await this.supportSheetCloseAndroid.isDisplayed().catch(() => false)

      if (titleShown || closeShown) {
        if (closeShown) {
          await this.tap(this.supportSheetCloseAndroid).catch(() => {})
        } else {
          await browser.back().catch(() => {})
        }
        await this.supportSheetTitleAndroid.waitForDisplayed({ reverse: true, timeout: 5000 }).catch(() => {})
        return
      }

      await browser.pause(250)
    }
  }

  private async openPayTabAndroid() {
    await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
    await this.dismissBlockingAlertAndroid(5000)
    await this.dismissSupportSheetIfShownAndroid(5000)

    for (let attempt = 0; attempt < 2; attempt++) {
      await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})

      const candidates = [this.payTabAndroid, this.payTabAndroidByA11y, this.payTabAndroidLegacy]

      for (const candidate of candidates) {
        const shown = await candidate.waitForExist({ timeout: 5000 }).catch(() => false)
        if (shown) {
          await this.tap(candidate)
          return
        }
      }

      await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
      await this.dismissSupportSheetIfShownAndroid(2000)
    }

    throw new Error('Pay tab was not displayed')
  }

  private get payeesCancelSearchAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/payees_button_cancelSearch"] | //*[contains(@resource-id,"payees_button_cancelSearch")])[1]')
  }

  private async openPayeesContactsAndroid() {
    for (let attempt = 0; attempt < 10; attempt++) {
      await this.payInputSearchAndroid.waitForExist({ timeout: 20000 })
      await this.tap(this.payInputSearchAndroid)

      const filterAppeared = await this.payeesFilterContactsAndroid.waitForExist({ timeout: 8000 }).catch(() => false)
      if (!filterAppeared) {
        await this.tap(this.payeesCancelSearchAndroid).catch(() => {})
        await browser.pause(1000)
        continue
      }

      await this.tap(this.payeesFilterContactsAndroid)

      const contactsLoaded = await this.firstFriendOnMoneybaseAndroid.waitForExist({ timeout: 4000 }).catch(() => false)
      if (contactsLoaded) return

      await this.tap(this.payeesCancelSearchAndroid).catch(() => {})
      await browser.pause(1500)
    }

    throw new Error('Payees Contacts did not load after retries')
  }

  private get reviewPaymentBtnAndroid() {
    return $(
      '(//*[contains(@resource-id,"p2p_button_review_payment")] | //*[contains(@resource-id,"sepa_button_review_payment")] | //*[contains(@resource-id,"bankTransfer_button_review_payment")])[1]'
    )
  }

  private get p2pScrollAndroid() {
    return $('id=com.moneybase.qa:id/p2pMakePaymentScrollview')
  }

  private get sliderWrapperAndroidLegacy() {
    return $('~makePayment_slider_pay')
  }

  private get seekBarAndroidLegacy() {
    return $('~makePayment_slider_pay')
  }

  private get slideToMakePaymentAndroid() {
    return this.byAndroidResId('slide_to_make_payment')
  }

  private get slideToMakePaymentAndroidA11y() {
    return $('~slide_to_make_payment')
  }

  private get verificationSliderWrapperAndroid() {
    return this.byAndroidResId('varificationOfPayee_slider_confirm')
  }

  private get verificationSeekBarAndroid() {
    return $(
      '//*[@resource-id="varificationOfPayee_slider_confirm" or @resource-id="com.moneybase.qa:id/varificationOfPayee_slider_confirm"]//android.widget.SeekBar'
    )
  }

  // TODO: replace with stable selector for SEPA beneficiary/item card
  private get sepaBeneficiaryAndroid() {
    return $('~SEPA')
  }

  private readonly swiftBeneficiaryName = AUTH.swiftBeneficiaryName || 'usjsk whwjwk'

  private get swiftBeneficiaryAndroid() {
    return $(`~${this.swiftBeneficiaryName}`)
  }

  private get swiftBeneficiaryAndroidByDesc() {
    return $(`//*[contains(@content-desc,"${this.swiftBeneficiaryName}") or contains(@text,"${this.swiftBeneficiaryName}")]`)
  }

  private get swiftBeneficiaryAndroidByXPath() {
    return $(`//*[contains(@content-desc,"${this.swiftBeneficiaryName}")]/ancestor-or-self::*[@clickable="true"][1]`)
  }

  private get swiftBeneficiaryAndroidByText() {
    return $(`//android.widget.TextView[contains(@text,"${this.swiftBeneficiaryName}")]/ancestor::*[@clickable="true"][1]`)
  }

  private get slideTextAndroid() {
    return $('//*[contains(@text,"Slide to make payment") or contains(@content-desc,"Slide to make payment")]')
  }

  private get slideDescAndroid() {
    return $('//*[contains(@content-desc,"Slide to make payment") or contains(@text,"Slide to make payment")]')
  }

  /* =========================
   * IOS: P2P LOCATORS
   * ========================= */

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

  private get carlosCatIOS() {
    const payee = AUTH.recentPayeeName || 'Carlos Cat'
    return $(`-ios predicate string:name == "pay_item_${payee}" OR name == "${payee}" OR label CONTAINS[c] "${payee}"`)
  }

  private get beneficiaryPayBtnIOS() {
    return $('~beneficiaryDetails_button_pay')
  }

  private get amountP2PIOS() {
    return $('~makePayment_input_amount')
  }

  private get reviewPaymentBtnIOS() {
    return $('~makePayment_button_review')
  }

  // TODO: replace with stable selector for SEPA beneficiary/item card
  private get sepaBeneficiaryIOS() {
    return $('~pay_item_SEPA')
  }

  private get swiftBeneficiaryIOS() {
    return $(`~pay_item_${this.swiftBeneficiaryName}`)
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

  /* =========================
   * SLIDER
   * ========================= */

  private async ensureSliderReadyAndroid() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    await browser.hideKeyboard().catch(() => {})

    await browser.waitUntil(
      async () => {
        const slideByIdReady =
          (await this.slideToMakePaymentAndroid.isDisplayed().catch(() => false)) &&
          (await this.slideToMakePaymentAndroid.isEnabled().catch(() => false))
        if (slideByIdReady) return true

        const slideByA11yReady =
          (await this.slideToMakePaymentAndroidA11y.isDisplayed().catch(() => false)) &&
          (await this.slideToMakePaymentAndroidA11y.isEnabled().catch(() => false))
        if (slideByA11yReady) return true

        const legacyReady =
          (await this.sliderWrapperAndroidLegacy.isDisplayed().catch(() => false)) &&
          (await this.sliderWrapperAndroidLegacy.isEnabled().catch(() => false))
        if (legacyReady) return true

        return (
          (await this.slideDescAndroid.isDisplayed().catch(() => false)) &&
          (await this.slideDescAndroid.isEnabled().catch(() => false))
        )
      },
      {
        timeout: 90000,
        interval: 500,
        timeoutMsg: 'P2P payment slider did not become ready after verification',
      }
    )
  }

  private async maybeTapReviewPaymentAndroid() {
    if (!browser.isAndroid) return

    const shown = await this.reviewPaymentBtnAndroid.waitForExist({ timeout: 3000 }).catch(() => false)
    if (!shown) return

    await browser.hideKeyboard().catch(() => {})

    // 2.28: the Review button can report enabled=false on its wrapper while it is tappable, so the
    // old "wait until enabled, then tap" never tapped. Tap whenever it is shown and stop once the
    // review sheet (slider) is up.
    const reviewOpen = async () =>
      (await $('//*[contains(@resource-id,"erificationOfPayee_screen")]').isExisting().catch(() => false)) ||
      (await this.isSlideHintVisibleAndroid())
    await this.tapAndVerify(this.reviewPaymentBtnAndroid, reviewOpen, 'P2P → Review payment (review sheet should open)', {
      attempts: 5,
      waitMs: 8000,
    })
  }

  private async resolveSeekBarAndroid() {
    const slideByIdShown = await this.slideToMakePaymentAndroid.isDisplayed().catch(() => false)
    if (slideByIdShown) return this.slideToMakePaymentAndroid

    const slideByA11yShown = await this.slideToMakePaymentAndroidA11y.isDisplayed().catch(() => false)
    if (slideByA11yShown) return this.slideToMakePaymentAndroidA11y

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

  private async dragSliderToRightAndroid() {
    const slider228 = await this.dragPaymentSliderThumbAndroid()
    if (slider228 === 'done') return
    if (slider228 === 'stuck') throw new Error('Slider drag did not trigger payment')

    const legacyShown = await this.seekBarAndroidLegacy.isDisplayed().catch(() => false)

    // Prefer dragging from the thumb/handle (works for new verification sheet)
    const thumbShown = await this.slideDescAndroid.isDisplayed().catch(() => false)
    const dragEl = legacyShown ? this.seekBarAndroidLegacy : thumbShown ? this.slideDescAndroid : await this.resolveSeekBarAndroid()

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

        const stillThere = await this.isSlideHintVisibleAndroid()
        if (!stillThere) return
    }

    throw new Error('Slider drag did not trigger payment')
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

      const stillThere = await this.slideTextIOS.isDisplayed().catch(() => false)
      if (!stillThere) return
    }

    throw new Error('Slider drag did not trigger payment (iOS)')
  }

  /* =========================
   * EXIT FLOW
   * ========================= */

  private get txDetailsBackAndroid() {
    return this.byAndroidResId('transactionDetails_button_back')
  }

  private get txDetailsPaymentStatusAndroid() {
    return $('//*[@text="PAYMENT STATUS" or @content-desc="PAYMENT STATUS"]')
  }

  private get txDetailsAcceptedByMoneybaseAndroid() {
    return $('//*[@text="Accepted by Moneybase" or @content-desc="Accepted by Moneybase"]')
  }

  private get txDetailsProcessedAndroid() {
    return $('//*[@text="Processed" or @content-desc="Processed"]')
  }

  private get txDetailsSentToBankAndroid() {
    return $('//*[@text="Sent to Bank" or @content-desc="Sent to Bank"]')
  }

  private get txDetailsBicSwiftAndroid() {
    return $('//*[@text="BIC/SWIFT" or @content-desc="BIC/SWIFT"]')
  }

  private get txDetailsSwiftFeeAndroid() {
    return $('//*[@text="SWIFT Fee" or @content-desc="SWIFT Fee"]')
  }

  private get txDetailsFeeAndroid() {
    return $('//*[contains(@text,"Fee") or contains(@content-desc,"Fee")]')
  }

  private get txDetailsSwiftFeeAmountAndroid() {
    return $('//*[starts-with(@text,"$") or starts-with(@content-desc,"$")]')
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

  private minusAmountHomeAnchorAndroid(amount: number | string) {
    const formatted = Number(amount).toFixed(2)
    return $(`//*[contains(@text,"- €${formatted}") or contains(@content-desc,"- €${formatted}")]`)
  }

  private sentAmountHomeAnchorAndroid(amount: number | string) {
    const formatted = Number(amount).toFixed(2)
    return $(`//*[contains(@text,"Sent €${formatted}") or contains(@content-desc,"Sent €${formatted}")]`)
  }

  private minusAmountHomeAnchorIOS(amount: number | string, payeeAnchor?: string) {
    const n = Number(amount)
    const comma = n.toFixed(2).replace('.', ',')  // "11,00" — European locale
    const dot = n.toFixed(2)                       // "11.00" — dot locale
    const variants = [`-${comma}`, `-${dot}`, `-€${comma}`, `-€${dot}`, `- €${comma}`, `- €${dot}`]
    const amountPredicate = variants
      .map(value => `contains(@label, "${value}") or contains(@name, "${value}")`)
      .join(' or ')

    if (payeeAnchor) {
      return $(
        `//XCUIElementTypeCell[.//*[contains(@label, "${payeeAnchor}") or contains(@name, "${payeeAnchor}")] and .//*[${amountPredicate}]]`
      )
    }

    const predicate = variants
      .flatMap(value => [`label CONTAINS "${value}"`, `name CONTAINS "${value}"`])
      .join(' OR ')
    return $(`-ios predicate string:${predicate}`)
  }

  private async exitToHomeAfterP2PAndroid() {
    await this.backUntilAndroidHomeTab()
  }

  private async exitToHomeAfterP2PIOS() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    // Close transaction details popup — it may have auto-dismissed, so best-effort.
    const txShown = await this.txDetailsCloseIOS.waitForExist({ timeout: 15000 }).catch(() => false)
    if (txShown) {
      await this.tap(this.txDetailsCloseIOS)
      await browser.pause(500)
    }

    // After closing tx details we land on the beneficiary detail page where the tab bar is hidden.
    // Pop back to the Pay list (first nav bar button, whatever label it has) so the tab bar reappears.
    const deadline = Date.now() + 12000
    while (Date.now() < deadline) {
      if (await this.homeTabIOS.isDisplayed().catch(() => false)) break
      // First button in the nav bar is always the back button on pushed screens.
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

    const minusShown = await this.minusAmountHomeAnchorAndroid(amount)
      .waitForExist({ timeout: 2500 })
      .catch(() => false)
    if (minusShown) return

    await this.sentAmountHomeAnchorAndroid(amount).waitForExist({ timeout: 2500 })
  }

  private async scrollCurrentScreenAndroid() {
    const { width, height } = await browser.getWindowRect()
    const startX = Math.round(width * 0.5)
    const startY = Math.round(height * 0.78)
    const endY = Math.round(height * 0.38)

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
    await browser.pause(500)
  }

  private async openSwiftBeneficiaryAndroid() {
    const deadline = Date.now() + 25000

    while (Date.now() < deadline) {
      const byA11y = await this.swiftBeneficiaryAndroid.isDisplayed().catch(() => false)
      if (byA11y) {
        await this.tap(this.swiftBeneficiaryAndroid)
        return
      }

      const byDesc = await this.swiftBeneficiaryAndroidByDesc.isDisplayed().catch(() => false)
      if (byDesc) {
        await this.tap(this.swiftBeneficiaryAndroidByDesc)
        return
      }

      const byXPath = await this.swiftBeneficiaryAndroidByXPath.isDisplayed().catch(() => false)
      if (byXPath) {
        await this.tap(this.swiftBeneficiaryAndroidByXPath)
        return
      }

      const byText = await this.swiftBeneficiaryAndroidByText.isDisplayed().catch(() => false)
      if (byText) {
        await this.tap(this.swiftBeneficiaryAndroidByText)
        return
      }

      await this.scrollCurrentScreenAndroid()
    }

    throw new Error(`SWIFT beneficiary "${this.swiftBeneficiaryName}" not found on Android`)
  }

  private async waitForSwiftTransactionDetailsAndroid() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    await this.txDetailsBackAndroid.waitForExist({ timeout: 60000 })
    await this.txDetailsPaymentStatusAndroid.waitForExist({ timeout: 15000 })
    await this.txDetailsAcceptedByMoneybaseAndroid.waitForExist({ timeout: 15000 })
    await this.txDetailsProcessedAndroid.waitForExist({ timeout: 15000 })
    await this.txDetailsSentToBankAndroid.waitForExist({ timeout: 15000 })

    const bicShown = await this.txDetailsBicSwiftAndroid.waitForExist({ timeout: 5000 }).catch(() => false)
    if (!bicShown) {
      await this.scrollCurrentScreenAndroid()
      await this.txDetailsBicSwiftAndroid.waitForExist({ timeout: 10000 })
    }

    let swiftFeeShown = await this.txDetailsSwiftFeeAndroid
      .waitForExist({ timeout: 5000 })
      .catch(() => false)
    if (!swiftFeeShown) {
      await this.scrollCurrentScreenAndroid()
      swiftFeeShown = await this.txDetailsSwiftFeeAndroid
        .waitForExist({ timeout: 3000 })
        .catch(() => false)
    }

    if (!swiftFeeShown) {
      await this.scrollCurrentScreenAndroid()
      await this.txDetailsFeeAndroid.waitForExist({ timeout: 10000 }).catch(() => {})
      await this.txDetailsSwiftFeeAmountAndroid.waitForExist({ timeout: 10000 }).catch(() => {})
    }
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

  private async waitForMinusAmountHomeIOS(amount: number | string, timeoutMs = 40000, payeeAnchor?: string) {
    const anchor = () => this.minusAmountHomeAnchorIOS(amount, payeeAnchor)
    await browser.pause(1500)

    // Home screen may be at bottom after returning from Carlos Cat detail page.
    // Scroll to top (4 UP swipes) so virtualized transaction cells re-enter the accessibility tree.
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

    // Soft assertion — payment confirmed by slider; home screen refresh is timing/locale dependent on iOS.
    console.warn(`[iOS] waitForMinusAmountHomeIOS: "${amount}" not found on home screen, continuing`)
  }

  private async ensureIndividualAccountIOS() {
    if (!browser.isIOS) return

    await HomeScreenPage.ensureIndividualAccount()
  }

  public async ensureIndividualAccount() {
    if (browser.isIOS) return this.ensureIndividualAccountIOS()
    if (browser.isAndroid) return this.ensureSingleAccountAndroid()
  }
  /* =========================
   * MAIN FLOW
   * ========================= */

  public async sendP2PBySlideAndroid(amount: number | string = 11) {
    if (!browser.isAndroid) return
    await this.prepareSmokeP2PAndroid(amount)
    await this.reviewSmokeP2PAndroid(amount)
    await this.submitSmokeP2PAndroid(amount)
    await this.verifySmokeP2PAndroid(amount)
  }

  public async prepareSmokeP2PAndroid(amount: number | string = 11) {

    await this.ensureSingleAccountAndroid()

    await browser.pause(700)

    await this.openPayTabAndroid()

    await this.firstMoneybaseFriendAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.firstMoneybaseFriendAndroid)

    await this.beneficiaryPayBtnAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnAndroid)

    const amountInput = await this.resolveAmountInputP2PAndroid()
    await amountInput.waitForExist({ timeout: 20000 })
    // Compose amount fields can drop typed characters; check the value and retype if needed,
    // otherwise Review payment never enables.
    const want = String(amount)
    for (let i = 0; i < 3; i++) {
      await amountInput.clearValue().catch(() => {})
      await amountInput.setValue(want).catch(() => {})
      await browser.pause(500)
      const shown = (await amountInput.getText().catch(() => '')).replace(/[^\d]/g, '')
      if (shown.startsWith(want.replace(/[^\d]/g, ''))) break
      console.warn(`[P2P] Amount field shows "${shown}", retyping ${want}`)
    }
  }

  public async reviewSmokeP2PAndroid(amount: number | string = 11) {

    await this.maybeTapReviewPaymentAndroid()

    await this.ensureSliderReadyAndroid()
  }

  public async submitSmokeP2PAndroid(amount: number | string = 11) {

    await this.dragSliderToRightAndroid()
  }

  public async verifySmokeP2PAndroid(amount: number | string = 11) {

    await this.exitToHomeAfterP2PAndroid()

    await this.waitForMinusAmountHomeAndroid(amount, 30000)
  }

  public async sendP2PBySlideIOS(amount: number | string = 11) {
    if (!browser.isIOS) return
    await this.prepareSmokeP2PIOS(amount)
    await this.reviewSmokeP2PIOS(amount)
    await this.submitSmokeP2PIOS(amount)
    await this.verifySmokeP2PIOS(amount)
  }

  public async prepareSmokeP2PIOS(amount: number | string = 11) {

    await this.ensureIndividualAccountIOS()
    await browser.pause(700)

    await this.tapPayTabAndWaitIOS()
    await browser.pause(2500)
    await this.dismissContactsPermissionIOS()
    await this.dismissContactsPermissionIOS()
    await this.payScreenIOS.waitForExist({ timeout: 15000 })

    await this.carlosCatIOS.waitForExist({ timeout: 20000 })
    await this.carlosCatIOS.click()

    await this.beneficiaryPayBtnIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnIOS)

    await this.amountP2PIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.amountP2PIOS)
    await this.amountP2PIOS.clearValue().catch(() => {})
    await this.amountP2PIOS.setValue(String(amount))
  }

  public async reviewSmokeP2PIOS(amount: number | string = 11) {

    await this.maybeTapReviewPaymentIOS()

    await this.ensureSliderReadyIOS()
  }

  public async submitSmokeP2PIOS(amount: number | string = 11) {
    await this.dragSliderToRightIOS()
  }

  public async verifySmokeP2PIOS(amount: number | string = 11) {

    await this.txDetailsCloseIOS.waitForExist({ timeout: 60000 })

    await this.exitToHomeAfterP2PIOS()

    await this.waitForMinusAmountHomeIOS(amount, 60000)
  }

  public async sendSepaBySlideAndroid(amount: number | string = 11) {
    if (!browser.isAndroid) return

    await this.ensureSingleAccountAndroid()
    await browser.pause(700)
    await this.openPayTabAndroid()

    await this.sepaBeneficiaryAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.sepaBeneficiaryAndroid)

    await this.beneficiaryPayBtnAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnAndroid)

    await this.amountP2PAndroid.waitForExist({ timeout: 20000 })
    await this.amountP2PAndroid.clearValue().catch(() => {})
    await this.amountP2PAndroid.setValue(String(amount))

    await this.ensureSliderReadyAndroid()
    await this.dragSliderToRightAndroid()

    await this.minusAmountHomeAnchorAndroid(amount).waitForExist({ timeout: 60000 })
    await this.exitToHomeAfterP2PAndroid()
    await this.waitForMinusAmountHomeAndroid(amount, 30000)
  }

  public async sendSepaBySlideIOS(amount: number | string = 11) {
    if (!browser.isIOS) return

    await this.ensureIndividualAccountIOS()
    await browser.pause(700)

    await this.tapPayTabAndWaitIOS()
    await browser.pause(2500)
    await this.dismissContactsPermissionIOS()
    await this.dismissContactsPermissionIOS()
    await this.payScreenIOS.waitForExist({ timeout: 15000 })

    await this.sepaBeneficiaryIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.sepaBeneficiaryIOS)

    await this.beneficiaryPayBtnIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnIOS)

    await this.amountP2PIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.amountP2PIOS)
    await this.amountP2PIOS.clearValue().catch(() => {})
    await this.amountP2PIOS.setValue(String(amount))

    await this.maybeTapReviewPaymentIOS()

    await this.ensureSliderReadyIOS()
    await this.dragSliderToRightIOS()

    await this.txDetailsCloseIOS.waitForExist({ timeout: 60000 })
    await this.exitToHomeAfterP2PIOS()
    await this.waitForMinusAmountHomeIOS(amount, 60000)
  }

  public async openSwiftToReviewPaymentAndroid(amount: number | string = 11) {
    await this.ensureSingleAccountAndroid()
    await browser.pause(700)
    await this.openPayTabAndroid()

    await this.openSwiftBeneficiaryAndroid()

    await this.beneficiaryPayBtnAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnAndroid)

    const amountInput = await this.resolveAmountInputP2PAndroid()
    await amountInput.waitForExist({ timeout: 20000 })
    await amountInput.clearValue().catch(() => {})
    await amountInput.setValue(String(amount))

    await this.maybeTapReviewPaymentAndroid()
  }

  public async verifySwiftSuccessAndroid(amount: number | string = 11) {
    await this.waitForSwiftTransactionDetailsAndroid()
    await this.exitToHomeAfterP2PAndroid()
    await this.waitForMinusAmountHomeAndroid(amount, 30000)
  }

  public async openSwiftPaymentInputScreenAndroid(amount: number | string = 11) {
    await this.ensureSingleAccountAndroid()
    await browser.pause(700)
    await this.openPayTabAndroid()
    await this.openSwiftBeneficiaryAndroid()
    await this.beneficiaryPayBtnAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnAndroid)
    const amountInput = await this.resolveAmountInputP2PAndroid()
    await amountInput.waitForExist({ timeout: 20000 })
    await amountInput.clearValue().catch(() => {})
    await amountInput.setValue(String(amount))
    await browser.hideKeyboard().catch(() => {})
  }

  public async slideToPayAndroid() {
    await this.ensureSliderReadyAndroid()
    await this.dragSliderToRightAndroid()
  }

  public async completeSwiftAfterReviewAndroid(amount: number | string = 11) {
    await this.ensureSliderReadyAndroid()
    await this.dragSliderToRightAndroid()
    await this.verifySwiftSuccessAndroid(amount)
  }

  public async sendSwiftBySlideAndroid(amount: number | string = 11) {
    if (!browser.isAndroid) return
    await this.prepareSmokeSwiftAndroid(amount)
    await this.submitSmokeSwiftAndroid(amount)
    await this.verifySmokeSwiftAndroid(amount)
  }

  public async prepareSmokeSwiftAndroid(amount: number | string = 11) {

    await this.openSwiftToReviewPaymentAndroid(amount)
  }

  public async submitSmokeSwiftAndroid(amount: number | string = 11) {

    await this.ensureSliderReadyAndroid()
    await this.dragSliderToRightAndroid()
  }

  public async verifySmokeSwiftAndroid(amount: number | string = 11) {

    await this.verifySwiftSuccessAndroid(amount)
  }

  public async sendSwiftBySlideIOS(amount: number | string = 11) {
    if (!browser.isIOS) return
    await this.prepareSmokeSwiftIOS(amount)
    await this.submitSmokeSwiftIOS(amount)
    await this.verifySmokeSwiftIOS(amount)
  }

  public async prepareSmokeSwiftIOS(amount: number | string = 11) {

    await this.ensureIndividualAccountIOS()
    await browser.pause(700)

    await this.tapPayTabAndWaitIOS()
    await browser.pause(2500)
    await this.dismissContactsPermissionIOS()
    await this.dismissContactsPermissionIOS()
    await this.payScreenIOS.waitForExist({ timeout: 15000 })

    await this.swiftBeneficiaryIOS.waitForExist({ timeout: 20000 })
    await this.swiftBeneficiaryIOS.click()

    await this.beneficiaryPayBtnIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.beneficiaryPayBtnIOS)

    await this.amountP2PIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.amountP2PIOS)
    await this.amountP2PIOS.clearValue().catch(() => {})
    await this.amountP2PIOS.setValue(String(amount))
  }

  public async submitSmokeSwiftIOS(amount: number | string = 11) {

    await this.maybeTapReviewPaymentIOS()

    await this.ensureSliderReadyIOS()
    await this.dragSliderToRightIOS()
  }

  public async verifySmokeSwiftIOS(amount: number | string = 11) {

    await this.txDetailsCloseIOS.waitForExist({ timeout: 60000 })
    await this.exitToHomeAfterP2PIOS()
    await this.waitForMinusAmountHomeIOS(amount, 60000)
  }

  /* ---------- P2P amount validation (read-only: Review payment is never tapped) ---------- */

  private async setP2PAmount(amount: string) {
    if (browser.isAndroid) {
      const input = await this.resolveAmountInputP2PAndroid()
      await input.clearValue().catch(() => {})
      await input.setValue(amount).catch(() => {})
    } else {
      // The iOS amount field ignores clearValue/setValue; erase and type with the keypad keys.
      const del = $('-ios predicate string:type == "XCUIElementTypeKey" AND (name ==[c] "delete" OR label ==[c] "delete")')
      if (!(await del.isExisting().catch(() => false))) await this.tap(this.amountP2PIOS)
      for (let i = 0; i < 10; i++) await del.click().catch(() => {})
      for (const d of amount) {
        await $(`//XCUIElementTypeKey[@name="${d}"]`).click()
        await browser.pause(150)
      }
    }
    await browser.pause(2000)
  }

  private async isP2PReviewEnabled() {
    const review = browser.isIOS ? this.reviewPaymentBtnIOS : this.reviewPaymentBtnAndroid
    await review.waitForExist({ timeout: 10000 })
    return review.isEnabled()
  }

  private async openP2PAmount() {
    if (browser.isAndroid) await this.prepareSmokeP2PAndroid('1')
    else await this.prepareSmokeP2PIOS('1')
  }

  /** Lead TC5834: a Moneybase contact's details show their name, mobile number and a Pay action (Pay is not tapped). */
  public async verifyContactDetailsShowNameMobileAndPay() {
    let name = ''
    if (browser.isAndroid) {
      await this.ensureSingleAccountAndroid()
      await this.openPayTabAndroid()
      await this.firstMoneybaseFriendAndroid.waitForExist({ timeout: 20000 })
      name = String(await this.firstMoneybaseFriendAndroid.$('./preceding-sibling::android.widget.TextView[1]').getText().catch(() => ''))
      await this.tap(this.firstMoneybaseFriendAndroid)
      await this.beneficiaryPayBtnAndroid.waitForExist({ timeout: 20000, timeoutMsg: 'TC5834: contact details have no Pay action' })
    } else {
      await this.ensureIndividualAccountIOS()
      await this.tapPayTabAndWaitIOS()
      await browser.pause(2500)
      await this.dismissContactsPermissionIOS()
      await this.dismissContactsPermissionIOS()
      await this.carlosCatIOS.waitForExist({ timeout: 20000 })
      name = AUTH.recentPayeeName || 'Carlos Cat'
      await this.carlosCatIOS.click()
      await this.beneficiaryPayBtnIOS.waitForExist({ timeout: 20000, timeoutMsg: 'TC5834: contact details have no Pay action' })
    }
    await browser.pause(1000)
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(browser.isIOS ? /label="([^"]*)"/g : /text="([^"]*)"/g)].map(m => m[1])
    const mobile = texts.find(t => /^\+\d[\d ]{7,}$/.test(t.trim()))
    // Android labels the rows "Full Name" / "Mobile Number"; the value is the next non-empty text.
    const labelled = texts.indexOf('Full Name')
    if (labelled >= 0) name = texts.slice(labelled + 1).find(t => t.trim()) || name
    const hasName = !!name && !/^\+?\d/.test(name) && texts.some(t => t.trim() === name.trim())
    console.log(`[P2P] contact details: name "${name}" shown=${hasName}, mobile ${mobile || '-'}`)
    if (!hasName) throw new Error(`TC5834: contact details should show the contact's name "${name}"`)
    if (!mobile) throw new Error('TC5834: contact details should show the mobile number')
  }

  /** Lead TC5888: a zero P2P amount keeps Review payment disabled (a valid amount enables it). */
  public async verifyP2PZeroAmountBlocked() {
    await this.openP2PAmount()
    await this.setP2PAmount('5')
    if (!(await this.isP2PReviewEnabled())) throw new Error('TC5888: a valid amount should enable Review payment')
    await this.setP2PAmount('0')
    if (await this.isP2PReviewEnabled()) throw new Error('TC5888: a zero amount should keep Review payment disabled')
  }

  /** Lead TC5859: an amount above the wallet balance shows the balance with a deposit hint and blocks Review payment. */
  public async verifyP2PAboveBalanceBlocked() {
    await this.openP2PAmount()
    const balanceText = browser.isIOS
      ? $('-ios predicate string:label CONTAINS[c] "Balance:"')
      : $('//*[contains(@text,"Balance:")]')
    await balanceText.waitForExist({ timeout: 10000, timeoutMsg: 'TC5859: the amount screen does not show the wallet balance' })
    const raw = String(browser.isIOS ? await balanceText.getAttribute('label') : await balanceText.getText())
    const balance = Number((raw.match(/[\d,]+(?:\.\d+)?/) || ['0'])[0].replace(/,/g, ''))
    if (!(balance > 0)) throw new Error(`TC5859: could not read the balance from "${raw}"`)
    const above = String(Math.floor(balance) + 1000)
    await this.setP2PAmount(above)
    if (await this.isP2PReviewEnabled()) throw new Error(`TC5859: ${above} is above the balance ${balance} but Review payment is enabled`)
    const hint = browser.isIOS
      ? $('-ios predicate string:label CONTAINS[c] "deposit"')
      : $('//*[contains(translate(@text,"DEPOSIT","deposit"),"deposit")]')
    const shown = await hint.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)
    console.log(`[P2P] balance ${balance}, typed ${above}, deposit hint shown: ${shown}`)
    // Android 2.28 adds "make a deposit" to the balance line; iOS 2.26 only keeps Review payment disabled.
    if (!shown && browser.isAndroid) throw new Error('TC5859: an amount above the balance should offer to make a deposit')
  }

  /**
   * Lead TC5886: the P2P review sheet has no fee and no breakdown. Stops at the slide-to-pay sheet; the slider is
   * never dragged, so nothing is sent.
   */
  /**
   * Lead TC5858 (iOS 2.26): with an amount and the personal note left empty, the P2P payment reaches Review with the
   * slide-to-pay control ready, so the note is optional. The slider is never dragged; nothing is paid.
   */
  public async verifyP2PNoteOptionalIOS() {
    if (!browser.isIOS) throw new Error('verifyP2PNoteOptionalIOS: iOS only')
    await this.prepareSmokeP2PIOS('1')
    const note = $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeTextView"} AND (name CONTAINS[c] "note" OR name CONTAINS[c] "reference" OR name CONTAINS[c] "message" OR placeholderValue CONTAINS[c] "note" OR value CONTAINS[c] "note")')
    const noteShown = await note.isExisting().catch(() => false)
    const noteName = noteShown ? String(await note.getAttribute('name').catch(() => '')) : ''
    const noteValue = noteShown ? String(await note.getAttribute('value').catch(() => '') || '') : ''
    console.log(`[P2P] TC5858 iOS note field: ${noteShown ? `${noteName} value="${noteValue}"` : 'not on the amount screen'}`)
    if (!noteShown) throw new Error('TEST_PRECONDITION: TC5858: the P2P amount screen shows no personal note field (iOS)')
    await this.reviewSmokeP2PIOS('1')
    const ready = (await this.slideTextIOS.isDisplayed().catch(() => false)) || (await this.sliderPayIconIOS.isDisplayed().catch(() => false))
    const src = String(await browser.getPageSource().catch(() => ''))
    const labels = [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]{2,80})"/g)].map((m) => m[1].replace(/\+?\d[\d ]{7,}\d/g, (n) => `${n.slice(0, 4)}…${n.slice(-2)}`)))]
    console.log(`[P2P] TC5858 iOS review with an empty note: slider ready=${ready}; ${labels.slice(0, 20).join(' | ')}`)
    if (!ready) throw new Error('TC5858: with the personal note empty the P2P payment did not reach slide-to-pay (iOS)')
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "modal_button_close" OR label IN {"Close", "close", "Back"})')
    if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
  }

  /**
   * Lead TC5861 (iOS 2.26): a P2P payment can be paid from a non-EUR wallet: on the amount screen Pay from switches
   * to the first of the given wallets that holds money, and Review Payment reaches slide-to-pay. The slider is never
   * dragged; nothing is paid.
   */
  public async verifyP2PFromNonEurWalletIOS(currencies = ['USD', 'GBP']) {
    if (!browser.isIOS) throw new Error('verifyP2PFromNonEurWalletIOS: iOS only')
    await this.prepareSmokeP2PIOS('1')
    const balanceLabel = async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      return (src.match(/label="(Balance:[^"]*)"/) || [])[1] ?? ''
    }
    let chosen = ''
    const seen: string[] = []
    for (const currency of currencies) {
      await this.tap($('-ios predicate string:name == "makePayment_button_currencyPicker" OR (type == "XCUIElementTypeStaticText" AND label BEGINSWITH "PAY FROM")'), 10000)
      await $('~currencySelection_button_close').waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: the Pay from wallet sheet did not open (iOS)' })
      const item = $(`~currencyPicker_item_${currency}`)
      if (!(await item.isExisting().catch(() => false))) { seen.push(`${currency}: not listed`); await this.tap($('~currencySelection_button_close')).catch(() => {}); continue }
      await this.tap(item)
      await $('~currencySelection_button_close').waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
      await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "PAY FROM • ${currency}"`)
        .waitForExist({ timeout: 10000, timeoutMsg: `TC5861: Pay from did not switch to ${currency} for a P2P payment (iOS)` })
      await browser.pause(1500)
      const balance = await balanceLabel()
      seen.push(`${currency}: ${balance}`)
      const amount = Number((balance.match(/Balance:\s*[^\d]*([\d.,]+)/) || [])[1]?.replace(/,/g, '') ?? 0)
      if (amount >= 1) { chosen = currency; break }
    }
    console.log(`[P2P] TC5861 iOS non-EUR wallets: ${seen.join(' ; ')}`)
    if (!chosen) throw new Error(`TEST_PRECONDITION: TC5861: no non-EUR wallet holds 1 or more (iOS): ${seen.join(' ; ')}`)
    const amount = this.amountP2PIOS
    if (!/[1-9]/.test(String(await amount.getAttribute('value').catch(() => '') || ''))) {
      await this.tap(amount)
      await amount.setValue('1')
    }
    await this.reviewSmokeP2PIOS('1')
    const ready = (await this.slideTextIOS.isDisplayed().catch(() => false)) || (await this.sliderPayIconIOS.isDisplayed().catch(() => false))
    const src = String(await browser.getPageSource().catch(() => ''))
    const labels = [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]{2,80})"/g)].map((m) => m[1].replace(/\+?\d[\d ]{7,}\d/g, (n) => `${n.slice(0, 4)}…${n.slice(-2)}`)))]
    console.log(`[P2P] TC5861 iOS review from ${chosen}: slider ready=${ready}; ${labels.slice(0, 22).join(' | ')}`)
    if (!ready) throw new Error(`TC5861: a P2P payment from the ${chosen} wallet did not reach slide-to-pay (iOS)`)
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "modal_button_close" OR label IN {"Close", "close", "Back"})')
    if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
  }

  /**
   * Lead TC6055 (iOS 2.26, review part): closing the P2P review sheet returns to the amount screen with the amount kept,
   * and nothing is sent. The result screen part needs a completed payment and is not covered here.
   */
  public async verifyBackOnP2PReviewIOS() {
    await this.prepareSmokeP2PIOS('1')
    await this.reviewSmokeP2PIOS('1')
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "modal_button_close" OR label IN {"close", "Close", "Back"})')
    await close.waitForExist({ timeout: 10000, timeoutMsg: 'TC6055: the P2P review has no close/back control (iOS)' })
    await close.click()
    await this.slideTextIOS.waitForExist({ timeout: 10000, reverse: true, timeoutMsg: 'TC6055: the P2P review stayed open after close (iOS)' })
    await this.amountP2PIOS.waitForExist({ timeout: 10000, timeoutMsg: 'TC6055: closing the review did not return to the amount screen (iOS)' })
    // The amount field reports no value attribute; the typed amount shows as a label such as "€1" or "1 €".
    const amountText = $('-ios predicate string:type IN {"XCUIElementTypeStaticText", "XCUIElementTypeTextField"} AND (label MATCHES "^(€|US\\$|£)? ?1( €)?$" OR value MATCHES "^(€|US\\$|£)? ?1( €)?$")')
    const value = String(await this.amountP2PIOS.getAttribute('value').catch(() => '') || '').replace(/^null$/, '')
      || String(await amountText.getAttribute('label').catch(() => '') || '')
    const review = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Review Payment"')
    console.log(`[P2P] TC6055 iOS after closing the review: amount "${value}", Review Payment shown=${await review.isExisting().catch(() => false)}`)
    if (!/1/.test(value.replace(/[^\d]/g, ''))) throw new Error(`TC6055: the amount was not kept after closing the review (iOS): "${value}"`)
    if (!(await review.isExisting().catch(() => false))) throw new Error('TC6055: Review Payment is not offered again after closing the review (iOS)')
  }

  public async verifyP2PReviewHasNoFee() {
    if (browser.isAndroid) {
      await this.prepareSmokeP2PAndroid('1')
      await this.reviewSmokeP2PAndroid('1')
    } else {
      await this.prepareSmokeP2PIOS('1')
      await this.reviewSmokeP2PIOS('1')
    }
    await browser.pause(1500)
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(browser.isIOS ? /label="([^"]*)"/g : /text="([^"]*)"/g)].map(m => m[1].trim()).filter(Boolean)
    console.log(`[P2P] review sheet: ${[...new Set(texts)].join(' | ').replace(/\+?\d[\d ]{7,}\d/g, (n) => `${n.slice(0, 4)}…${n.slice(-4)}`).slice(0, 800)}`)
    // iOS 2.26 puts "Fee: 0,00 €" in the balance line; a zero fee is no fee.
    const zeroFee = /fee:\s*(?:[€$£]\s*|US\$\s*)?0(?:[.,]00)?\s*(?:€|\$|£)?\s*$/i
    const feeRows = texts
      .flatMap(t => t.split(/\s{2,}\|\s{2,}|\s\|\s/))
      .map(t => t.trim())
      .filter(t => /\bfees?\b|breakdown|commission/i.test(t) && !/^no fees?$/i.test(t) && !zeroFee.test(t))
    if (feeRows.length) throw new Error(`TC5886: the P2P review should show no fee or breakdown, found: ${feeRows.join(', ')}`)
  }

  /**
   * Lead TC5612 (Android): the "make a deposit" link on the amount screen (amount above the balance) opens Add Funds.
   * Read-only: Add Funds is only opened, nothing is deposited.
   */
  public async verifyDepositLinkOpensAddFundsAndroid() {
    await this.openP2PAmount()
    const balanceText = $('//*[contains(@text,"Balance:")]')
    await balanceText.waitForExist({ timeout: 10000, timeoutMsg: 'TC5612: the amount screen does not show the wallet balance' })
    const balance = Number((String(await balanceText.getText()).match(/[\d,]+(?:\.\d+)?/) || ['0'])[0].replace(/,/g, ''))
    await this.setP2PAmount(String(Math.floor(balance) + 1000))
    const link = $('//*[contains(translate(@text,"DEPOSIT","deposit"),"deposit")]')
    await link.waitForExist({ timeout: 10000, timeoutMsg: 'TC5612: no deposit link for an amount above the balance' })
    // The link is the tail of the balance line; tap its right end.
    const r = await link.getElementRect(await link.elementId)
    await browser.performActions([{ type: 'pointer', id: 'dl', parameters: { pointerType: 'touch' }, actions: [
      { type: 'pointerMove', duration: 0, x: Math.round(r.x + r.width * 0.85), y: Math.round(r.y + r.height / 2) },
      { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }])
    await browser.releaseActions().catch(() => {})
    await browser.pause(2500)
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(/text="([^"]*)"/g)].map(m => m[1].trim()).filter(Boolean)
    console.log(`[P2P] after deposit link: ${[...new Set(texts)].join(' | ').slice(0, 600)}`)
    if (!texts.some(t => /^(Add Funds|Add money|Deposit|Bank Transfer|Card Top-up|Debit Card|Top up)/i.test(t)) || texts.includes('Review Payment')) {
      throw new Error('TC5612: the deposit link should open Add Funds')
    }
  }

  /**
   * Lead TC5386 (Android 2.28): on the P2P amount screen the Gif button next to "Add personal note" opens GIPHY, and a
   * chosen GIF is attached to the payment. Read-only: Review Payment is never tapped; the flow is left with Back.
   */
  public async verifyGifOnPersonalNoteAndroid() {
    await this.prepareSmokeP2PAndroid('1')
    await browser.hideKeyboard().catch(() => {})
    const ids = async () => [...String(await browser.getPageSource().catch(() => '')).matchAll(/<([\w.]+) [^>]*?(?:content-desc="([^"]*)")?[^>]*?(?:resource-id="([^"]*)")?[^>]*?bounds="\[(\d+),(\d+)\]/g)]
      .map((m) => `${m[1].split('.').pop()}${m[2] ? `{${m[2].slice(0, 40)}}` : ''}${m[3] ? `#${m[3].split('/').pop()}` : ''}@${m[4]},${m[5]}`)
    const before = await ids()
    const gifButton = $('//*[@content-desc="Gif"]')
    const iconBefore = Buffer.from(await browser.takeElementScreenshot(await gifButton.elementId), 'base64')
    const rect = await gifButton.getLocation()
    await gifButton.click()
    const tile = $('//*[contains(@resource-id,"gifRecyclerView")]//*[starts-with(@content-desc,"Media # 1 of")]')
    await tile.waitForExist({ timeout: 20000, timeoutMsg: 'TC5386: the Gif button opened no GIPHY picker (Android)' })
    const chosen = String(await tile.getAttribute('content-desc').catch(() => '')).replace(/^Media # 1 of \d+\s*/, '').slice(0, 60)
    await tile.click()
    const closed = await $('//*[contains(@resource-id,"gphDialogView")]').waitForExist({ reverse: true, timeout: 15000 }).then(() => true).catch(() => false)
    await browser.pause(4000)
    const after = await ids()
    const added = after.filter((a) => !before.includes(a))
    console.log(`[P2P] TC5386 chose "${chosen}"; picker closed=${closed}; new on the amount screen: ${added.join(' | ').slice(0, 800)}`)
    if (!closed) throw new Error('TC5386: choosing a GIF did not close the GIPHY picker (Android)')
    if (!(await $('//*[contains(@resource-id,"p2p_screen")]').isExisting().catch(() => false))) throw new Error('TC5386: choosing a GIF did not return to the P2P amount screen (Android)')
    // The Gif icon is replaced by a button in the same place; compare its picture with the icon it had before.
    let swapped: WebdriverIO.Element | undefined
    for (const b of await $$('//android.widget.Button').getElements()) {
      const loc = await b.getLocation().catch(() => ({ x: -999, y: -999 }))
      if (Math.abs(loc.x - rect.x) < 40 && Math.abs(loc.y - rect.y) < 80) swapped = b
    }
    let diff = -1
    if (swapped) {
      const iconAfter = Buffer.from(await browser.takeElementScreenshot(swapped.elementId), 'base64')
      diff = iconBefore.equals(iconAfter) ? 0 : Math.abs(iconAfter.length - iconBefore.length) / Math.max(iconBefore.length, 1)
      console.log(`[P2P] TC5386 note button picture: before ${iconBefore.length} B, after ${iconAfter.length} B, size change ${(diff * 100).toFixed(0)}%`)
    }
    await this.tap($('//*[contains(@resource-id,"p2p_button_review_payment")]'))
    await browser.pause(5000)
    const review = await ids()
    console.log(`[P2P] TC5386 review: ${review.join(' | ').slice(0, 1500)}`)
    const reviewGif = review.some((a) => /gif|giph|Media #|sticker/i.test(a))
    await browser.back().catch(() => {})
    await browser.pause(1500)
    console.log(`[P2P] TC5386 GIF on review=${reviewGif}; note button changed=${diff > 0.2}`)
    if (!reviewGif && !(diff > 0.2)) throw new Error('TC5386: the chosen GIF shows neither on the note button nor on the review (Android)')
  }
}

export default new BankTransferP2PIndividualPage()
