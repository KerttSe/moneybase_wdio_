import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import BankTransferP2PIndividualPage from './BankTransferP2PIndividualPage'
import { markBrowserStackStep } from '../helpers/browserstack.helper'
import { openIOSPaymentReview } from '../helpers/iosPayment.helper'

class CrossBorderPaymentPage extends BasePage {
  /* ── ANDROID: payment input screen ── */

  private get bankTransferScreenAndroid() {
    return $('(//*[@resource-id="bankTransfer_screen"] | //*[contains(@resource-id,"bankTransfer_screen")])[1]')
  }

  private get walletSelectorAndroid() {
    return $('(//*[@resource-id="bankTransfer_button_walletSelect"] | //*[contains(@resource-id,"bankTransfer_button_walletSelect")] | //*[contains(@content-desc,"walletSelect")])[1]')
  }

  private get balanceFeeAndroid() {
    return $('//*[contains(@text,"Balance:") or contains(@content-desc,"Balance:")]')
  }

  private get feeRowAndroid() {
    return $('//android.view.View[@clickable="true" and (.//android.widget.TextView[@text="Originator Fee"] or .//android.widget.TextView[@text="Shared Fee"])]')
  }

  private get feeTitleAndroid() {
    return $('//android.widget.TextView[@text="Originator Fee" or @text="Shared Fee"]')
  }

  private get reviewPaymentBtnAndroid() {
    return $('(//*[@resource-id="bankTransfer_button_review_payment"] | //*[contains(@resource-id,"bankTransfer_button_review_payment")] | //*[contains(@content-desc,"Review Payment") or contains(@content-desc,"review_payment")])[1]')
  }

  /* ── ANDROID: wallet picker bottom sheet ── */

  private get walletSelectionScreenAndroid() {
    // 2.28: a Compose sheet without that id, titled "Pay from" under a "Close sheet" handle.
    return $('(//*[@resource-id="walletSelection_screen"] | //*[contains(@resource-id,"walletSelection_screen")] | //*[@text="Pay from" and preceding::*[@content-desc="Close sheet"]])[1]')
  }

  private walletOptionAndroid(currencyCode: string) {
    return $(`(//*[contains(@content-desc,"${currencyCode}")] | //android.view.View[@clickable="true" and ./android.widget.TextView[@text="${currencyCode}"]])[1]`)
  }

  /* ── ANDROID: review screen ── */

  private get reviewScreenAndroid() {
    return $('(//*[@resource-id="verificationOfPayee_screen"] | //*[contains(@resource-id,"verificationOfPayee_screen")])[1]')
  }

  /* ── ANDROID: fee picker bottom sheet ── */

  private get feePickerTitleAndroid() {
    // 2.28 (Compose): the sheet is swiftFeesOptions_screen and its title is a plain text "Who will pay SWIFT transfer fee:".
    return $('(//*[@resource-id="com.moneybase.qa:id/tvTitle"] | //*[@resource-id="tvTitle"] | //*[contains(@resource-id,"tvTitle")] | //*[contains(@resource-id,"swiftFeesOptions_screen")]//android.widget.TextView[contains(@text,"SWIFT")])[1]')
  }

