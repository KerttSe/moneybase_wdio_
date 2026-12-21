
import BasePage from './BasePage'
import { waitForControlEnabled } from '../helpers/controlState.helper'
import { selectedChipIndexByColour } from '../helpers/chipSelection.helper'
import { $, $$, browser } from '@wdio/globals'
import HomeScreenPage from './HomeScreenPage'

export default class AutoTopUpPage extends BasePage {
  private validationRuleCreated = false
  private byAndroidResId(id: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${id}"] | //*[contains(@resource-id,"${id}")] | //*[@content-desc="${id}"])[1]`)
  }

  /* =========================
   * ANDROID: HOME / ACCOUNT (ensure Individual / Single)
   * ========================= */

  private get userAvatarBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/home_button_userAvatar"] | //*[contains(@resource-id,"home_button_userAvatar")])[1]')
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
    return $('//*[@resource-id="home_screen" or @resource-id="com.moneybase.qa:id/home_screen" or @content-desc="home_screen"]')
  }

  /* =========================
   * iOS: PROFILE PICKER (ensure Individual)
   * ========================= */

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get profilePickerIndividualItemIOS() {
    return $('-ios predicate string:name == "Individual" OR label == "Individual"')
  }

  private async ensureIndividualAccountIOS() {
    if (!browser.isIOS) return

    await HomeScreenPage.ensureIndividualAccount()
  }

  /* =========================
   * ANDROID: blocking AlertDialog
   * ========================= */

  private async dismissBlockingAlertAndroid(timeoutMs = 7000) {
    await this.dismissCommonAndroidAlert(timeoutMs).catch(() => false)
  }

  private async ensureHomeLandingAndroid() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})
    await this.dismissBlockingAlertAndroid(7000).catch(() => {})

    const isReady = async () => {
      await this.dismissBlockingAlertAndroid(1000).catch(() => {})
      await this.stabilizeAndroidHomeSurface(2500).catch(() => false)
      return (
        (await this.homeRootAndroid.isDisplayed().catch(() => false)) &&
        (await this.addFundsBtnAndroid.isDisplayed().catch(() => false))
      )
    }

    await browser.waitUntil(isReady, {
      timeout: 30000,
      interval: 500,
      timeoutMsg: 'Home Add Funds button did not appear',
    })
  }

  /* =========================
   * HOME: OPEN ADD FUNDS POPUP (same as AddFunds button)
   * ========================= */

  private get addFundsBtnAndroid() {
    return this.byAndroidResId('home_button_addFunds')
  }

  private get addFundsBtnIOS() {
    return $('-ios predicate string:name == "Add Funds" OR name == "plus"')
  }

  private get openBtn() {
    if (browser.isAndroid) return this.addFundsBtnAndroid
    return this.addFundsBtnIOS
  }

  private get addFundsScreen() {
    if (browser.isAndroid)
      return $(
        '//*[contains(@resource-id,"addFunds_screen") or contains(@resource-id,"addFunds_card_autoTopUp") or contains(@resource-id,"addFunds_card_cardTopUp")]'
      )
    // iOS: anchor to a cell unique to Add Funds screen (addFunds_item_card is accessible=true
    // and only exists here; avoids false-positive on the home "plus" button whose label is "Add Funds")
    return $('-ios predicate string: name == "addFunds_item_card" OR name == "addFunds_item_autoTopup" OR name == "addFunds_item_bankTransfer"')
  }

  /* =========================
   * ADD FUNDS POPUP: AUTO TOP-UP TILE
   * ========================= */

  private get autoTopUpTileAndroid() {
    return this.byAndroidResId('addFunds_card_autoTopUp')
  }

  private get autoTopUpTileIOS() {
    return $('-ios predicate string: name == "addFunds_item_autoTopup" OR name == "addFunds_card_autoTopUp"')
  }

  private get autoTopUpTile() {
    if (browser.isAndroid) return this.autoTopUpTileAndroid
    return this.autoTopUpTileIOS
  }

  /* =========================
   * AUTO TOP-UP LIST SCREEN
   * autoTopUpList_screen
   * autoTopUpList_button_back
   * autoTopUpDetails_button_addNew
   * ========================= */

  get autoTopUpListScreen() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpList_screen"] | //*[contains(@resource-id,"autoTopUpList_screen")])[1]')
    return $('-ios predicate string: name == "autoTopUpList_screen" OR name == "Auto Top-Up"')
  }

  get backBtnList() {
    if (browser.isAndroid)
      return this.byAndroidResId('autoTopUpList_button_back')
    return $('-ios predicate string: name == "BackButton" OR name == "autoTopUpList_button_back"')
  }

  get addNewBtn() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_button_addNew"] | //*[contains(@resource-id,"autoTopUpDetails_button_addNew")])[1]')
    return $('-ios predicate string: name == "autoTopUpDetails_button_addNew" OR label == "Add New" OR name == "Add New"')
  }

  /* =========================
   * AUTO TOP-UP DETAILS SCREEN
   * autoTopUpDetails_screen
   * autoTopUpDetails_button_back
   * autoTopUpDetails_picker_card
   * autoTopUpDetails_picker_currency
   * autoTopUpDetails_button_delete
   * autoTopUpDetails_button_save
   * autoTopUpDetails_input_customAmount
   * autoTopUpDetails_button_customAmountDone
   * ========================= */

  get autoTopUpDetailsScreen() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_screen"] | //*[contains(@resource-id,"autoTopUpDetails_screen")])[1]')
    return $('-ios predicate string: name == "autoTopUpDetails_screen" OR name == "Auto Top-Up"')
  }

  get backBtnDetails() {
    if (browser.isAndroid)
      return this.byAndroidResId('autoTopUpDetails_button_back')
    return $('-ios predicate string: name == "BackButton" OR name == "autoTopUpDetails_button_back"')
  }

  get cardPicker() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_button_pickCard"] | //*[contains(@resource-id,"autoTopUpDetails_button_pickCard")])[1]')
    return $('-ios predicate string: name == "autoTopup_item_cardPicker" OR name == "autoTopUpDetails_picker_card" OR name == "autoTopUpDetails_button_pickCard" OR name CONTAINS[c] "cardPicker" OR name CONTAINS[c] "pickCard"')
  }

  get currencyPicker() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_button_pickCurrency"] | //*[contains(@resource-id,"autoTopUpDetails_button_pickCurrency")])[1]')
    return $('-ios predicate string: name == "autoTopup_item_currencyPicker" OR name == "autoTopUpDetails_picker_currency"')
  }

  get deleteBtn() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_button_delete"] | //*[contains(@resource-id,"autoTopUpDetails_button_delete")])[1]')
    return $('-ios predicate string: name == "autoTopup_button_delete" OR name == "autoTopUpDetails_button_delete"')
  }

  private get confirmDeleteBtnAndroidByText() {
    return $('//*[@text="Confirm" or @content-desc="Confirm"]')
  }

  private get confirmDeleteBtnAndroidByAlertId() {
    return this.byAndroidResId('alert_button_Confirm')
  }

  private get confirmDeleteBtnAndroidByAlertA11y() {
    return $('~alert_button_Confirm')
  }

  private get confirmDeleteBtnAndroidByModalPrimaryId() {
    return this.byAndroidResId('modal_button_primary')
  }

  private get confirmDeleteBtnAndroidByModalPrimaryA11y() {
    return $('~modal_button_primary')
  }

  private get confirmDeleteBtnAndroidByTextContains() {
    return $('//*[contains(@text,"Confirm") or contains(@content-desc,"Confirm")]')
  }

  private get confirmDeleteBtnAndroidByDesc() {
    return $('//*[@content-desc="Confirm" or @text="Confirm"]')
  }

  private get confirmDeleteBtnAndroidByButton1() {
    return $('(//*[@resource-id="android:id/button1"])[1]')
  }

  private get confirmDeleteBtnAndroidByButton1Id() {
    return $('id=android:id/button1')
  }

  private get confirmDeleteBtnIOS() {
    return $('-ios predicate string: name == "alert_button_Confirm" OR name == "Confirm" OR label == "Confirm"')
  }

  get saveBtn() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_button_save"] | //*[contains(@resource-id,"autoTopUpDetails_button_save")])[1]')
    return $('//*[@name="autoTopup_button_save" or @name="autoTopUpDetails_button_save"]//XCUIElementTypeStaticText[@name="Save"]')
  }

  /**
   * TC3343 on Android 2.27.0: Save stays enabled on an unchanged rule but saving changes nothing.
   * Tap it, check the rule is still the single €500 → €1500 rule, then reopen it for cleanup.
   */
  async verifyUnchangedRuleSaveIsNoOp() {
    if (!browser.isAndroid || !await this.saveBtn.isEnabled().catch(() => false)) {
      await this.verifySaveEnabled(false)
      return
    }
    await this.tap(this.saveBtn)
    const left = await browser.waitUntil(async () =>
      await this.addFundsScreen.isDisplayed().catch(() => false) ||
      await this.autoTopUpListScreen.isDisplayed().catch(() => false) ||
      await this.openBtn.isDisplayed().catch(() => false), {
      timeout: 8000, interval: 500,
    }).then(() => true).catch(() => false)
    if (!left) {
      // Save did nothing: the form stays open with the same rule, which is what TC3343 needs.
      await this.deleteBtn.waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3343: the rule form should stay open after a no-op Save' })
      await this.verifyValidationSelections(true)
      return
    }
    if (!await this.autoTopUpListScreen.isDisplayed().catch(() => false)) {
      await this.openFromHome()
      await this.goToAutoTopUpList()
    }
    await this.validationRuleRowAndroid.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3343: the €500 → €1500 rule should be unchanged after Save' })
    const rows = await $$('//*[@clickable="true"][.//*[contains(@text,"When balance falls below")]]').length
    if (rows !== 1) throw new Error(`TC3343: saving an unchanged rule should not add a rule (found ${rows})`)
    await this.tap(this.validationRuleRowAndroid)
    await this.deleteBtn.waitForDisplayed({ timeout: 10000 })
  }

  async verifySaveEnabled(enabled: boolean) {
    const control = browser.isIOS
      ? $('//*[@name="autoTopup_button_save" or @name="autoTopUpDetails_button_save"][1]')
      : this.saveBtn
    await this.autoTopUpDetailsScreen.waitForExist({ timeout: 10000 })
    if (browser.isIOS && !enabled) {
      // SwiftUI reports a blocked Save as enabled; check behaviour: tapping it must keep the form open.
      await control.waitForExist({ timeout: 10000 })
      await this.tap(control).catch(() => {})
      await browser.pause(2000)
      if (!await this.cardPicker.isExisting().catch(() => false)) {
        throw new Error('Auto Top-Up Save must be disabled: tapping it closed the form')
      }
      return
    }
    await waitForControlEnabled(control, enabled, 'Auto Top-Up Save')
  }

  private get validationThresholdSection() {
    return browser.isIOS
      ? $('~autoTopup_item_lowBarierPicker')
      : $('//android.widget.TextView[@text="When balance falls below:"]/following-sibling::android.view.View[1]')
  }

  private get validationAmountSection() {
    return browser.isIOS
      ? $('~autoTopup_item_amountPicker')
      : $('//android.widget.TextView[@text="Add the following amount:"]/following-sibling::android.view.View[1]')
  }

  private async validationAmountControls() {
    // App 2.26+: the Custom Amount sheet's text field has no accessibility id.
    if (browser.isIOS) return { input: this.customAmountInput, done: this.customAmountDoneBtn }
    if (await this.customAmountModalInputAndroid.isExisting()) {
      return { input: this.customAmountModalInputAndroid, done: this.customAmountModalDoneBtnAndroid }
    }
    return { input: this.customAmountInput, done: this.customAmountDoneBtn }
  }

  /**
   * Sometimes the Custom amount sheet exposes only its root (autoTopUpCustomAmountModal_screen) to
   * UiAutomator while its field already has focus and the keyboard is up. Type into the focused field
   * and confirm with the keyboard tick. Returns false when the normal, exposed field should be used.
   */
  private async enterAmountIntoUnexposedModalAndroid(amount: string) {
    const other = this.validationAmountSection.$('.//*[@content-desc="Other" or @text="Other"]')
    await other.waitForDisplayed({ timeout: 10000 })
    await this.tap(other)
    const modal = $('//*[contains(@resource-id,"autoTopUpCustomAmountModal_screen")]')
    await browser.waitUntil(
      async () => await this.customAmountModalInputAndroid.isExisting().catch(() => false)
        || await this.customAmountInput.isExisting().catch(() => false)
        || await modal.isExisting().catch(() => false),
      { timeout: 10000, interval: 300 },
    ).catch(() => {})
    await browser.pause(800)
    const exposed = await this.customAmountModalInputAndroid.isExisting().catch(() => false)
      || await this.customAmountInput.isExisting().catch(() => false)
    if (exposed || !await modal.isExisting().catch(() => false)) {
      // Leave the sheet open for the normal flow, which taps Other again only when needed.
      return false
    }
    console.warn('[AutoTopUp] Custom amount sheet exposes no field; typing into the focused field')
    await browser.keys(amount.replace(/\.0+$/, '').split(''))
    await browser.pressKeyCode(66).catch(() => {}) // keyboard tick / Enter
    await modal.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    if (await modal.isExisting().catch(() => false)) {
      throw new Error('Custom amount sheet stayed open after typing the amount (Android)')
    }
    return true
  }

  async openValidationAmountEditor() {
    // While the Custom amount sheet is open the amount section is hidden from the hierarchy.
    const alreadyOpen = browser.isAndroid && (
      await this.customAmountModalInputAndroid.isExisting().catch(() => false)
      || await this.customAmountInput.isDisplayed().catch(() => false))
    if (!alreadyOpen) {
      await this.validationAmountSection.waitForExist({ timeout: 10000 })
      const other = this.validationAmountSection.$(browser.isIOS
        ? '-ios predicate string:name == "amountPicker_item_Other" OR label == "Other"'
        : './/*[@content-desc="Other" or @text="Other"]')
      await other.waitForDisplayed({ timeout: 10000 })
      await this.tap(other)
    }
    // The custom amount modal renders its input a moment after the sheet opens; wait before picking the field.
    if (browser.isAndroid) {
      await browser.waitUntil(
        async () => await this.customAmountModalInputAndroid.isExisting().catch(() => false)
          || await this.customAmountInput.isExisting().catch(() => false),
        { timeout: 10000, interval: 300 },
      ).catch(() => {})
    }
    const { input } = await this.validationAmountControls()
    await input.waitForDisplayed({ timeout: 10000 })
  }

  async enterValidationCustomAmount(amount: string) {
    const { input } = await this.validationAmountControls()
    await input.waitForDisplayed({ timeout: 10000 })
    await input.clearValue()
    await input.setValue(amount.replace(/\.0+$/, ''))
    const actual = browser.isIOS ? await input.getAttribute('value') : await input.getText()
    const cents = (value: string) => {
      let normalized = value.replace(/EUR|\s|€/gi, '')
      if (normalized.includes(',') && normalized.includes('.')) {
        normalized = normalized.lastIndexOf(',') > normalized.lastIndexOf('.') ? normalized.replace(/\./g, '').replace(',', '.') : normalized.replace(/,/g, '')
      } else {
        normalized = /^\d{1,3}(?:,\d{3})+$/.test(normalized) ? normalized.replace(/,/g, '') : normalized.replace(',', '.')
      }
      if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null
      const [whole, fraction = ''] = normalized.split('.')
      return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
    }
    const expected = cents(amount)
    if (expected === null || cents(actual) !== expected) {
      throw new Error('TEST_PRECONDITION: Auto Top-Up amount input did not retain the requested validation value')
    }
  }

  /**
   * Lead TC5776 (Android 2.28): picking a card added less than 30 days ago opens the Auto Top-Up rationale sheet
   * ("available in 30 days, after your first Card Top Up"); after OK the card is not selected and the currency
   * picker stays hidden. Nothing is saved.
   */
  /** Lead TC5776 (iOS 2.26): a card added in the last 30 days cannot be chosen; a sheet says it is available in 30 days. Nothing is saved. */
  async verifyRecentCardNotSelectableIOS(cardLabel: string) {
    const texts = async () => [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button|Cell) [^>]*?(?:label|name)="([^"]*)"/g)].map((m) => m[1])
    await this.cardPicker.waitForExist({ timeout: 40000, timeoutMsg: 'Auto Top-Up details have no card picker (iOS)' })
    await this.tap(this.cardPicker)
    await browser.pause(1500)
    const card = $(`-ios predicate string:(label CONTAINS "${cardLabel}" OR name CONTAINS "${cardLabel}") AND visible == 1`)
    if (!(await card.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false))) {
      throw new Error(`TC5776: card ${cardLabel} is not listed in the card picker (iOS): ${(await texts()).slice(0, 30).join(' | ')}`)
    }
    console.log(`[AutoTopUp] TC5776 iOS card picker: ${(await texts()).slice(0, 25).join(' | ')}`)
    await card.click()
    const reason = $('-ios predicate string:label CONTAINS[c] "30 days"')
    if (!(await reason.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false))) {
      throw new Error(`TC5776: choosing a recently added card did not explain the 30-day wait (iOS): ${(await texts()).slice(0, 30).join(' | ')}`)
    }
    const text = String(await reason.getAttribute('label'))
    console.log(`[AutoTopUp] TC5776 iOS rationale: ${text}`)
    if (!/available in 30 days/i.test(text)) throw new Error(`TC5776: the sheet should say Auto Top-Up becomes available in 30 days (iOS), got: ${text}`)
    // iOS 2.26: the sheet's OK is an "alert_button_OK" view, not a Button.
    const ok = $('-ios predicate string:name == "alert_button_OK" OR (type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Got it"})')
    await ok.waitForExist({ timeout: 5000, timeoutMsg: 'TC5776: the rationale sheet has no OK (iOS)' })
    await ok.click()
    await reason.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC5776: OK did not close the rationale sheet (iOS)' })
    await browser.pause(800)
    const after = await texts()
    if (after.some((t) => t.includes(cardLabel)) && (await this.currencyPicker.isExisting().catch(() => false)) && !(await this.cardPicker.isExisting().catch(() => false))) {
      throw new Error('TC5776: the recently added card was selected (iOS)')
    }
    console.log(`[AutoTopUp] TC5776 iOS after OK: ${after.slice(0, 20).join(' | ')}`)
  }

  async verifyRecentCardNotSelectableAndroid(cardLabel: string) {
    if (!browser.isAndroid) throw new Error('verifyRecentCardNotSelectableAndroid: Android only')
    await this.cardPicker.waitForExist({ timeout: 15000 })
    await this.tap(this.cardPicker)
    const card = $(`//*[contains(@text,"${cardLabel}") or contains(@content-desc,"${cardLabel}")]`)
    await card.waitForExist({ timeout: 15000, timeoutMsg: `TC5776: card ${cardLabel} is not listed in the card picker` })
    await this.tap(card)
    const sheet = $('//*[contains(@resource-id,"autoTopUpRationaleModal_screen")]')
    await sheet.waitForExist({ timeout: 10000, timeoutMsg: 'TC5776: choosing a recently added card did not open the 30-day rationale sheet' })
    const texts = [...String(await browser.getPageSource()).matchAll(/ text="([^"]+)"/g)].map((m) => m[1])
    const reason = texts.find((t) => /30 days/i.test(t)) || ''
    console.log(`[AutoTopUp] TC5776 rationale: ${reason}`)
    if (!/available in 30 days/i.test(reason)) throw new Error(`TC5776: the sheet should say Auto Top-Up becomes available in 30 days, got: ${texts.join(' | ')}`)
    // A direct click: tap() first runs the blocking-popup cleanup, which closes this sheet on its own.
    await $('//*[contains(@resource-id,"autoTopUpRationaleModal_button_ok")]').click()
    await sheet.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC5776: OK did not close the rationale sheet' })
    await browser.pause(800)
    if (await this.currencyPicker.isExisting().catch(() => false)) {
      throw new Error('TC5776: the recently added card was selected (the currency picker appeared)')
    }
  }

  /** Lead TC5789: the Auto Top-Up custom amount takes at most 9 digits; extra digits are not added. Nothing is saved. */
  async verifyCustomAmountMaxDigits() {
    const { input } = await this.validationAmountControls()
    await input.waitForDisplayed({ timeout: 10000 })
    await input.clearValue()
    const typed = '123456789012'
    await input.setValue(typed)
    await browser.pause(500)
    const shown = String(browser.isIOS ? await input.getAttribute('value') : await input.getText())
    const whole = shown.replace(/EUR|€|\s/gi, '').split(/[.](?=\d{1,2}$)/)[0].replace(/\D/g, '')
    console.log(`[AutoTopUp] TC5789 typed ${typed}, field shows "${shown}" (${whole.length} digits)`)
    await input.clearValue().catch(() => {})
    if (!whole.length) throw new Error(`TC5789: the custom amount field shows no digits after typing ${typed} ("${shown}")`)
    if (whole.length > 9) throw new Error(`TC5789: the custom amount should keep at most 9 digits, it shows ${whole.length} ("${shown}")`)
    if (!typed.startsWith(whole)) throw new Error(`TC5789: the kept digits should be the first ones typed, got "${shown}"`)
  }

  async verifyValidationAmountDoneEnabled(enabled: boolean) {
    const { input, done } = await this.validationAmountControls()
    await input.waitForDisplayed({ timeout: 10000 })
    if (browser.isIOS && !enabled && await done.isEnabled().catch(() => false)) {
      // App 2.26 (SwiftUI) reports Done as enabled when it is blocked; a tap must keep the Custom Amount sheet.
      await done.click()
      await browser.pause(2000)
      if (!await input.isExisting().catch(() => false)) {
        throw new Error('Auto Top-Up custom amount Done must be disabled: tapping it closed the Custom Amount sheet')
      }
      return
    }
    await waitForControlEnabled(done, enabled, 'Auto Top-Up custom amount Done')
  }

  async selectAlternativeValidationCurrency() {
    await this.currencyPicker.waitForDisplayed({ timeout: 10000 })
    await this.tap(this.currencyPicker)
    const candidates = ['USD', 'US Dollar', 'US Dollars', 'GBP', 'British Pound', 'Pound Sterling', 'CHF', 'Swiss Franc']
    let selected: Awaited<ReturnType<typeof $>> | undefined
    await browser.waitUntil(async () => {
      for (const name of candidates) {
        const item = $(browser.isIOS
          ? `-ios predicate string:name == "${name}" OR label == "${name}" OR name BEGINSWITH "${name} " OR label BEGINSWITH "${name} "`
          : `//*[@text="${name}" or @content-desc="${name}" or starts-with(@text,"${name} ") or starts-with(@content-desc,"${name} ")]`)
        if (await item.isDisplayed()) { selected = item; return true }
      }
      return false
    }, { timeout: 15000, interval: 500, timeoutMsg: 'TEST_PRECONDITION: selected card must support a second currency (USD, GBP or CHF); alternatively set AUTO_TOP_UP_TEST_SECOND_CURRENCY' })
    await this.tap(selected!)
    await this.autoTopUpDetailsScreen.waitForExist({ timeout: 10000 })
  }

  async configureValidationAmounts(amount: string) {
    if (browser.isIOS) await this.selectPreset500IOS()
    else {
      const preset = this.validationThresholdSection.$('.//*[@content-desc="€500" or @text="€500"]')
      await preset.waitForDisplayed({ timeout: 10000 })
      await this.tap(preset)
      if (await this.enterAmountIntoUnexposedModalAndroid(amount)) return
    }
    await this.openValidationAmountEditor()
    await this.enterValidationCustomAmount(amount)
    await this.verifyValidationAmountDoneEnabled(true)
    const { input, done } = await this.validationAmountControls()
    await this.tap(done)
    await input.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  async verifyValidationSelections(selected: boolean) {
    if (browser.isAndroid) {
      // 2.27.0 Compose chips expose no selected/checked state; the custom amount chip text and Save carry it.
      // A new form shows "€1,500"; a saved rule shows "€1500".
      const customAmount = $('//android.widget.TextView[@text="Add the following amount:"]/following::*[contains(@text,"1,500") or contains(@content-desc,"1,500") or contains(@text,"1500") or contains(@content-desc,"1500")][1]')
      await this.validationAmountSection.waitForExist({ timeout: 10000 })
      await browser.waitUntil(async () => (await customAmount.isDisplayed().catch(() => false)) === selected, {
        timeout: 10000,
        interval: 500,
        timeoutMsg: `Auto Top-Up amount must ${selected ? 'show the entered €1,500' : 'be cleared after currency change'}`,
      })
      return
    }
    for (const [label, section] of [['threshold', this.validationThresholdSection], ['amount', this.validationAmountSection]] as const) {
      await section.waitForExist({ timeout: 10000 })
      // Builds before 2.26 mark the chosen chip selected; 2.26 exposes no state, so fall back to the chip colour.
      // Without marked state and without at least two chips there is nothing to judge by, so neither outcome passes.
      const readChosen = async () => {
        const marked = await section.$$('.//*[@selected="true" or @checked="true"]')
        if ((await marked.length) > 0) return true
        const chips = Array.from(await section.$$('.//XCUIElementTypeButton[starts-with(@name,"amountPicker_item_")]')) as WebdriverIO.Element[]
        if (chips.length < 2) return undefined
        return (await selectedChipIndexByColour(chips)) >= 0
      }
      await browser.waitUntil(async () => (await readChosen()) === selected, { timeout: 10000, interval: 1000, timeoutMsg: `Auto Top-Up ${label} must ${selected ? 'expose a selected value' : 'be cleared after currency change'}` })
    }
  }

  async openValidationExistingRule(accessibilityId: string) {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    const rule = $(`~${accessibilityId}`)
    await rule.waitForDisplayed({ timeout: 10000 })
    await this.tap(rule)
    await this.autoTopUpDetailsScreen.waitForExist({ timeout: 10000 })
    await this.deleteBtn.waitForDisplayed({ timeout: 10000 })
    await this.verifyValidationSelections(true)
  }

  async prepareValidationExistingRule(cardLabel: string, accessibilityId?: string) {
    if (accessibilityId) return this.openValidationExistingRule(accessibilityId)
    await this.openFromHome()
    await this.goToAutoTopUpList()
    // With no saved rules the app opens the new-rule form directly. Its
    // threshold heading has the same text as a list row on Android.
    const detailsOpen = await this.cardPicker.isDisplayed()
    if (detailsOpen && await this.deleteBtn.isDisplayed()) {
      await this.verifyValidationSelections(true)
      return
    }
    const existing = $(browser.isIOS
      ? '-ios predicate string:name BEGINSWITH "autoTopupList_item_active_"'
      : '//*[starts-with(@content-desc,"When balance falls below:") or starts-with(@text,"When balance falls below:")]')
    if (!detailsOpen && await existing.isDisplayed()) {
      await this.tap(existing)
    } else {
      if (!cardLabel) throw new Error('CONFIGURATION_ERROR: selected account cardLastFour is required')
      await this.tapAddNew()
      await this.selectCard(cardLabel)
      await this.selectCurrency('Euro')
      await this.configureValidationAmounts('1500')
      await this.verifySaveEnabled(true)
      await this.saveSmokeAutoTopUp({ cardLabel, currency: 'Euro', amount: 1500 })
      this.validationRuleCreated = true
      await this.ensureOnHomeScreen()
      await this.openFromHome()
      await this.goToAutoTopUpList()
      // 2.27.0 lists the threshold and the "Add: € 1500" amount as separate texts in one row.
      const createdRow = browser.isAndroid
        ? $('(//*[@clickable="true"][.//*[contains(@text,"When balance falls below")]][.//*[starts-with(@text,"Add:") and (contains(@text,"1500") or contains(@text,"1,500"))]])[last()]')
        : undefined
      const created = createdRow && await createdRow.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)
        ? createdRow
        : await this.findThresholdRuleElement(1500)
      if (!created) throw new Error('TEST_PRECONDITION: saved validation rule could not be found')
      await this.tap(created)
    }
    // 2.28 loads a saved rule behind a full-screen spinner that can take over 10 s on staging.
    await this.deleteBtn.waitForDisplayed({ timeout: 30000 })
    await this.verifyValidationSelections(true)
  }

  private get validationRuleRowAndroid() {
    // Our €500/€1500 rule in either orientation: 2.28 lists it as "When balance falls below: € 1500" / "Add: € 500".
    return $('(//*[@clickable="true"][.//*[contains(@text,"When balance falls below")]][.//*[contains(@text,"1500") or contains(@text,"1,500")]][.//*[(starts-with(@text,"Add:") or contains(@text,"falls below")) and contains(@text,"500") and not(contains(@text,"1500")) and not(contains(@text,"1,500"))]])[last()]')
  }

  /**
   * Deletes the €500 → €1500 rule a failed validation spec left behind. Any EUR rule blocks
   * new EUR rules ("Auto top-up is already enabled for the selected currency"). Call on the list.
   */
  async removeLeftoverValidationRule() {
    if (browser.isIOS) return this.removeLeftoverValidationRuleIOS()
    if (!browser.isAndroid) return
    if (await this.cardPicker.isDisplayed().catch(() => false)) return
    if (!await this.validationRuleRowAndroid.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false)) {
      const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map((m) => m[1])
      console.log(`[AutoTopUp][cleanup] No €500 → €1500 rule row matched; list shows: ${texts.join(' | ').slice(0, 1500)}`)
      return
    }
    console.warn('[AutoTopUp][cleanup] Deleting leftover €500 → €1500 validation rule before the spec')
    await this.tap(this.validationRuleRowAndroid)
    await this.deleteAutoTopUp()
    await this.confirmDeleteAutoTopUp()
    // After deleting, 2.27.0 lands on Add Funds (Select Deposit Method), or with no rules left
    // straight on the new-rule form; only fall back to Home when neither shows.
    const landed = await browser.waitUntil(async () => {
      if (await this.cardPicker.isDisplayed().catch(() => false)) return 'details'
      if (await this.autoTopUpListScreen.isDisplayed().catch(() => false)) return 'list'
      if (await this.addFundsScreen.isDisplayed().catch(() => false)) return 'addFunds'
      return false
    }, { timeout: 15000, interval: 500 }).catch(() => 'unknown')
    if (landed === 'details' || landed === 'list') return
    if (landed !== 'addFunds') {
      await this.ensureOnHomeScreen()
      await this.openFromHome()
    }
    await this.goToAutoTopUpList()
  }

  // iOS 2.26 names each list row after its rule: autoTopupList_item_<state>_€<below>_€<add>.
  private async removeLeftoverValidationRuleIOS() {
    if (await this.cardPicker.isDisplayed().catch(() => false)) return
    const row = $('-ios predicate string:type == "XCUIElementTypeCell" AND name BEGINSWITH "autoTopupList_item_" AND name ENDSWITH "_€500_€1500"')
    if (!await row.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false)) return
    console.warn('[AutoTopUp][cleanup] Deleting leftover €500 → €1500 rule before the spec (iOS)')
    await this.tap(row)
    await this.deleteAutoTopUp()
    await this.confirmDeleteAutoTopUp()
    await row.waitForDisplayed({ reverse: true, timeout: 20000 }).catch(() => {})
    if (!await this.addNewBtn.isDisplayed().catch(() => false)) {
      await this.ensureOnHomeScreen()
      await this.openFromHome()
      await this.goToAutoTopUpList()
    }
  }

  async cleanupValidationExistingRule() {
    if (!this.validationRuleCreated) return
    // The unchanged-rule spec stays on this rule's details screen. Never delete a
    // pre-existing rule, or a generic first list item, as part of cleanup.
    await this.deleteBtn.waitForDisplayed({ timeout: 10000 })
    await this.deleteAutoTopUp()
    await this.confirmDeleteAutoTopUp()
    this.validationRuleCreated = false
  }

  get customAmountInput() {
    if (browser.isAndroid)
      return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_input_customAmount"] | //*[contains(@resource-id,"autoTopUpDetails_input_customAmount")])[1]')
    return $('-ios predicate string: name == "autoTopUpDetails_input_customAmount" OR type == "XCUIElementTypeTextField"')
  }

  private get customAmountModalScreenAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpCustomAmountModal_screen"] | //*[contains(@resource-id,"autoTopUpCustomAmountModal_screen")])[1]')
  }

  private get customAmountModalInputAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpCustomAmountModal_input"] | //*[contains(@resource-id,"autoTopUpCustomAmountModal_input")])[1]')
  }

  private get presetAmount500Android() {
    return $('//*[@content-desc="€500" or @text="€500"]')
  }

  private get addFollowingAmount500Android() {
    return $(
      '//android.widget.TextView[@text="Add the following amount:"]/following-sibling::android.view.View[1]//android.view.View[@content-desc="€500"]'
    )
  }

  private get presetAmountOtherAndroid() {
    return $('//*[@content-desc="Other" or @text="Other"]')
  }

  private get thresholdOtherAndroid() {
    return $(
      '//android.widget.TextView[@text="When balance falls below:"]/following-sibling::android.view.View[1]//android.view.View[@content-desc="Other"]'
    )
  }

  private get amountEditTextAndroid() {
    return $('//android.widget.EditText')
  }

  get customAmountDoneBtn() {
    if (browser.isAndroid)
      return $(
        '(//*[@resource-id="com.moneybase.qa:id/autoTopUpDetails_button_customAmountDone"] | //*[contains(@resource-id,"autoTopUpDetails_button_customAmountDone")])[1]'
      )
    return $('-ios predicate string: name == "autoTopUpDetails_button_customAmountDone" OR name == "Done" OR label == "Done"')
  }

  private get customAmountModalDoneBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/autoTopUpCustomAmountModal_button_done"] | //*[contains(@resource-id,"autoTopUpCustomAmountModal_button_done")])[1]')
  }

  private get amountOtherBtnIOS() {
    return $('-ios predicate string: name == "amountPicker_item_Other" OR name == "Other" OR label == "Other"')
  }

  private get customAmountDoneBtnAndroidByText() {
    return $('//*[@text="Done" or @content-desc="Done"]')
  }

  /* =========================
   * PUBLIC FLOWS
   * ========================= */

  /**
   * Opens the Add Funds popup from the home screen.
   * Same behaviour as the Add Funds button flow.
   */
  async openFromHome() {
    if (browser.isAndroid) {
      // 2.27.0 returns to Add Funds after saving or deleting a rule; the account check needs Home.
      const addFundsAlreadyOpen = await this.addFundsScreen.isDisplayed().catch(() => false)
      if (addFundsAlreadyOpen) return

      await this.ensureSingleAccountAndroid()

      await this.ensureHomeLandingAndroid()

      await this.openBtn.waitForExist({ timeout: 15000 })
      await this.tap(this.openBtn)
      await this.addFundsScreen.waitForExist({ timeout: 15000 })
      return
    }

    if (browser.isIOS) {
      const addFundsAlreadyOpen = await this.addFundsScreen.isExisting().catch(() => false)
      if (addFundsAlreadyOpen) return
      await this.ensureIndividualAccountIOS()

      // Loader may intercept the tap — retry until Add Funds screen appears
      await this.openBtn.waitForExist({ timeout: 15000 })
      await browser.waitUntil(
        async () => {
          await this.openBtn.click().catch(() => {})
          return this.addFundsScreen.isExisting().catch(() => false)
        },
        { timeout: 20000, interval: 1500 }
      )
    }
  }

  /**
   * Taps the Auto Top-Up tile inside the Add Funds popup
   * and waits for the Auto Top-Up List screen to appear.
   */
  async goToAutoTopUpList() {
    // Ensure Add Funds screen is visible first
    await this.addFundsScreen.waitForExist({ timeout: 10000 })
    await browser.pause(500)
    
    await this.autoTopUpTile.waitForExist({ timeout: 15000 })
    // The iOS details anchor also matches the tile's own "Auto Top-Up" label, so the tile must be gone too.
    await this.tapAndVerify(
      this.autoTopUpTile,
      async () =>
        (browser.isAndroid || !(await this.autoTopUpTile.isExisting().catch(() => false))) && (
          (await this.autoTopUpListScreen.isExisting().catch(() => false)) ||
          (await this.autoTopUpDetailsScreen.isExisting().catch(() => false))),
      'Add Funds → Auto Top-Up tile (list or details should open)',
    )
  }

  /**
   * Taps "Add New" on the Auto Top-Up List screen
   * and waits for the Details screen to appear.
   */
  async tapAddNew() {
    // Both the list and details can have the title "Auto Top-Up" on iOS.
    const alreadyOnDetails = await this.cardPicker.isDisplayed()
    if (alreadyOnDetails) return

    await this.autoTopUpListScreen.waitForExist({ timeout: 15000 })
    await this.addNewBtn.waitForExist({ timeout: 5000 })
    await this.tapAndVerify(
      this.addNewBtn,
      // On iOS the list and the details share the "Auto Top-Up" title, so only the card picker proves the form opened.
      async () => browser.isIOS
        ? this.cardPicker.isExisting().catch(() => false)
        : this.autoTopUpDetailsScreen.isExisting().catch(() => false),
      'Auto Top-Up → Add New (details should open)',
    )
  }

  /**
   * Selects a card from the card picker.
   * @param cardLabel - visible label / accessibility value of the card to pick
   */
  async selectCard(cardLabel: string) {
    await this.cardPicker.waitForExist({ timeout: 15000 })
    await this.tap(this.cardPicker)

    const cardItem = browser.isAndroid
      ? $(`//*[contains(@text,"${cardLabel}") or contains(@content-desc,"${cardLabel}")]`)
      : $(`-ios predicate string: label CONTAINS "${cardLabel}" OR name CONTAINS "${cardLabel}"`)

    await cardItem.waitForExist({ timeout: 15000 })
    await this.tap(cardItem)
    await browser.pause(300)
  }

  /**
   * Selects a currency from the currency picker.
   * @param currency - e.g. "EUR", "USD"
   */
  async selectCurrency(currency: string) {
    await this.currencyPicker.waitForExist({ timeout: 15000 })
    await this.tap(this.currencyPicker)

    if (browser.isIOS) {
      await browser.pause(800)
      // Try full name first, then ISO code (e.g. "Euro" → "EUR")
      const currencyCode = currency.length === 3 ? currency.toUpperCase() : currency.slice(0, 3).toUpperCase()
      const predicates = [
        `-ios predicate string: label CONTAINS "${currency}" OR name CONTAINS "${currency}"`,
        `-ios predicate string: label CONTAINS "${currencyCode}" OR name CONTAINS "${currencyCode}"`,
        `-ios predicate string: value CONTAINS "${currency}" OR value CONTAINS "${currencyCode}"`,
        `-ios class chain:**/XCUIElementTypeCell[\`label CONTAINS "${currency}"\`]`,
        `-ios class chain:**/XCUIElementTypeStaticText[\`label CONTAINS "${currency}"\`]`,
      ]
      for (const pred of predicates) {
        const el = $(pred)
        const found = await el.waitForExist({ timeout: 4000 }).then(() => true).catch(() => false)
        if (found) {
          await this.tap(el)
          await browser.pause(300)
          return
        }
      }
      throw new Error(`Currency item "${currency}" not found on iOS after trying multiple selectors`)
    }

    const currencyItem = $(`//*[contains(@text,"${currency}") or contains(@content-desc,"${currency}")]`)
    await currencyItem.waitForExist({ timeout: 15000 })
    await this.tap(currencyItem)
    await browser.pause(300)
  }

  /**
   * Enters a custom top-up amount and confirms via the "Done" button.
   * @param amount - numeric amount
   */
  async enterCustomAmount(amount: number | string) {
    if (browser.isAndroid) {
      const inputInitiallyVisible = await this.customAmountInput.isDisplayed().catch(() => false)

      if (!inputInitiallyVisible) {
        const anyOtherByDesc = $('//android.view.View[contains(@content-desc,"Other")]')
        const anyOtherByText = $('//*[@text="Other" or @content-desc="Other"]')

        const otherCandidates = [
          this.thresholdOtherAndroid,
          this.presetAmountOtherAndroid,
          anyOtherByDesc,
          anyOtherByText,
        ]

        for (const candidate of otherCandidates) {
          const visible = await candidate.isDisplayed().catch(() => false)
          if (!visible) continue
          await this.tap(candidate)
          break
        }
      }

      const byIdVisible = await this.customAmountInput.isDisplayed().catch(() => false)
      const modalVisible = await this.customAmountModalScreenAndroid.isDisplayed().catch(() => false)
      const modalInputVisible = await this.customAmountModalInputAndroid.isDisplayed().catch(() => false)

      if (byIdVisible) {
        await this.tap(this.customAmountInput)
        await this.customAmountInput.clearValue().catch(() => {})
        await this.customAmountInput.setValue(String(amount))
      } else if (modalVisible || modalInputVisible) {
        await this.customAmountModalInputAndroid.waitForExist({ timeout: 7000 })
        await this.tap(this.customAmountModalInputAndroid)
        await this.customAmountModalInputAndroid.clearValue().catch(() => {})
        await this.customAmountModalInputAndroid.setValue(String(amount))
      } else {
        const byClassVisible = await this.amountEditTextAndroid
          .waitForExist({ timeout: 7000 })
          .then(() => true)
          .catch(() => false)

        if (!byClassVisible) {
          throw new Error('Could not open custom amount input for Auto Top-Up')
        }

        await this.tap(this.amountEditTextAndroid)
        await this.amountEditTextAndroid.clearValue().catch(() => {})
        await this.amountEditTextAndroid.setValue(String(amount))
      }

      await browser.pause(300)

      const doneByIdVisible = await this.customAmountDoneBtn.isDisplayed().catch(() => false)
      const modalDoneVisible = await this.customAmountModalDoneBtnAndroid.isDisplayed().catch(() => false)
      if (doneByIdVisible) {
        await this.tap(this.customAmountDoneBtn)
      } else if (modalDoneVisible) {
        await this.customAmountModalDoneBtnAndroid.waitForEnabled({ timeout: 7000 })
        await this.tap(this.customAmountModalDoneBtnAndroid)
      } else {
        await this.customAmountDoneBtnAndroidByText.waitForExist({ timeout: 7000 })
        await this.tap(this.customAmountDoneBtnAndroidByText)
      }

      await browser.pause(400)
      return
    }

    if (browser.isIOS) {
      // iOS: шукаємо саме у нижньому блоці (autoTopup_item_amountPicker)
      const amountCell = await $('-ios predicate string: name == "autoTopup_item_amountPicker"')
      const cellVisible = await amountCell.isDisplayed().catch(() => false)
      if (!cellVisible) throw new Error('Amount picker cell not visible on iOS')
      const normalized = String(amount).replace(/^€\s?/, '').trim()
      // Якщо amount = 50/200/500 — клікнути preset
      const presetBtn = await amountCell.$(`-ios predicate string: name == "amountPicker_item_€${normalized}" OR label == "€${normalized}"`)
      if (await presetBtn.isDisplayed().catch(() => false)) {
        await this.tap(presetBtn)
        await browser.pause(300)
        return
      }
      // Вводимо суму у input (спочатку пробуємо знайти поле, якщо не знайдено — тиснемо Other і пробуємо ще раз)
      let inputSet = false
      let inputCandidates = [
        this.customAmountInput,
        await amountCell.$('-ios class chain:**/XCUIElementTypeTextField[`visible == 1`]'),
        await amountCell.$('-ios class chain:**/XCUIElementTypeTextView[`visible == 1`]'),
      ]
      for (const input of inputCandidates) {
        const visible = await input.isDisplayed().catch(() => false)
        if (!visible) continue
        await this.tap(input)
        await input.clearValue().catch(() => {})
        await input.setValue(String(amount))
        inputSet = true
        break
      }
      if (!inputSet) {
        // Якщо поле не знайдено — тиснемо Other і пробуємо ще раз
        const otherBtn = await amountCell.$('-ios predicate string: name == "amountPicker_item_Other" OR label == "Other"')
        if (await otherBtn.isDisplayed().catch(() => false)) {
          await this.tap(otherBtn)
          await browser.pause(300)
        }
        inputCandidates = [
          this.customAmountInput,
          await amountCell.$('-ios class chain:**/XCUIElementTypeTextField[`visible == 1`]'),
          await amountCell.$('-ios class chain:**/XCUIElementTypeTextView[`visible == 1`]'),
        ]
        for (const input of inputCandidates) {
          const visible = await input.isDisplayed().catch(() => false)
          if (!visible) continue
          await this.tap(input)
          await input.clearValue().catch(() => {})
          await input.setValue(String(amount))
          inputSet = true
          break
        }
      }
      if (!inputSet) {
        throw new Error('Could not open custom amount input for iOS Auto Top-Up')
      }
      // Done
      const doneCandidates = [
        this.customAmountDoneBtn,
        $('~Done'),
        $('-ios predicate string: name == "Done" OR label == "Done"'),
      ]
      for (const done of doneCandidates) {
        const visible = await done.isDisplayed().catch(() => false)
        if (!visible) continue
        await this.tap(done)
        await browser.pause(300)
        return
      }
      throw new Error('Could not confirm custom amount for iOS Auto Top-Up')
    }
  }

  /**
   * Saves the Auto Top-Up configuration.
   */
  async saveAutoTopUp() {
    if (browser.isAndroid) {
      // 2.28 reports enabled=false on the Save wrapper even when it saves, so tap and check that
      // the details form closed instead of waiting for the enabled flag.
      await this.saveBtn.waitForEnabled({ timeout: 3000 }).catch(() => {})
      await this.tapAndVerify(
        this.saveBtn,
        async () => !(await this.autoTopUpDetailsScreen.isExisting().catch(() => false)),
        'Auto Top-Up → Save (details form should close)',
        { attempts: 3, waitMs: 10000 },
      )
      return
    }
    await this.saveBtn.waitForEnabled({ timeout: 15000 })
    await this.tap(this.saveBtn)
    if (browser.isIOS) {
      // iOS 2.26: Save is a non-accessible container (autoTopup_button_save) around the "Save" text; a tap on the
      // text left the form open for 60 s once, so tap the container's centre if the form is still open.
      const closedSoon = await this.saveBtn.waitForExist({ reverse: true, timeout: 15000 }).then(() => true).catch(() => false)
      if (!closedSoon) {
        const container = $('-ios predicate string:name == "autoTopup_button_save" OR name == "autoTopUpDetails_button_save"')
        if (await container.isExisting().catch(() => false)) {
          console.warn('[AutoTopUp] Save text tap did not close the form (iOS); tapping the Save container')
          const { x, y, width, height } = await container.getElementRect(await container.elementId)
          await browser.execute('mobile: tap', { x: Math.round(x + width / 2), y: Math.round(y + height / 2) }).catch(() => {})
        }
      }
      const saveTimeoutMs = Number(process.env.AUTO_TOP_UP_SAVE_TIMEOUT_MS || 60000)
      await this.saveBtn.waitForExist({
        reverse: true, timeout: saveTimeoutMs,
        timeoutMsg: 'Auto Top-Up Save did not close the form; the rule has not been confirmed as saved',
      })
    }
  }

  /**
   * Deletes the Auto Top-Up rule (available on the Details screen
   * when editing an existing rule).
   */
  async deleteAutoTopUp() {
    // 2.28 loads an existing rule's details slowly; Delete appeared after the old 15 s wait.
    await this.deleteBtn.waitForExist({ timeout: 40000 })
    await this.tap(this.deleteBtn)
  }

  async confirmDeleteAutoTopUp() {
    const candidates = browser.isAndroid
      ? [
          this.confirmDeleteBtnAndroidByAlertId,
          this.confirmDeleteBtnAndroidByAlertA11y,
          this.confirmDeleteBtnAndroidByModalPrimaryId,
          this.confirmDeleteBtnAndroidByModalPrimaryA11y,
          this.confirmDeleteBtnAndroidByText,
          this.confirmDeleteBtnAndroidByTextContains,
          this.confirmDeleteBtnAndroidByDesc,
          this.confirmDeleteBtnAndroidByButton1,
          this.confirmDeleteBtnAndroidByButton1Id,
        ]
      : [this.confirmDeleteBtnIOS]

    let confirmButton: (typeof candidates)[number] | undefined

    await browser.waitUntil(
      async () => {
        for (const candidate of candidates) {
          const visible = await candidate.isDisplayed().catch(() => false)
          if (!visible) continue

          confirmButton = candidate
          return true
        }
        return false
      },
      {
        timeout: 15000,
        interval: 300,
        timeoutMsg: 'Auto Top-Up delete Confirm button did not appear',
      }
    )

    if (!confirmButton) {
      throw new Error('Auto Top-Up delete Confirm button was not resolved')
    }

    await this.tap(confirmButton)
    await browser.pause(500)

    await browser.waitUntil(
      async () => {
        for (const candidate of candidates) {
          if (await candidate.isDisplayed().catch(() => false)) return false
        }
        return true
      },
      {
        timeout: 7000,
        interval: 300,
        timeoutMsg: 'Auto Top-Up delete Confirm button stayed visible after tap',
      }
    )
  }

  private thresholdAmountFragments(amount: number | string) {
    const raw = String(amount).trim()
    const numeric = Number(String(amount).replace(/[^\d.-]/g, ''))
    const formatted = Number.isFinite(numeric) ? numeric.toLocaleString('en-US') : raw

    return Array.from(new Set([raw, formatted]))
  }

  private getThresholdRuleCandidates(amount: number | string) {
    const fragments = this.thresholdAmountFragments(amount)
    const selectors: ReturnType<typeof $>[] = []

    for (const fragment of fragments) {
      if (browser.isAndroid) {
        selectors.push(
          $(
            `//android.view.View[contains(@content-desc,"When balance falls below") and contains(@content-desc,"${fragment}")]`
          )
        )
        selectors.push(
          $(
            `//android.widget.TextView[contains(@text,"When balance falls below") and contains(@text,"${fragment}")]`
          )
        )
      } else {
        selectors.push($(`~When balance falls below: € ${fragment}`))
        selectors.push(
          $(
            `-ios predicate string: (name CONTAINS "When balance falls below" OR label CONTAINS "When balance falls below") AND (name CONTAINS "${fragment}" OR label CONTAINS "${fragment}")`
          )
        )
        // Добавляем поиск по accessibility id, если сумма похожа на число
        const addNum = Number(String(amount).replace(/[^\d.]/g, ''))
        if (Number.isFinite(addNum) && addNum > 0) {
          // Пробуем найти cell по accessibility id вида autoTopupList_item_active_€500_€1500
          selectors.push($(`~autoTopupList_item_active_€500_€${addNum}`))
        }
      }
    }

    return selectors
  }

  private async findThresholdRuleElement(amount: number | string) {
    const candidates = this.getThresholdRuleCandidates(amount)

    for (const el of candidates) {
      const visible = await el.isDisplayed().catch(() => false)
      if (visible) return el
    }

    return undefined
  }

  async verifyThresholdRuleIsVisible(amount: number | string) {
    const found = await this.findThresholdRuleElement(amount)
    if (!found) {
      throw new Error(`Auto Top-Up rule was not found for threshold amount: ${amount}`)
    }
  }

  async verifyThresholdRuleIsNotVisible(amount: number | string) {
    const found = await this.findThresholdRuleElement(amount)
    if (found) {
      throw new Error(`Auto Top-Up rule is still visible for threshold amount: ${amount}`)
    }
  }

  private async openThresholdRuleDetails(amount: number | string) {
    const alreadyOnDetails = browser.isIOS
      ? await this.autoTopUpDetailsScreen.isExisting().catch(() => false)
      : await this.autoTopUpDetailsScreen.isDisplayed().catch(() => false)
    if (alreadyOnDetails) return

    const item = await this.findThresholdRuleElement(amount)
    if (!item) {
      throw new Error(`Could not open Auto Top-Up rule for threshold amount: ${amount}`)
    }

    // 2.28: a tap on the rule row is sometimes not registered, and details load slowly.
    await this.tapAndVerify(item, async () => this.autoTopUpDetailsScreen.isExisting().catch(() => false),
      `Auto Top-Up list → rule ${amount} (details should open)`, { attempts: 3, waitMs: 15000 })
  }

  private async ensureOnHomeScreen() {
    const homeVisible = await this.openBtn.isDisplayed().catch(() => false) ||
      (browser.isIOS && await this.openBtn.isExisting().catch(() => false))
    if (homeVisible) return

    const addFundsVisible = browser.isIOS
      ? await this.addFundsScreen.isExisting().catch(() => false)
      : await this.addFundsScreen.isDisplayed().catch(() => false)
    if (addFundsVisible) return

    const onDetails = browser.isIOS
      ? await this.autoTopUpDetailsScreen.isExisting().catch(() => false)
      : await this.autoTopUpDetailsScreen.isDisplayed().catch(() => false)
    if (onDetails) {
      await this.backBtnDetails.waitForExist({ timeout: 5000 }).catch(() => {})
      const backDetailsVisible = browser.isIOS
        ? await this.backBtnDetails.isExisting().catch(() => false)
        : await this.backBtnDetails.isDisplayed().catch(() => false)
      if (backDetailsVisible) {
        if (browser.isAndroid) await this.backBtnDetails.click()
        else await this.tap(this.backBtnDetails)
      }
    }

    const onList = browser.isIOS
      ? await this.autoTopUpListScreen.isExisting().catch(() => false)
      : await this.autoTopUpListScreen.isDisplayed().catch(() => false)
    if (onList) {
      await this.backBtnList.waitForExist({ timeout: 5000 }).catch(() => {})
      const backListVisible = browser.isIOS
        ? await this.backBtnList.isExisting().catch(() => false)
        : await this.backBtnList.isDisplayed().catch(() => false)
      if (backListVisible) {
        if (browser.isAndroid) await this.backBtnList.click()
        else await this.tap(this.backBtnList)
      }
    }

    const homeVisibleAfterBack = await this.openBtn.isDisplayed().catch(() => false) ||
      (browser.isIOS && await this.openBtn.isExisting().catch(() => false))
    if (homeVisibleAfterBack) return

    await this.addFundsScreen.waitForExist({ timeout: 15000 }).catch(async () => {
      await this.openBtn.waitForExist({ timeout: 15000 })
    })
  }

  async verifyAndDeleteAutoTopUpFromHomeFlow(options: { amount: number | string }) {
    const alreadyOnRuleList = browser.isIOS && await this.getAutoTopUpListItemByAmount(options.amount).isExisting()
    if (!alreadyOnRuleList) {
      await this.openFromHome()
      await this.goToAutoTopUpList()
    }

    //for ios: search by accessibility id autoTopupList_item_active_€500_€{amount}

    let ruleItem: any;
    if (browser.isIOS) {
      ruleItem = this.getAutoTopUpListItemByAmount(options.amount);
      if (!ruleItem) throw new Error('Could not build locator for autoTopupList_item_active');
      await ruleItem.waitForDisplayed({ timeout: 15000 });
      await this.tap(ruleItem);
    } else {
      await this.verifyThresholdRuleIsVisible(options.amount);
      await this.openThresholdRuleDetails(options.amount);
    }

    await this.deleteAutoTopUp()
    await this.confirmDeleteAutoTopUp()

    const onAddFundsAfterDelete = await this.addFundsScreen.isDisplayed().catch(() => false)
    if (!onAddFundsAfterDelete) {
      await this.ensureOnHomeScreen()
      await this.openFromHome()
    }

    await this.autoTopUpTile.waitForExist({ timeout: 15000 })
    await this.goToAutoTopUpList()
    if (browser.isIOS) {
      // Проверяем, что элемент исчез
      ruleItem = this.getAutoTopUpListItemByAmount(options.amount);
      const stillVisible = ruleItem && (await ruleItem.isDisplayed().catch(() => false));
      if (stillVisible) throw new Error(`Auto Top-Up rule все еще виден по accessibility id: autoTopupList_item_active_€500_€${options.amount}`);
    } else {
      await this.verifyThresholdRuleIsNotVisible(options.amount);
    }
  }

  private async openExistingAutoTopUpFromList(cardLabel?: string) {
    await this.autoTopUpListScreen.waitForExist({ timeout: 15000 })

    const candidates = browser.isAndroid
      ? [
          cardLabel
            ? $(`//*[contains(@resource-id,"autoTopUpList_screen")]//*[contains(@text,"${cardLabel}") or contains(@content-desc,"${cardLabel}")]`)
            : undefined,
          cardLabel
            ? $(`//*[contains(@content-desc,"${cardLabel}") or contains(@text,"${cardLabel}")]`)
            : undefined,
          $('//*[contains(@content-desc,"Auto Top-Up") or contains(@text,"Auto Top-Up")]'),
          $('//*[contains(@text,"Auto Top-Up") or contains(@content-desc,"Auto Top-Up")]'),
          $('(//*[@resource-id="autoTopUpList_screen"]//*[@clickable="true"])[1]'),
        ]
      : [
          cardLabel
            ? $(`-ios predicate string: (name CONTAINS "${cardLabel}" OR label CONTAINS "${cardLabel}")`)
            : undefined,
          $('-ios class chain:**/XCUIElementTypeCollectionView/XCUIElementTypeCell[`visible == 1`][1]'),
          $('-ios class chain:**/XCUIElementTypeCell[`visible == 1`][1]'),
        ]

    for (const el of candidates) {
      if (!el) continue
      const visible = await el.isDisplayed().catch(() => false)
      if (!visible) continue
      await this.tap(el)
      return
    }

    throw new Error('Could not open existing Auto Top-Up rule from list')
  }

  async openExistingAutoTopUpDetailsFlow(cardLabel?: string) {
    await this.openFromHome()
    await this.goToAutoTopUpList()

    const alreadyOnDetails = await this.autoTopUpDetailsScreen.isDisplayed().catch(() => false)
    if (alreadyOnDetails) return

    await this.openExistingAutoTopUpFromList(cardLabel)
    await this.autoTopUpDetailsScreen.waitForExist({ timeout: 15000 })
  }

  /**
   * Full creation flow:
   * Home → Add Funds popup → Auto Top-Up tile → List → Add New → fill form → Save.
   */
  async createAutoTopUpFlow(options: {
    cardLabel: string
    currency: string
    amount: number | string
  }) {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    await this.tapAddNew()
    await this.selectCard(options.cardLabel)
    await this.selectCurrency(options.currency)
    await this.enterCustomAmount(options.amount)
    await this.saveAutoTopUp()
  }

  async createAutoTopUpToHomeFlow(options: {
    cardLabel: string
    currency: string
    amount: number | string
  }) {
    await this.selectSmokeAutoTopUpCard(options)
    await this.configureSmokeAutoTopUpAmounts(options)
    await this.saveSmokeAutoTopUp(options)
  }

  async selectSmokeAutoTopUpCard(options: {
    cardLabel: string
    currency: string
    amount: number | string
  }) {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    // A failed earlier smoke leaves its own €500 → €1500 EUR rule, which blocks a new EUR rule
    // ("already enabled for the selected currency") and keeps Save disabled.
    await this.removeLeftoverValidationRule()
    await this.tapAddNew()
    await this.selectCard(options.cardLabel)
    await this.selectCurrency(options.currency)
  }

  async configureSmokeAutoTopUpAmounts(options: {
    cardLabel: string
    currency: string
    amount: number | string
  }) {

    if (browser.isAndroid) {
      // Android: threshold → amount
      await this.selectPreset500Android()
      await this.enterCustomAmount(options.amount)
    } else {
      // iOS: amount → threshold
      await this.enterCustomAmount(options.amount)
      await this.selectPreset500IOS()
    }
  }

  async saveSmokeAutoTopUp(options: {
    cardLabel: string
    currency: string
    amount: number | string
  }) {
    await this.saveAutoTopUp()

    // iOS повертається на Add Funds screen, Android — на Home
    if (browser.isIOS) {
      await browser.waitUntil(async () =>
        await this.addFundsScreen.isExisting() ||
        await this.getAutoTopUpListItemByAmount(options.amount).isExisting() ||
        await $('~home_screen_view').isExisting(), {
        timeout: 20000, interval: 500,
        timeoutMsg: 'Auto Top-Up Save closed the form but no return screen appeared',
      })
    } else {
      // 2.27.0 returns to Add Funds (Select Deposit Method) after Save; older builds went to Home.
      await browser.waitUntil(async () =>
        await this.addFundsScreen.isDisplayed().catch(() => false) ||
        await this.autoTopUpListScreen.isDisplayed().catch(() => false) ||
        await this.openBtn.isDisplayed().catch(() => false), {
        timeout: 30000, interval: 500,
        timeoutMsg: 'Auto Top-Up Save closed the form but no return screen appeared (Android)',
      })
    }
  }

  async selectPreset500IOS() {
    if (!browser.isIOS) return

    // Threshold preset €500 — шукаємо тільки у cell name="autoTopup_item_lowBarierPicker"
    const thresholdCell = await $('-ios predicate string: name == "autoTopup_item_lowBarierPicker"')
    const appeared = await thresholdCell.waitForExist({ timeout: 7000 }).then(() => true).catch(() => false)
    if (!appeared) throw new Error('Threshold picker cell not visible on iOS')
    const candidates = [
      await thresholdCell.$('-ios predicate string: name == "amountPicker_item_€500"'),
      await thresholdCell.$('-ios predicate string: label == "€500" OR name == "€500"'),
      await thresholdCell.$('-ios class chain:**/XCUIElementTypeButton[`label == "€500"`]'),
      await thresholdCell.$('-ios class chain:**/XCUIElementTypeCell[`label CONTAINS "€500" OR name CONTAINS "€500"`]'),
      await thresholdCell.$('-ios class chain:**/XCUIElementTypeStaticText[`label == "€500"`]'),
    ]
    for (const el of candidates) {
      const visible = await el.isDisplayed().catch(() => false)
      if (!visible) continue
      await this.tap(el)
      await browser.pause(300)
      return
    }
    throw new Error('Could not select threshold preset €500 on iOS')
  }

  async selectPreset500Android() {
    if (!browser.isAndroid) return

    const second500Visible = await this.addFollowingAmount500Android
      .isDisplayed()
      .catch(() => false)

    if (second500Visible) {
      await this.tap(this.addFollowingAmount500Android)
      return
    }

    await this.presetAmount500Android.waitForExist({ timeout: 15000 })
    await this.tap(this.presetAmount500Android)
  }

  async createAndDeleteAutoTopUpFlow(options: {
    cardLabel: string
    currency: string
    amount: number | string
  }) {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    await this.tapAddNew()
    await this.selectCard(options.cardLabel)
    await this.selectCurrency(options.currency)

    await this.enterCustomAmount(options.amount)

    if (browser.isAndroid) {
      await this.selectPreset500Android()
    }

    await this.saveAutoTopUp()

    // Після create додаток може повернути на Home.
    // Для стабільного delete завжди повторно відкриваємо Auto Top-Up,
    // відкриваємо існуюче правило та видаляємо його.
    await this.openExistingAutoTopUpDetailsFlow(options.cardLabel)
    await this.deleteAutoTopUp()
    await this.confirmDeleteAutoTopUp()
  }

  /* =========================
   * ANDROID: ensure Single account
   * ========================= */

  private async ensureSingleAccountAndroid() {
    await this.ensureAndroidIndividualHomeReady(15000)
  }

  /**
   * Returns a locator for an existing Auto Top-Up rule by amount.
   * @param amount - sum
   */
  private getAutoTopUpListItemByAmount(amount: number | string) {
    const addNum = Number(String(amount).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(addNum) || addNum <= 0) throw new Error('CONFIGURATION_ERROR: Auto Top-Up amount must be positive');
    return $(`~autoTopupList_item_active_€500_€${addNum}`);
  }

  /**
   * TC3350 (Android): Add New Card in the Auto Top-Up card picker first explains that a deposit by card is
   * needed and that the new card is usable after 30 days, offering Make Deposit. The sheet is closed
   * without tapping Make Deposit, so no deposit starts.
   */
  async verifyAddNewCardNeedsDeposit() {
    if (browser.isAndroid) return this.verifyAddNewCardNeedsDepositAndroid()
    await this.cardPicker.waitForDisplayed({ timeout: 15000 })
    await this.tap(this.cardPicker)
    const addNew = $('-ios predicate string:name == "autoTopUpCardSelectionModal_button_addNew" OR label == "Add New Card"')
    await this.tap(addNew)
    const title = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Add card for Top-Ups"')
    await title.waitForDisplayed({ timeout: 10000 })
    const body = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "make a deposit by card first"')
    await body.waitForDisplayed({ timeout: 5000 })
    if (!(await body.getText()).includes('after 30 days')) {
      throw new Error('TC3350: Add New Card must explain the 30-day availability rule')
    }
    // New iOS build: "Make Deposit" is a text in the alert view and the close button is alert_button_close.
    await $('-ios predicate string:name == "autoTopUpRationaleModal_button_makeDeposit" OR (type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText"} AND label == "Make Deposit")').waitForDisplayed({ timeout: 5000 })
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"autoTopUpRationaleModal_button_close", "modal_button_close", "alert_button_close", "close"} OR label IN {"Close", "Cancel"})')
    await this.tap(close)
    await title.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.cardPicker.waitForDisplayed({ timeout: 10000 })
  }

  async verifyAddNewCardNeedsDepositAndroid() {
    const pickCard = $('//*[contains(@resource-id,"autoTopUpDetails_button_pickCard")]')
    await pickCard.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Auto Top-Up details have no card picker' })
    await this.tap(pickCard)
    const addNew = $('//*[contains(@resource-id,"autoTopUpCardSelectionModal_button_addNew")]')
    await addNew.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3350: the card picker has no Add New Card' })
    await this.tap(addNew)
    const sheet = $('//*[contains(@resource-id,"autoTopUpRationaleModal_screen")]')
    await sheet.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3350: Add New Card did not explain the deposit first' })
    await $('//*[@text="Add card for Top-Ups"]').waitForDisplayed({ timeout: 5000 })
    const body = $('//*[contains(@text,"make a deposit by card first")]')
    await body.waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3350: the sheet should say a deposit by card is needed first' })
    if (!(await body.getText()).includes('after 30 days')) throw new Error('TC3350: the sheet should say the new card is available after 30 days')
    await $('//*[contains(@resource-id,"autoTopUpRationaleModal_button_makeDeposit")]').waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3350: the sheet has no Make Deposit action' })
    await browser.back()
    await sheet.waitForDisplayed({ reverse: true, timeout: 10000, timeoutMsg: 'TC3350: the deposit sheet did not close' })
  }

  /**
   * TC3340 (Android): with an active Euro rule, Add new on the Auto Top-Up list defaults to Euro, warns that
   * auto top-up is already enabled for that currency, and keeps Save disabled. Nothing is saved.
   */
  /** TC3340 on iOS: a second Euro rule warns that auto top-up is already enabled and keeps Save blocked. */
  async verifySecondRuleForSameCurrencyBlockedIOS() {
    if (!(await this.addNewBtn.isExisting().catch(() => false))) {
      await this.openFromHome()
      await this.goToAutoTopUpList()
    }
    await this.addNewBtn.waitForExist({ timeout: 15000, timeoutMsg: 'TC3340: the Auto Top-Up list should offer Add New next to the active rule' })
    await this.tap(this.addNewBtn)
    await this.currencyPicker.waitForExist({ timeout: 15000, timeoutMsg: 'Add New did not open Auto Top-Up details (iOS)' })
    await $('-ios predicate string:(name == "autoTopup_item_currencyPicker" OR name == "autoTopUpDetails_picker_currency") AND label CONTAINS "Euro" OR (type == "XCUIElementTypeStaticText" AND label == "Euro")')
      .waitForExist({ timeout: 10000, timeoutMsg: 'TC3340: Add New should start on Euro' })
    await $('-ios predicate string:type IN {"XCUIElementTypeStaticText", "XCUIElementTypeTextView"} AND label CONTAINS[c] "already enabled"')
      .waitForExist({ timeout: 10000, timeoutMsg: 'TC3340: no warning that auto top-up is already enabled for Euro' })
    await this.verifySaveEnabled(false)
  }

  /** Back out of the Auto Top-Up screens to Home on iOS (nav-bar back buttons, then the Home tab). */
  /**
   * Lead TC5788 (iOS 2.26): with no Auto Top-Up rules, the Auto Top-Up list shows only Add New (no rule rows with a
   * currency or amount). Read-only: Add New is never tapped. Fails as TEST_PRECONDITION if the account has rules.
   */
  async verifyEmptyListShowsOnlyAddNewIOS() {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    await browser.pause(2500)
    if (await this.cardPicker.isExisting().catch(() => false)) {
      throw new Error('TC5788: the Auto Top-Up tile opened the details form directly instead of the list (iOS)')
    }
    await this.addNewBtn.waitForExist({ timeout: 15000, timeoutMsg: 'TC5788: the Auto Top-Up list has no Add New (iOS)' })
    const src = String(await browser.getPageSource().catch(() => ''))
    const texts = [...src.matchAll(/<XCUIElementType(?:StaticText|Button|Cell) [^>]*?label="([^"]{1,80})"/g)].map((m) => m[1])
    const rules = texts.filter((t) => /[€£$]\s?\d|\b(?:EUR|GBP|USD)\b|below|tops? up/i.test(t))
    const cells = (src.match(/<XCUIElementTypeCell /g) || []).length
    console.log(`[AutoTopUp] TC5788 iOS list: cells=${cells} rule texts=[${rules.join(' | ')}] all=[${[...new Set(texts)].slice(0, 20).join(' | ')}]`)
    if (rules.length > 0) throw new Error(`TEST_PRECONDITION: TC5788 needs an account without Auto Top-Up rules (found ${rules.join(', ')})`)
    await this.leaveToHomeIOS().catch(() => {})
  }

  /**
   * Lead TC5788 (Android 2.28): with no Auto Top-Up rules, the Auto Top-Up list shows only Add New (no rule rows with
   * a currency or amount). Read-only: Add New is never tapped. Fails as TEST_PRECONDITION if the account has rules.
   */
  async verifyEmptyListShowsOnlyAddNewAndroid() {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    await browser.pause(2500)
    if (await this.autoTopUpDetailsScreen.isExisting().catch(() => false) && !(await this.autoTopUpListScreen.isExisting().catch(() => false))) {
      throw new Error('TC5788: the Auto Top-Up tile opened the details form directly instead of the list (Android)')
    }
    await this.autoTopUpListScreen.waitForExist({ timeout: 15000, timeoutMsg: 'TC5788: the Auto Top-Up list did not open (Android)' })
    await this.addNewBtn.waitForExist({ timeout: 15000, timeoutMsg: 'TC5788: the Auto Top-Up list has no Add New (Android)' })
    const src = String(await browser.getPageSource().catch(() => ''))
    const texts = [...src.matchAll(/ (?:text|content-desc)="([^"]{1,80})"/g)].map((m) => m[1])
    const rules = texts.filter((t) => /[€£$]\s?\d|\b(?:EUR|GBP|USD)\b|below|tops? up/i.test(t))
    console.log(`[AutoTopUp] TC5788 Android list: rule texts=[${rules.join(' | ')}] all=[${[...new Set(texts)].slice(0, 20).join(' | ')}]`)
    if (rules.length > 0) throw new Error(`TEST_PRECONDITION: TC5788 needs an account without Auto Top-Up rules (found ${rules.join(', ')})`)
    await this.leaveToHomeAndroid().catch(() => {})
  }

  async leaveToHomeIOS() {
    for (let i = 0; i < 4; i += 1) {
      const back = $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]')
      if (await $('~Home').isDisplayed().catch(() => false)) break
      if (await back.isExisting().catch(() => false)) await this.tap(back).catch(() => {})
      await browser.pause(1000)
    }
    await this.tap($('~Home')).catch(() => {})
  }

  async verifySecondRuleForSameCurrencyBlockedAndroid() {
    await this.openFromHome()
    await this.goToAutoTopUpList()
    await this.autoTopUpListScreen.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC3340: the Auto Top-Up list should show the active rule' })
    await this.tap(this.addNewBtn)
    // 2.28 reports the Compose details screen as not displayed while it slides in, and can load it behind a
    // full-screen spinner for over 15 s on staging: wait up to 30 s for its Save button instead.
    await $('//*[contains(@resource-id,"autoTopUpDetails_screen")]//*[contains(@resource-id,"autoTopUpDetails_button_save")]')
      .waitForExist({ timeout: 30000, timeoutMsg: 'Add new did not open Auto Top-Up details' })
    await $('//*[contains(@resource-id,"autoTopUpDetails_button_pickCurrency")]//*[@text="Euro"]').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3340: Add new should start on Euro' })
    await $('//*[@text="Auto top-up is already enabled for the selected currency. Please select a different currency."]').waitForDisplayed({
      timeout: 10000, timeoutMsg: 'TC3340: no warning that auto top-up is already enabled for Euro',
    })
    const save = $('//*[contains(@resource-id,"autoTopUpDetails_button_save")]')
    if ((await save.getAttribute('enabled').catch(() => 'true')) === 'true') throw new Error('TC3340: Save should stay disabled for a second Euro rule')
  }

  /**
   * TC3351 (iOS): the Auto Top-Up currency picker shows a search field only when more than 10 currencies are
   * selectable. Counts the currency rows and checks the branch that applies to this account, then closes the picker.
   * Returns the count so a caller can tell which branch ran.
   */
  async verifyCurrencySearchThresholdIOS() {
    await this.currencyPicker.waitForExist({ timeout: 15000, timeoutMsg: 'Auto Top-Up details have no currency picker (iOS)' })
    await this.tap(this.currencyPicker)
    const screen = $('-ios predicate string:name == "currencySelection_screen"')
    await screen.waitForExist({ timeout: 10000, timeoutMsg: 'The currency picker did not open (iOS)' })
    // Read the search field before scrolling: the navigation-bar search collapses once the list scrolls.
    const search = $('-ios predicate string:type == "XCUIElementTypeSearchField"')
    const searchShown = await search.isExisting().catch(() => false)
    // The table only keeps on-screen rows in the tree, so collect the row names while scrolling to the end.
    const names = new Set<string>()
    const rows = '-ios predicate string:type == "XCUIElementTypeCell" AND name BEGINSWITH "currencyPicker_item_"'
    for (let i = 0; i < 6; i += 1) {
      const before = names.size
      for (const name of await $$(rows).map((el) => el.getAttribute('name').catch(() => ''))) if (name) names.add(name)
      if (i > 0 && names.size === before) break
      await browser.execute('mobile: swipe', { direction: 'up', elementId: (await screen).elementId }).catch(() => {})
      await browser.pause(800)
    }
    const count = names.size
    console.log(`[AutoTopUp] iOS currency picker: ${count} currencies, search ${searchShown ? 'shown' : 'hidden'}`)
    if (count > 10 && !searchShown) throw new Error(`TC3351: ${count} currencies should show a search field`)
    if (count <= 10 && searchShown) throw new Error(`TC3351: ${count} currencies should not show a search field`)
    await this.tap($('-ios predicate string:name == "currencySelection_button_close"'))
    await screen.waitForExist({ reverse: true, timeout: 10000 })
    return count
  }

  /**
   * PAY-067 [TC3338] (Android): the currency picker search matches the currency code ("EU" shows EUR) and
   * not the display name ("Euro" matches nothing). Opens the picker, types, logs what shows, closes; saves nothing.
   */
  async verifyCurrencySearchByCodeAndroid() {
    // 2.28 builds the new-rule form slowly; the picker appeared after the old 15 s wait.
    await this.currencyPicker.waitForExist({ timeout: 40000, timeoutMsg: 'Auto Top-Up details have no currency picker (Android)' })
    await this.tap(this.currencyPicker)
    const input = $('//android.widget.EditText')
    if (!(await input.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false))) {
      const box = $('//*[@content-desc="Search" or @text="Search" or contains(@resource-id,"search")]')
      await box.waitForDisplayed({ timeout: 10000, timeoutMsg: 'The currency picker has no search field (Android)' })
      await this.tap(box)
      await input.waitForDisplayed({ timeout: 10000 })
    }
    const rowTexts = async () => {
      const texts = await $$('//android.widget.TextView').map((el) => el.getText().catch(() => ''))
      return texts.filter((t) => t && t !== 'Search')
    }
    const eurShown = async () => (await rowTexts()).some((t) => /\bEUR\b|^Euro$/.test(t))
    await input.setValue('EU')
    await browser.pause(1500)
    const afterCode = await rowTexts()
    console.log(`[AutoTopUp] TC3338 "EU" shows: ${afterCode.join(', ')}`)
    if (!(await eurShown())) throw new Error(`TC3338: searching "EU" did not show EUR (Android); shown: ${afterCode.join(', ')}`)
    await input.clearValue()
    await input.setValue('Euro')
    await browser.pause(1500)
    const afterName = await rowTexts()
    console.log(`[AutoTopUp] TC3338 "Euro" shows: ${afterName.join(', ')}`)
    if (await eurShown()) throw new Error(`TC3338: searching the display name "Euro" still matched EUR; the filter is not code-only (Android); shown: ${afterName.join(', ')}`)
    await input.clearValue().catch(() => {})
    await browser.hideKeyboard().catch(() => {})
    await browser.back().catch(() => {})
  }

  /** Leaves Auto Top-Up back to Home without saving. */
  async leaveToHomeAndroid() {
    for (let i = 0; i < 5 && !(await $('//*[contains(@resource-id,"home_screen")]').isDisplayed().catch(() => false)); i += 1) {
      const back = $('//*[contains(@resource-id,"_button_back") or @content-desc="Back" or @content-desc="Close"]')
      if (await back.isDisplayed().catch(() => false)) await this.tap(back)
      else await browser.back()
      await browser.pause(1200)
      const discard = $('//*[@resource-id="android:id/button1" or @text="Discard" or @text="Leave"]')
      if (await discard.isDisplayed().catch(() => false)) await this.tap(discard)
    }
  }
}