  private get feePickerListAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/rvSwiftOptionsBottomDialogItems"] | //*[contains(@resource-id,"rvSwiftOptionsBottomDialogItems")] | //*[contains(@resource-id,"swiftFeesOptions_screen")])[1]')
  }

  private feePickerOptionAndroid(title: string) {
    return $(`(//*[contains(@resource-id,"tvOptionTitle") and (@text="${title}" or @content-desc="${title}")] | //*[@text="${title}" or @content-desc="${title}"])[1]`)
  }

  /* ── PUBLIC METHODS ── */

  public async openToPaymentScreenAndroid(amount: number | string = 11) {
    await BankTransferP2PIndividualPage.openSwiftPaymentInputScreenAndroid(amount)
    await this.bankTransferScreenAndroid.waitForExist({ timeout: 20000 })
    await markBrowserStackStep('Opened cross-border SWIFT payment screen')
  }

  /**
   * TC3280 (Android 2.28): on the SWIFT payment screen with the network off, a new amount shows "Fee: -" and the
   * footer "Fee cannot be calculated offline". The caller switches the network; Review is never opened.
   */
  public async verifyFeeOfflineStateAndroid(newAmount: string) {
    // The fee line can sit in text or content-desc, alone or after "Balance: …"; read it from the page source.
    const feeLabel = async () => (String(await browser.getPageSource()).match(/Fee:\s*([^"|<]{0,20})/) || [])[1]?.trim() ?? ''
    await browser.waitUntil(async () => /\d/.test(await feeLabel()), {
      timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the online fee was not calculated before going offline',
    })
    return async () => {
      const input = $('//*[contains(@resource-id,"bankTransfer_input_amount")]//android.widget.EditText | //android.widget.EditText[contains(@resource-id,"bankTransfer_input_amount")]')
      const field = (await input.isExisting().catch(() => false)) ? input : $('//android.widget.EditText')
      await field.click()
      await field.clearValue()
      await field.addValue(newAmount)
      await browser.hideKeyboard().catch(() => {})
      const note = $('//*[contains(@text,"cannot be calculated offline")]')
      await note.waitForExist({ timeout: 15000, timeoutMsg: 'TC3280: no "Fee cannot be calculated offline" note after changing the amount offline' })
      const label = await feeLabel()
      if (!/^[-–—]$/.test(label)) throw new Error(`TC3280: offline the fee label should be a dash, it reads "Fee: ${label}"`)
    }
  }

  /**
   * Lead TC5852 (iOS 2.26): on the SWIFT payment screen the online fee is calculated first ("Fee: $10.00"); the
   * returned step, run after the caller switches the network off, types a new amount and expects "Fee: -" with the
   * note "Fee cannot be calculated offline…". Review is never opened.
   */
  public async verifyFeeOfflineStateIOS(newAmount: string) {
    const feeLabel = async () => (String(await browser.getPageSource()).match(/Fee:\s*([^"|<&]{0,20})/) || [])[1]?.trim() ?? ''
    await browser.waitUntil(async () => /\d/.test(await feeLabel()), {
      timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the online fee was not calculated before going offline (iOS)',
    })
    return async () => {
      const amount = $('~makePayment_input_amount')
      const field = (await amount.isExisting().catch(() => false)) ? amount : $('-ios predicate string:type == "XCUIElementTypeTextField"')
      await field.click()
      await field.clearValue().catch(() => {})
      await field.addValue(newAmount)
      const note = $('-ios predicate string:label CONTAINS "cannot be calculated offline"')
      await note.waitForExist({ timeout: 15000, timeoutMsg: 'TC5852: no "Fee cannot be calculated offline" note after changing the amount offline (iOS)' })
      const label = await feeLabel()
      console.log(`[CrossBorder] TC5852 iOS offline: Fee "${label}"; note "${await note.getAttribute('label').catch(() => '')}"`)
      if (!/^[-–—]$/.test(label)) throw new Error(`TC5852: offline the fee label should be a dash, it reads "Fee: ${label}" (iOS)`)
    }
  }

  public async verifyBankTransferScreenLoaded() {
    await this.bankTransferScreenAndroid.waitForExist({ timeout: 15000 })
  }

  public async verifyPayFromWalletCurrency(currency: string) {
    await this.walletSelectorAndroid.waitForExist({ timeout: 10000 })
    const src = await browser.getPageSource()
    // 2.28 labels the wallet button "Pay from EUR" in one text.
    if (!src.includes(`text="${currency}"`) && !src.includes(`content-desc="${currency}"`) && !src.includes(`>${currency}<`)
      && !src.includes(`text="Pay from ${currency}"`)) {
      throw new Error(`Wallet selector does not show currency "${currency}"`)
    }
  }

  public async verifyBalanceFeeDisplayed() {
    await this.balanceFeeAndroid.waitForExist({ timeout: 10000 })
  }

  public async verifyFeeRowDisplayed() {
    await this.feeRowAndroid.waitForExist({ timeout: 10000 })
  }

  public async getFeeTitle(): Promise<string> {
    await this.feeTitleAndroid.waitForExist({ timeout: 10000 })
    return this.feeTitleAndroid.getText()
  }

  public async openFeePicker() {
    await this.feeRowAndroid.waitForExist({ timeout: 10000 })
    await this.tap(this.feeRowAndroid)
    await this.feePickerListAndroid.waitForExist({ timeout: 10000 })
    await markBrowserStackStep('Opened fee picker')
  }

  public async verifyFeePickerDisplayed() {
    await this.feePickerListAndroid.waitForExist({ timeout: 10000 })
    const title = await this.feePickerTitleAndroid.getText().catch(() => '')
    if (!title.includes('SWIFT')) {
      throw new Error(`Fee picker title unexpected: "${title}"`)
    }
    await this.feePickerOptionAndroid('Shared Fee').waitForExist({ timeout: 5000 })
    await this.feePickerOptionAndroid('Originator Fee').waitForExist({ timeout: 5000 })
  }

  public async selectFeeOption(option: 'SHA' | 'OUR') {
    const titleMap = { SHA: 'Shared Fee', OUR: 'Originator Fee' }
    const targetTitle = titleMap[option]
    await this.tap(this.feePickerOptionAndroid(targetTitle))
    await browser.waitUntil(
      async () => (await this.getFeeTitle()) === targetTitle,
      { timeout: 10000, interval: 500, timeoutMsg: `Fee did not change to "${targetTitle}"` }
    )
    await markBrowserStackStep(`Fee changed to ${option}`)
  }

  public async verifyFeeTitle(expected: string) {
    const actual = await this.getFeeTitle()
    if (actual !== expected) throw new Error(`Fee title: expected "${expected}", got "${actual}"`)
  }

  public async verifyClosingFeePickerPreservesFee() {
    if (browser.isIOS) {
      await BankTransferP2PIndividualPage.prepareSmokeSwiftIOS(11)
      await this.selectSwiftFeeIOS('Shared Fee')
      await this.tap(this.swiftFeeRowIOS, 10000)
      const picker = this.swiftFeePickerIOS
      await picker.waitForDisplayed({ timeout: 10000 })
      await this.closeIOSPicker()
      await picker.waitForDisplayed({ reverse: true, timeout: 10000 })
      await this.swiftFeeTitleIOS('Shared Fee').waitForDisplayed({ timeout: 10000 })
      return
    }

    await this.openToPaymentScreenAndroid(11)
    await this.openFeePicker()
    await this.selectFeeOption('SHA')
    await this.openFeePicker()
    await browser.back()
    await this.feePickerListAndroid.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.verifyFeeTitle('Shared Fee')
  }

  public async verifyClosingWalletPickerPreservesWallet() {
    if (browser.isIOS) {
      await BankTransferP2PIndividualPage.prepareSmokeSwiftIOS(11)
      const selector = $('-ios predicate string:(type IN {"XCUIElementTypeButton", "XCUIElementTypeCell"} AND (name == "makePayment_button_walletSelect" OR label BEGINSWITH[c] "Pay from")) OR name == "makePayment_button_currencyPicker"')
      // New build: the wallet sheet is "Pay from Wallet" (currencySelection_*), rows currencyPicker_item_<CCY>.
      const picker = $('-ios predicate string:name IN {"walletSelection_screen", "currencySelection_input_search", "currencySelection_button_close"} OR (type == "XCUIElementTypeNavigationBar" AND label IN {"Select Wallet", "Wallets", "Pay from Wallet"})')
      const euro = $('-ios predicate string:type == "XCUIElementTypeCell" AND (name == "currencyPicker_item_EUR" OR label CONTAINS[c] "EUR" OR name CONTAINS[c] "EUR")')
      const closeWalletPicker = async () => {
        const close = $('~currencySelection_button_close')
        if (await close.isExisting().catch(() => false)) await this.tap(close)
        else await this.closeIOSPicker()
      }
      const selected = selector.$('.//*[contains(@label,"EUR") or contains(@name,"EUR")] | self::*[contains(@label,"EUR")]')
      if (!await selected.isDisplayed()) {
        await this.tap(selector, 10000)
        await picker.waitForDisplayed({ timeout: 10000 })
        await this.tap(euro, 10000)
        await picker.waitForDisplayed({ reverse: true, timeout: 10000 })
      }
      await selected.waitForDisplayed({ timeout: 10000 })
      await this.tap(selector)
      await picker.waitForDisplayed({ timeout: 10000 })
      await euro.waitForDisplayed({ timeout: 10000 })
      if (await euro.isEnabled()) await euro.click()
      // Android parity: the app may close the picker when the selected wallet is tapped again; TC2920 then holds
      // if EUR stays selected. If the picker stays open, close it ourselves.
      if (await picker.isDisplayed().catch(() => false)) {
        await closeWalletPicker()
        await picker.waitForDisplayed({ reverse: true, timeout: 10000 })
      }
      await selected.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2920/TC2921: EUR should stay selected after reselecting it and closing the picker (iOS)' })
      return
    }

    await this.openToPaymentScreenAndroid(11)
    // 2.28 labels the wallet button "Pay from EUR" in one text instead of a separate "EUR" text.
    const selectedWallet = this.walletSelectorAndroid.$('./descendant-or-self::*[@text="EUR" or @content-desc="EUR" or @text="Pay from EUR"]')
    if (!await selectedWallet.isDisplayed()) {
      await this.openWalletPickerAndroid()
      await this.selectWalletAndroid('EUR')
      await this.walletSelectionScreenAndroid.waitForDisplayed({ reverse: true, timeout: 10000 })
    }
    await selectedWallet.waitForDisplayed({ timeout: 10000 })
    await this.openWalletPickerAndroid()
    // 2.28's "Pay from" sheet is matched by its title text, which has no children: look up the EUR row on screen.
    const euro = $('(//*[@resource-id="walletSelection_screen" or contains(@resource-id,"walletSelection_screen")]//*[@content-desc="EUR" or @text="EUR"]/ancestor-or-self::*[@clickable="true" or @selected="true"][1] | //*[@text="EUR"]/ancestor-or-self::*[@clickable="true"][1])[1]')
    await euro.waitForDisplayed({ timeout: 10000 })
    if (await euro.isEnabled()) await euro.click()
    // 2.27.0 closes the picker when the selected wallet is tapped again; TC2920 then holds if EUR stays selected.
    const pickerStillOpen = await this.walletSelectionScreenAndroid.isDisplayed().catch(() => false)
    if (pickerStillOpen) {
      await browser.back()
      await this.walletSelectionScreenAndroid.waitForDisplayed({ reverse: true, timeout: 10000 })
    }
    await selectedWallet.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2920/TC2921: EUR should stay selected after reselecting it and closing the picker' })
  }

  public async verifyReviewPaymentBtnPresent() {
    await this.reviewPaymentBtnAndroid.waitForExist({ timeout: 10000 })
  }

  public async openWalletPickerAndroid() {
    await this.walletSelectorAndroid.waitForExist({ timeout: 10000 })
    await this.tap(this.walletSelectorAndroid)
    await this.walletSelectionScreenAndroid.waitForExist({ timeout: 10000 })
    await markBrowserStackStep('Opened wallet picker')
  }

  public async ensureWalletCurrencyAndroid(currencyCode: string) {
    const src = await browser.getPageSource()
    if (src.includes(`text="${currencyCode}"`)) return
    await this.openWalletPickerAndroid()
    await this.selectWalletAndroid(currencyCode)
  }

  public async selectWalletAndroid(currencyCode: string) {
    await this.walletOptionAndroid(currencyCode).waitForExist({ timeout: 10000 })
    await this.tap(this.walletOptionAndroid(currencyCode))
    await this.bankTransferScreenAndroid.waitForDisplayed({ timeout: 15000 })
    await markBrowserStackStep(`Selected ${currencyCode} wallet`)
  }

  public async tapReviewPaymentAndroid() {
    await this.reviewPaymentBtnAndroid.waitForExist({ timeout: 10000 })
    await this.tap(this.reviewPaymentBtnAndroid)
    await this.reviewScreenAndroid.waitForDisplayed({ timeout: 15000 })
    await markBrowserStackStep('Tapped Review Payment')
  }

  public async verifyReviewScreenSwiftType() {
    await $('//android.widget.TextView[@text="SWIFT"]').waitForExist({ timeout: 10000 })
    await $('//android.widget.TextView[@text="Fee"]').waitForExist({ timeout: 10000 })
  }

  public async verifySwiftFeeDisclaimer() {
    const disclaimer = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "may receive less"')
      // A full XPath, not a child of reviewScreenAndroid: the review sheet is reopened, so a cached parent goes stale.
      : $('//*[contains(@resource-id,"verificationOfPayee_screen")]//*[contains(@text,"may receive less") or contains(@content-desc,"may receive less")]')

    if (browser.isIOS) await BankTransferP2PIndividualPage.prepareSmokeSwiftIOS(11)
    else await this.openToPaymentScreenAndroid(11)

    if (browser.isAndroid) {
      // 2.27.0 removed the "may receive less" disclaimer from Review Payment; for both fee options the
      // review now shows only a Fee row with its amount, so verify that instead.
      const feeAmount = $('//android.widget.TextView[@text="Fee"]/following::android.widget.TextView[contains(@text,"$") or contains(@text,"€")][1]')
      for (const option of ['SHA', 'OUR'] as const) {
        await this.openSwiftReviewWithFee(option)
        await feeAmount.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3288: Review Payment should show the ${option} fee amount` })
        if (await disclaimer.isDisplayed().catch(() => false)) {
          throw new Error('TC3288: 2.27.0 no longer shows the fee disclaimer; update the spec if it is back')
        }
        if (option === 'SHA') await this.closeSwiftReview()
      }
      return
    }
    // The new iOS build moved the fee wording onto the payment screen, under the fee selector:
    // Shared → "Swift fees to be shared between parties.", Originator → "All charges will be payed by me.".
    const sharedNote = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "shared between parties"')
    const originatorNote = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "payed by me"')
    await this.selectSwiftFeeIOS('Shared Fee')
    if (await sharedNote.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false)) {
      await this.selectSwiftFeeIOS('Originator Fee')
      await originatorNote.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3288: Originator Fee should say all charges are paid by the sender' })
      // SwiftUI reuses the note element when its text changes. Re-query the old
      // wording instead of checking visibility of the cached element (now the new note).
      await browser.waitUntil(async () => {
        const oldNote = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "shared between parties"')
        return !await oldNote.isDisplayed().catch(() => false)
      }, { timeout: 5000, interval: 300, timeoutMsg: 'TC3288: the shared-fee note should go away for Originator Fee' })
      return
    }
    await this.openSwiftReviewWithFee('SHA')
    await disclaimer.waitForDisplayed({ timeout: 10000 })
    await this.closeSwiftReview()
    await this.openSwiftReviewWithFee('OUR')
    await disclaimer.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  private async closeSwiftReview() {
    if (browser.isIOS) {
      // Fee wording is checked on the draft in iOS 2.28; there is no review
      // to close until the following exchange-rate check opens one.
      if (await $('~makePayment_button_review').isDisplayed().catch(() => false)) return
      const close = $('//XCUIElementTypeButton[@name="verificationOfPayee_button_close" or @label="Close" or @name="BackButton"] | //XCUIElementTypeNavigationBar[@name="Review Payment"]//XCUIElementTypeButton[@name="modal_button_close"]')
      await this.tap(close, 10000)
      await $('~makePayment_button_review').waitForExist({ timeout: 15000 })
    } else {
      await browser.back()
      await this.bankTransferScreenAndroid.waitForDisplayed({ timeout: 10000 })
    }
  }

  public async verifySwiftExchangeRateBreakdown() {
    await this.closeSwiftReview()
    await this.selectDraftWallet('EUR')
    await this.verifyRateInBreakdown(true)
    await this.closeSwiftReview()
    await this.selectDraftWallet('USD')
    await this.verifyRateInBreakdown(false)
  }

  private async selectDraftWallet(currency: 'EUR' | 'USD') {
    if (browser.isAndroid) {
      // 2.28 labels the wallet button "Pay from <code>" in one text.
      const selected = this.walletSelectorAndroid.$(`./descendant-or-self::*[@text="${currency}" or @content-desc="${currency}" or @text="Pay from ${currency}"]`)
      if (!await selected.isDisplayed()) {
        await this.openWalletPickerAndroid()
        await this.selectWalletAndroid(currency)
      }
      await selected.waitForDisplayed({ timeout: 10000 })
      return
    }

    const selector = $('-ios predicate string:(type IN {"XCUIElementTypeButton", "XCUIElementTypeCell"} AND (name == "makePayment_button_walletSelect" OR label BEGINSWITH[c] "Pay from")) OR name == "makePayment_button_currencyPicker"')
    const selected = selector.$(`.//*[contains(@label,"${currency}") or contains(@name,"${currency}")] | self::*[contains(@label,"${currency}")]`)
    if (!await selected.isDisplayed()) {
      await this.tap(selector, 10000)
      const option = $(`-ios predicate string:type == "XCUIElementTypeCell" AND (label CONTAINS[c] "${currency}" OR name CONTAINS[c] "${currency}")`)
      await this.tap(option, 10000)
    }
    await selected.waitForDisplayed({ timeout: 10000 })
  }

  private async verifyRateInBreakdown(visible: boolean) {
    await this.openSwiftReviewWithFee('SHA')
    const info = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeButton" AND (name CONTAINS[c] "feeInfo" OR label IN {"Fee information", "Payment breakdown"})')
      : $('//*[contains(@resource-id,"feeInfo") or @content-desc="Fee information" or @content-desc="Payment breakdown"]')
    if (browser.isIOS && !await info.waitForExist({ timeout: 4000 }).then(() => true).catch(() => false)) {
      // The new iOS build, like Android 2.27.0, has no breakdown button on Review Payment (it lists To, IBAN, BIC,
      // Amount, Type, Fee). Review must show the amount and fee; a rate, if shown, must keep six decimals.
      await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Amount"').waitForExist({ timeout: 10000, timeoutMsg: 'TC3287: Review Payment should show the amount' })
      await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Fee"').waitForExist({ timeout: 10000, timeoutMsg: 'TC3287: Review Payment should show the fee' })
      const rateOnReview = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH[c] "Exchange rate" OR label ==[c] "Rate")')
      if (visible && await rateOnReview.isExisting().catch(() => false)) {
        const texts = await $$('//XCUIElementTypeStaticText').map(el => el.getAttribute('label').catch(() => ''))
        if (!texts.some(text => /\b\d+[.,]\d{6}\b/.test(String(text)))) throw new Error('TC3287: the exchange rate should display six decimal places')
      }
      return
    }
    if (browser.isAndroid && !await info.waitForDisplayed({ timeout: 4000 }).then(() => true).catch(() => false)) {
      // 2.27.0 shows neither a breakdown button nor an exchange rate on Review Payment, even from the EUR
      // wallet. Review must still show the amount and fee; a rate, if it returns, must keep six decimals.
      await $('//android.widget.TextView[@text="Amount"]').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3287: Review Payment should show the amount' })
      const rateOnReview = $('//*[starts-with(@text,"Exchange rate") or starts-with(@content-desc,"Exchange rate") or @text="Rate"]')
      if (visible && await rateOnReview.isDisplayed().catch(() => false)) {
        const texts = await $$('//android.widget.TextView').map(el => el.getText().catch(() => ''))
        if (!texts.some(text => /\b\d+[.,]\d{6}\b/.test(text))) throw new Error('TC3287: the exchange rate should display six decimal places')
      }
      return
    }
    await this.tap(info, 10000)
    const breakdown = browser.isIOS
      ? $('-ios predicate string:label IN {"Payment Breakdown", "Payment breakdown"}')
      : $('//*[@text="Payment Breakdown" or @text="Payment breakdown"]')
    await breakdown.waitForDisplayed({ timeout: 10000 })
    const rate = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH[c] "Exchange rate"')
      : $('//*[starts-with(@text,"Exchange rate") or starts-with(@content-desc,"Exchange rate")]')
    await rate.waitForDisplayed({ reverse: !visible, timeout: 10000 })
    if (visible) {
      const row = rate.$('..')
      const values = await row.$$(browser.isIOS ? './/XCUIElementTypeStaticText' : './/android.widget.TextView').map(el => el.getText())
      if (!/\b\d+[.,]\d{6}\b/.test([await rate.getText(), ...values].join(' '))) {
        throw new Error('TC3287: the exchange rate should display six decimal places')
      }
    }
    if (browser.isIOS) await this.closeIOSPicker()
    else await browser.back()
    await breakdown.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  private async openSwiftReviewWithFee(option: 'SHA' | 'OUR') {
    if (browser.isAndroid) {
      await this.openFeePicker()
      await this.selectFeeOption(option)
      await this.tapReviewPaymentAndroid()
      await this.verifyReviewScreenSwiftType()
      return
    }

    await this.selectSwiftFeeIOS(option === 'SHA' ? 'Shared Fee' : 'Originator Fee')
    await openIOSPaymentReview()
  }

  /* ---------- iOS SWIFT payment screen (new build; elements from today's iOS runs) ---------- */

  public async openToPaymentScreenIOS(amount: number | string = 11) {
    await BankTransferP2PIndividualPage.prepareSmokeSwiftIOS(amount)
  }

  public async verifySwiftPaymentScreenIOS() {
    await $('~makePayment_input_amount').waitForExist({ timeout: 15000, timeoutMsg: 'SWIFT payment screen did not load (iOS)' })
    await $('-ios predicate string:name == "makePayment_button_review" OR label == "Review Payment"').waitForExist({ timeout: 10000 })
  }

  public async verifyPayFromIOS(currency: string) {
    await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "PAY FROM • ${currency}"`).waitForExist({ timeout: 10000, timeoutMsg: `"Pay from" should show ${currency} (iOS)` })
  }

  /**
   * Lead TC5854 / TC5856 (iOS 2.26): on the SWIFT payment to the USD beneficiary, paying from a EUR wallet shows an
   * FX estimate ("Est …") and still reaches Review Payment; paying from the USD wallet shows no estimate (no FX).
   * Review is opened and closed; the slider is never dragged, nothing is paid.
   */
  public async verifySwiftWalletFxIOS(currency: 'EUR' | 'USD', expectFx: boolean, tag: string) {
    await this.verifySwiftPaymentScreenIOS()
    await this.switchWalletIOS(currency)
    const amount = $('~makePayment_input_amount')
    if (!/[1-9]/.test(String(await amount.getAttribute('value').catch(() => '') || ''))) {
      await this.tap(amount)
      await amount.setValue('11')
    }
    await browser.pause(3000)
    const texts = async () => [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{1,120})"/g)].map((m) => m[1])
    let labels: string[] = []
    let estimate = ''
    await browser.waitUntil(async () => {
      labels = await texts()
      estimate = labels.find((l) => /\bEst\b/.test(l)) ?? ''
      return expectFx ? estimate !== '' : labels.some((l) => /Balance:.*\d.*Fee:.*\d/.test(l))
    }, { timeout: 15000, interval: 700 }).catch(() => {})
    const balance = labels.find((l) => l.startsWith('Balance:')) ?? ''
    console.log(`[CrossBorder] ${tag} iOS SWIFT from ${currency}: estimate "${estimate}"; ${balance}`)
    if (expectFx && !estimate) throw new Error(`${tag}: paying the USD beneficiary from the ${currency} wallet shows no FX estimate (iOS)`)
    if (!expectFx && estimate) throw new Error(`${tag}: paying the USD beneficiary from the USD wallet still shows an FX estimate "${estimate}" (iOS)`)
    await browser.hideKeyboard().catch(() => {})
    await this.openReviewAndVerifySwiftIOS()
    const review = await texts()
    console.log(`[CrossBorder] ${tag} iOS review: ${review.slice(0, 24).join(' | ')}`)
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "modal_button_close" OR label IN {"Close", "close"})')
    if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
  }

  public async verifyBalanceFeeIOS() {
    // e.g. "Balance: US$1,325.46  |  Fee: US$10.00"
    const line = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Balance:" AND label CONTAINS "Fee:"')
    await line.waitForExist({ timeout: 15000, timeoutMsg: 'Balance and fee line not shown (iOS)' })
    // The fee amount fills in a moment after the balance ("Balance: $5,625.65  |  Fee:" first).
    let text = ''
    await browser.waitUntil(async () => {
      text = String(await line.getAttribute('label').catch(() => ''))
      return /Balance:.*\d.*Fee:.*\d/.test(text)
    }, { timeout: 15000, interval: 500 }).catch(() => {})
    if (!/Balance:.*\d.*Fee:.*\d/.test(text)) throw new Error(`Balance/fee line has no amounts: "${text}"`)
  }

  public async verifyFeeRowIOS() {
    await this.swiftFeeRowIOS.waitForExist({ timeout: 10000, timeoutMsg: 'Fee row not shown (iOS)' })
    const any = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label IN {"Shared Fee", "Originator Fee"}')
    await any.waitForExist({ timeout: 10000, timeoutMsg: 'Fee row shows no fee option (iOS)' })
  }

  public async verifyFeePickerOptionsIOS() {
    await this.tap(this.swiftFeeRowIOS, 15000)
    await this.swiftFeePickerIOS.waitForDisplayed({ timeout: 10000 })
    for (const option of ['Shared Fee', 'Originator Fee']) {
      await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${option}"`).waitForExist({ timeout: 5000, timeoutMsg: `Fee picker has no "${option}" (iOS)` })
    }
    await this.closeIOSPicker()
    await this.swiftFeePickerIOS.waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
  }

  public async selectSwiftFeeOptionIOS(title: 'Shared Fee' | 'Originator Fee') {
    await this.selectSwiftFeeIOS(title)
  }

  public async switchWalletIOS(currency: string) {
    if (await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "PAY FROM • ${currency}"`).isExisting().catch(() => false)) return
    const selector = $('-ios predicate string:name == "makePayment_button_currencyPicker" OR (type == "XCUIElementTypeStaticText" AND label BEGINSWITH "PAY FROM")')
    await this.tap(selector, 10000)
    await $('~currencySelection_button_close').waitForExist({ timeout: 10000, timeoutMsg: '"Pay from Wallet" sheet did not open (iOS)' })
    await this.tap($(`~currencyPicker_item_${currency}`), 10000)
    await $('~currencySelection_button_close').waitForExist({ reverse: true, timeout: 10000 })
    await this.verifyPayFromIOS(currency)
  }

  public async openReviewAndVerifySwiftIOS() {
    await this.tap($('-ios predicate string:name == "makePayment_button_review" OR (type == "XCUIElementTypeButton" AND label == "Review Payment")'), 10000)
    await $('//XCUIElementTypeNavigationBar[@name="Review Payment"]').waitForExist({ timeout: 15000, timeoutMsg: 'Review Payment did not open (iOS)' })
    // The review lists "Type  Swift".
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label ==[c] "SWIFT"').waitForExist({ timeout: 10000, timeoutMsg: 'Review should show the SWIFT payment type (iOS)' })
  }

  private get swiftFeeRowIOS() {
    // The new iOS build names the row makePayment_button_feeSelector and keeps the fee in its value.
    return $('-ios predicate string:name IN {"makePayment_button_feeOption", "makePayment_button_feeSelector"} OR (type IN {"XCUIElementTypeButton", "XCUIElementTypeCell"} AND label IN {"Shared Fee", "Originator Fee"})')
  }

  private get swiftFeePickerIOS() {
    // The new iOS build shows the fee options in a popover (PopoverDismissRegion) instead of a screen.
    return $('-ios predicate string:name == "swiftOptions_screen" OR name == "PopoverDismissRegion" OR (type == "XCUIElementTypeNavigationBar" AND label IN {"SWIFT", "SWIFT Fee", "SWIFT Fees"})')
  }

  private swiftFeeTitleIOS(title: 'Shared Fee' | 'Originator Fee') {
    return $('-ios predicate string:label == "' + title + '" OR name == "' + title + '" OR (name == "makePayment_button_feeSelector" AND value == "' + title + '")')
  }

  private async selectSwiftFeeIOS(title: 'Shared Fee' | 'Originator Fee') {
    await this.tap(this.swiftFeeRowIOS, 15000)
    const opened = await this.swiftFeePickerIOS.waitForDisplayed({ timeout: 2500 }).then(() => true).catch(() => false)
    if (!opened) {
      // On the EUR draft the cell tap can leave the picker closed. Target
      // its visible fee title from the iOS hierarchy instead of the container.
      const feeTitle = this.swiftFeeRowIOS.$('.//XCUIElementTypeStaticText[@label="Shared Fee" or @label="Originator Fee"]')
      await feeTitle.waitForDisplayed({ timeout: 3000 })
      await feeTitle.click()
    }
    await this.swiftFeePickerIOS.waitForDisplayed({ timeout: 10000 })
    // In the popover the option is a plain text listed after the row's own value.
    const choice = $('(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="' + title + '"]] | //XCUIElementTypeButton[@label="' + title + '"] | (//XCUIElementTypeStaticText[@label="' + title + '"])[last()])[1]')
    await this.tap(choice, 10000)
    await this.swiftFeePickerIOS.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.swiftFeeTitleIOS(title).waitForDisplayed({ timeout: 10000 })
  }

  private async closeIOSPicker() {
    // The new build's fee picker is a popover: dismiss it by its dismiss region. The screen's own
    // lowercase "close" button would close the whole payment, so it is not used here.
    const popoverDismiss = $('~PopoverDismissRegion')
    if (await popoverDismiss.isExisting().catch(() => false)) {
      await popoverDismiss.click()
      return
    }
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"Close", "Cancel", "modal_button_close", "BackButton"} OR label IN {"Close", "Cancel"})')
    await this.tap(close, 10000)
  }

  public async completeSwiftPaymentAndroid() {
    await BankTransferP2PIndividualPage.slideToPayAndroid()
    await markBrowserStackStep('Cross-border SWIFT payment submitted')
  }
}

export default new CrossBorderPaymentPage()
