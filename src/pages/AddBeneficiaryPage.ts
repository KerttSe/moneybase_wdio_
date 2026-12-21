import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import OtpHelper from '../helpers/otp.helper'
import { assertIOSOtpPhone, waitForIOSOtpOutcome } from '../helpers/iosOtp.helper'
import { AUTH } from '../data/credentials'
import HomeScreenPage from './HomeScreenPage'
import { waitForControlEnabled } from '../helpers/controlState.helper'
import { navTab } from '../helpers/navTab'

export default class AddBeneficiaryPage extends BasePage {
  private get validationContinue() {
    return browser.isIOS ? this.detailsContinueBtnIOS : this.detailsContinueBtnAndroid
  }

  private validationField(field: 'name' | 'surname' | 'iban') {
    if (browser.isIOS) return field === 'name' ? this.nameInputIOS : field === 'surname' ? this.surnameInputIOS : this.ibanInputIOS
    return field === 'name' ? this.nameInputAndroid : field === 'surname' ? this.surnameInputAndroid : this.ibanInputAndroid
  }

  private validationError(kind: 'name' | 'length' | 'checksum' | 'country') {
    const specific = kind === 'name'
      ? ['invalid', 'characters', 'letters', 'at least', 'minimum']
      : kind === 'length' ? ['length', 'characters', '31']
        : kind === 'country' ? ['country', 'start', 'prefix', 'mismatch']
          : ['checksum', 'invalid', 'not valid', 'validity']
    // Android 2.27.0 shows one "Please enter a valid IBAN" message for length, checksum and country errors.
    const words = kind !== 'name' && browser.isAndroid ? [...specific, 'enter a valid'] : specific
    if (browser.isIOS) {
      const clauses = words.map(word => `label CONTAINS[c] "${word}"`).join(' OR ')
      const qualifier = kind === 'name' ? '' : ' AND label CONTAINS[c] "IBAN"'
      const exclusions = kind === 'checksum' ? ' AND NOT (label CONTAINS[c] "length" OR label CONTAINS[c] "country" OR label CONTAINS[c] "characters")' : ''
      return $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND (${clauses})${qualifier}${exclusions}`)
    }
    const text = 'translate(concat(@text," ",@content-desc),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")'
    const clauses = words.map(word => `contains(${text},"${word}")`).join(' or ')
    const qualifier = kind === 'name' ? '' : ` and contains(${text},"iban")`
    const exclusions = kind === 'checksum' ? ` and not(contains(${text},"length") or contains(${text},"country") or contains(${text},"characters"))` : ''
    return $(`//*[(${clauses})${qualifier}${exclusions}]`)
  }

  async openValidationBankDetails(params: { name: string; surname: string; iban: string; bic: string }) {
    if (browser.isAndroid) await this.selectSmokeBeneficiaryAndroid(params)
    else if (browser.isIOS) await this.selectSmokeBeneficiaryIOS(params)
    else throw new Error('Unsupported platform for beneficiary validation')
    await this.resetValidationBankDetails(params)
  }

  async resetValidationBankDetails(params: { name: string; surname: string; iban: string; bic: string }) {
    if (browser.isAndroid) await this.fillBeneficiaryDetailsAndroid(params)
    else if (browser.isIOS) await this.fillBeneficiaryDetailsIOS(params)
    else throw new Error('Unsupported platform for beneficiary validation')
    await this.verifyBankDetailsAccepted()
  }

  // Android 2.27.0 does not accept another country's IBAN for a Malta beneficiary at all: the input stays
  // without it and Continue stays disabled, which is how the country mismatch is enforced.
  async verifyForeignIbanBlocked(value: string) {
    const input = this.validationField('iban')
    await input.waitForDisplayed({ timeout: 15000 })
    await input.clearValue()
    await input.setValue(value)
    await browser.hideKeyboard().catch(() => {})
    const kept = (await input.getText()).replace(/\s/g, '').toUpperCase()
    if (kept.includes(value.replace(/\s/g, '').toUpperCase())) {
      throw new Error('TC3307: a foreign IBAN was accepted into a Malta beneficiary form')
    }
    await waitForControlEnabled(this.validationContinue, false, 'Beneficiary details Continue with a foreign IBAN')
  }

  async enterValidationField(field: 'name' | 'surname' | 'iban', value: string) {
    const input = this.validationField(field)
    await input.waitForDisplayed({ timeout: 15000 })
    await input.clearValue()
    await input.setValue(value)
    const actual = browser.isIOS ? await input.getAttribute('value') : await input.getText()
    const normalize = (text: string) => field === 'iban' ? text.replace(/\s/g, '').toUpperCase() : text
    if (normalize(actual) !== normalize(value)) {
      throw new Error(`TEST_PRECONDITION: beneficiary ${field} input did not retain the requested validation value`)
    }
    await this.validationField(field === 'name' ? 'surname' : 'name').click()
    await this.dismissKeyboard()
  }

  // iOS 2.26: WDA's default hideKeyboard cannot close this keyboard ("Did not know how to dismiss the keyboard")
  // and retries for ~16 s, so the keyboard's own Return/Done key is tapped instead.
  private async dismissKeyboard() {
    if (browser.isIOS) {
      try {
        await browser.execute('mobile: hideKeyboard', { keys: ['Done', 'done', 'Return', 'return'] })
        return
      } catch { /* no such key: fall back below */ }
    }
    await browser.hideKeyboard().catch(() => {})
  }

  async verifyBankDetailsAccepted() {
    await this.validationField('iban').waitForDisplayed({ timeout: 10000 })
    await waitForControlEnabled(this.validationContinue, true, 'Beneficiary details Continue')
  }

  async verifyNoValidationError(kind: 'name' | 'length' | 'checksum' | 'country') {
    if (await this.validationError(kind).isDisplayed()) {
      throw new Error(`TEST_PRECONDITION: valid beneficiary form already shows a ${kind} validation message`)
    }
  }

  async verifyBankDetailsRejected(kind: 'name' | 'length' | 'checksum' | 'country') {
    const control = this.validationContinue
    await control.waitForExist({ timeout: 10000 })
    // iOS 2.26 shows no IBAN error text: an invalid IBAN is refused by Continue going inactive on the same form.
    if (browser.isIOS && kind !== 'name') return this.verifyIbanRefusedByContinueIOS(kind)
    const enabled = await control.isEnabled()
    if (enabled) await control.click()
    if (kind !== 'name' || enabled) {
      await this.validationError(kind).waitForDisplayed({ timeout: 10000 })
      if (enabled) await waitForControlEnabled(control, true, 'Beneficiary validation recovery')
    }
    await this.validationField('iban').waitForDisplayed({ timeout: 10000 })
    const otp = browser.isIOS ? this.otpContainerIOS : this.otpContainerAndroid
    if (await otp.isExisting()) throw new Error('Invalid beneficiary data unexpectedly opened OTP verification')
  }

  /** iOS 2.26: after an invalid IBAN, Continue is inactive (or goes inactive once tapped), the form stays and no OTP opens. */
  private async verifyIbanRefusedByContinueIOS(what: string) {
    const control = this.validationContinue
    if (await control.isEnabled()) await this.tap(control)
    await browser.waitUntil(async () => !(await control.isEnabled().catch(() => true)), {
      timeout: 10000, interval: 500, timeoutMsg: `iOS: Continue stayed active for a ${what}-invalid IBAN`,
    })
    await browser.pause(1500)
    if (await control.isEnabled().catch(() => false)) throw new Error(`iOS: Continue became active again for a ${what}-invalid IBAN`)
    if (await this.otpContainerIOS.isExisting().catch(() => false)) throw new Error(`iOS: a ${what}-invalid IBAN opened OTP verification`)
    await this.validationField('iban').waitForDisplayed({ timeout: 10000 })
    console.log(`[AddBeneficiary] iOS ${what}-invalid IBAN: Continue inactive, still on the form, no OTP`)
  }

  private getConfiguredOtpPhone() {
    return (
      process.env.ADD_BENEFICIARY_OTP_PHONE ||
      process.env.ADD_BENEFICIARY_MB_PHONE ||
      AUTH.phone
    )
  }

  private byAndroidResId(id: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${id}"] | //*[@resource-id="${id}"] | //*[contains(@resource-id,"${id}")] | //*[@content-desc="${id}"])[1]`)
  }

  private androidInputByIdLabelOrIndex(id: string, labelXPath: string, index: number) {
    return $(`((//*[@resource-id="${id}" or @resource-id="com.moneybase.qa:id/${id}"]//android.widget.EditText)[1] | //android.widget.EditText[@resource-id="${id}" or @resource-id="com.moneybase.qa:id/${id}"] | //android.widget.EditText[.//android.widget.TextView[${labelXPath}]] | (//android.widget.EditText)[${index}])[1]`)
  }

  private androidInputByIdOrLabel(id: string, labelXPath: string) {
    return $(`((//*[@resource-id="${id}" or @resource-id="com.moneybase.qa:id/${id}"]//android.widget.EditText)[1] | //android.widget.EditText[@resource-id="${id}" or @resource-id="com.moneybase.qa:id/${id}"] | //android.widget.EditText[.//android.widget.TextView[${labelXPath}]])[1]`)
  }

  /* =========================
   * ANDROID: HOME / ACCOUNT (Single vs Business)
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

  private get individualAccountItemAndroid() {
    return $('(//*[@content-desc="Individual"] | //*[@text="Individual"])[1]')
  }

  private get individualAccountItemAndroidByText() {
    return $('//*[@text="Individual" or @content-desc="Individual"]')
  }

  private get homeRootAndroid() {
    return this.byAndroidResId('home_screen')
  }

  private get homeTabAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/navigation_button_home"] | //*[contains(@resource-id,"navigation_button_home")] | //*[@content-desc="Home" and @clickable="true"])[1]')
  }

  private get homeTabAndroidA11y() {
    return navTab('Home')
  }

  private get homeTabAndroidXpath() {
    return $('//android.widget.FrameLayout[@content-desc="Home"]')
  }

  private get cardsRootAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cards_screen"] | //*[contains(@resource-id,"cards_screen")])[1]')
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

  private get homeRootIOS() {
    return $('~home_screen_view')
  }

  private get iosBundleId() {
    return process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality'
  }

  private async activateMoneybaseIOS() {
    if (!browser.isIOS) return

    await browser.activateApp(this.iosBundleId).catch(() => {})
    await browser.pause(1000)
  }

  private async tapIOSScreenPoint(xRatio: number, yRatio: number, actionId: string) {
    const { width, height } = await browser.getWindowRect()
    await browser.performActions([
      {
        type: 'pointer',
        id: actionId,
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(width * xRatio), y: Math.round(height * yRatio) },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 100 },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
  }

  private async ensureIndividualAccountIOS() {
    if (!browser.isIOS) return

    await HomeScreenPage.ensureIndividualAccount()
  }

  private get alertBtn3Android() {
    return $('id=android:id/button3') // OK
  }

  private get alertBtn3AndroidByUi() {
    return $('(//*[@resource-id="android:id/button3"] | //*[contains(@resource-id,"button3")])[1]')
  }

  private get alertBtn3AndroidByText() {
    return $('//*[@text="OK" or @content-desc="OK"]')
  }

  private get alertTitleAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/alertTitle"] | //*[contains(@resource-id,"alertTitle")])[1]')
  }



  private get somethingWentWrongTitleAndroid() {
    return $('(//*[contains(@resource-id,"alertTitle") and (@text="Something went wrong" or @content-desc="Something went wrong")])[1]')
  }

  private get somethingWentWrongTitleAndroidContains() {
    return $('//*[contains(@text,"Something went wrong") or contains(@content-desc,"Something went wrong")]')
  }

  private get tryAgainTextAndroid() {
    return $('//*[@text="Try Again" or @content-desc="Try Again"]')
  }

  private get closeSheetAndroid() {
    return $('(//*[@content-desc="Close sheet"] | //*[@content-desc="Close"])[1]')
  }

  private get closeSheetAndroidByXpath() {
    return $('//android.view.View[@content-desc="Close sheet"]')
  }

  private get googlePayNotNowAndroid() {
    return $('//*[@text="Not Now" or @content-desc="Not Now"]')
  }

  private get googlePayScreenAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/clSelectCardGooglePay"] | //*[contains(@resource-id,"clSelectCardGooglePay")])[1]')
  }

  private get googlePayCloseBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/rightActionView"] | //*[contains(@resource-id,"rightActionView")])[1]')
  }

  private get infoScreenAndroid() {
    return this.byAndroidResId('infoConstraintLayout')
  }

  private get infoHeaderAndroid() {
    return this.byAndroidResId('infoHeaderTextView')
  }

  private get infoDetailsAndroid() {
    return this.byAndroidResId('infoDetailsTextView')
  }

  private async dismissBlockingAlertAndroid(timeoutMs = 10000) {
    await this.dismissCommonAndroidAlert(timeoutMs).catch(() => false)
  }

  private async throwIfDeviceSecurityBlockedAndroid() {
    if (!browser.isAndroid) return

    const infoShown = await this.infoScreenAndroid.isDisplayed().catch(() => false)
    if (!infoShown) return

    const header = await this.infoHeaderAndroid.getText().catch(() => '')
    if (header !== 'Device Security') return

    const details = await this.infoDetailsAndroid.getText().catch(() => '')
    throw new Error(`[AddBeneficiary] BrowserStack device is blocked by Device Security screen: ${details}`)
  }

  private async waitForOtpRateLimitOrResendAndroid(maxWaitMs = 70000) {
    if (!browser.isAndroid) return

    const rateLimited = await this.otpRateLimitedErrorAndroid.isDisplayed().catch(() => false)
    if (!rateLimited) return

    console.log('[AddBeneficiary] OTP rate limited — waiting for limit to clear or resend button...')

    await browser.waitUntil(
      async () => {
        const stillRateLimited = await this.otpRateLimitedErrorAndroid.isDisplayed().catch(() => false)
        if (!stillRateLimited) {
          console.log('[AddBeneficiary] OTP rate limit cleared')
          return true
        }

        const resendCandidates = [this.otpResendBtnAndroidById, this.otpResendBtnAndroidByText]
        for (const btn of resendCandidates) {
          const shown = await btn.isDisplayed().catch(() => false)
          const enabled = shown ? await btn.isEnabled().catch(() => false) : false
          if (shown && enabled) {
            console.log('[AddBeneficiary] Tapping resend OTP button')
            await this.tap(btn).catch(() => {})
            await browser.pause(1500)
            return true
          }
        }

        return false
      },
      {
        timeout: maxWaitMs,
        interval: 1000,
        timeoutMsg: `[AddBeneficiary] OTP rate limit did not clear and no resend button found after ${maxWaitMs}ms`,
      }
    )
  }

  private async dismissErrorDialogAndroid(): Promise<boolean> {
    if (!browser.isAndroid) return false

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const titleCandidates = [this.somethingWentWrongTitleAndroid, this.somethingWentWrongTitleAndroidContains]
    const okCandidates = [this.alertBtn3Android, this.alertBtn3AndroidByUi, this.alertBtn3AndroidByText]

    let dialogShown = false
    for (const title of titleCandidates) {
      if (await title.isDisplayed().catch(() => false)) {
        dialogShown = true
        break
      }
    }
    if (!dialogShown) return false

    for (const btn of okCandidates) {
      const shown = await btn.isDisplayed().catch(() => false)
      if (!shown) continue

      await this.tap(btn).catch(() => {})
      await browser.pause(300)
      return true
    }

    await browser.back().catch(() => {})
    return true
  }

  private async dismissGooglePayPromoAndroid(timeoutMs = 7000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const fullScreenShown = await this.googlePayScreenAndroid.isDisplayed().catch(() => false)
    if (fullScreenShown) {
      const closeShown = await this.googlePayCloseBtnAndroid.isDisplayed().catch(() => false)
      if (closeShown) {
        await this.tap(this.googlePayCloseBtnAndroid)
      } else {
        await browser.back().catch(() => {})
      }

      await this.googlePayScreenAndroid.waitForExist({ reverse: true, timeout: timeoutMs }).catch(() => {})
      return
    }

    const shown = await this.googlePayNotNowAndroid.waitForExist({ timeout: 3000 }).catch(() => false)
    if (!shown) return

    await this.tap(this.googlePayNotNowAndroid)
    await this.googlePayNotNowAndroid.waitForExist({ reverse: true, timeout: timeoutMs }).catch(() => {})
  }

  private async recoverFromTryAgainSheetAndroid() {
    if (!browser.isAndroid) return false

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const dialogDismissed = await this.dismissErrorDialogAndroid().catch(() => false)
    if (dialogDismissed) {
      await browser.pause(300)
      return true
    }

    const tryAgainShown = await this.tryAgainTextAndroid.isDisplayed().catch(() => false)
    if (tryAgainShown) {
      await this.tap(this.tryAgainTextAndroid).catch(() => {})
      await browser.pause(500)
      return true
    }

    const closeSheetShown = await this.closeSheetAndroid.isDisplayed().catch(() => false)
    if (closeSheetShown) {
      const otpInputShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
      if (otpInputShown) return false

      await this.tap(this.closeSheetAndroid).catch(() => {})
      await browser.pause(400)
      return true
    }

    return false
  }

  private async ensureSingleAccountAndroid() {
    await this.ensureAndroidIndividualHomeReady(15000)
  }
  /* =========================
   * ANDROID: entry point (Pay tab) + Add Beneficiary
   * ========================= */

  private get payTabAndroid() {
    return this.byAndroidResId('navigation_button_pay')
  }

  private get payTabAndroidA11y() {
    return navTab('Pay')
  }

  private get payTabAndroidLegacy() {
    return $('//android.widget.FrameLayout[@content-desc="Pay"]')
  }


  private get payTabAndroidCandidates() {
    return [this.payTabAndroid, this.payTabAndroidLegacy, this.payTabAndroidA11y]
  }

 

  private async getDisplayedPayTabAndroid() {

    for (const candidate of this.payTabAndroidCandidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return candidate
    }

    return undefined
  }

  private get addBeneficiaryBtnAndroid() {
    // Try multiple locators: accessibility id first, then by XPath/resource-id
    return $('//*[@resource-id="pay_button_addBeneficiary"]')
  }

  private get newBtnAndroid() {
    // accessibility id: New
    return $('~New')
  }

  private get newBtnAndroidByText() {
    return $('//*[@text="New" or @content-desc="New"]')
  }

  private get newBtnAndroidByPayId() {
    return this.byAndroidResId('pay_button_new')
  }

  private get newBtnAndroidByAddId() {
    return this.byAndroidResId('pay_button_add')
  }

  private get newTransferAddBeneficiaryBtnAndroid() {
    return this.byAndroidResId('newTransfer_button_addBeneficiary')
  }

  private get addBeneficiaryBtnAndroidByText() {
    return $('(//*[@text="Add Beneficiary" or @content-desc="Add Beneficiary"] | //*[contains(@text,"Add Beneficiary") or contains(@content-desc,"Add Beneficiary")])[1]')
  }

  private get newTransferTitleAndroid() {
    return $('//*[@text="New Transfer" or @content-desc="New Transfer"]')
  }

  /* =========================
   * iOS: entry point (Pay tab) + Add Beneficiary
   * ========================= */

  private get payTabIOS() {
    return navTab('Pay')
  }

  private get addBtnIOS() {
    return $('~pay_button_add')
  }

  private get addBeneficiaryBtnIOS() {
    return $('~newTransfer_button_addBeneficiary')
  }

  private get payScreenIOS() {
    return $('-ios predicate string:name == "pay_screen_view" OR name == "pay_screen"')
  }

  private get newTransferTitleIOS() {
    return $('-ios predicate string:name == "New Transfer" OR label == "New Transfer"')
  }

  private get beneficiaryAddedSuccessIOS() {
    return $('-ios predicate string:(name CONTAINS[c] "beneficiary" OR label CONTAINS[c] "beneficiary") AND (name CONTAINS[c] "success" OR label CONTAINS[c] "success" OR name CONTAINS[c] "added" OR label CONTAINS[c] "added")')
  }

  private get genericAddedSuccessIOS() {
    return $('-ios predicate string:name CONTAINS[c] "added successfully" OR label CONTAINS[c] "added successfully" OR name CONTAINS[c] "successfully added" OR label CONTAINS[c] "successfully added"')
  }

  /* =========================
   * iOS: type selection
   * ========================= */

  private get anotherPersonCardIOS() {
    return $('~beneficiaryTypeSelection_button_anotherPerson')
  }

  /* =========================
   * iOS: country selection
   * ========================= */

  private get countryPickerIOS() {
    return $('~addBeneficiary_button_countrySelector')
  }

  private get countrySearchInputIOS() {
    return $('~genericPicker_textInput_search')
  }

  private get monacoOptionIOS() {
    return $('~Malta')
  }

  private get countryContinueBtnIOS() {
    return $('~addBeneficiary_button_continue')
  }

  /* =========================
   * iOS: details
   * ========================= */

  private get nameInputIOS() {
    return $('~addBeneficiary_textInput_name')
  }

  private get surnameInputIOS() {
    return $('~addBeneficiary_textInput_surname')
  }

  private get ibanInputIOS() {
    return $('~addBeneficiary_textInput_iban')
  }

  private get friendNameInputIOS() {
    return $('~addBeneficiary_textInput_friendlyName')
  }

  private get detailsContinueBtnIOS() {
    return $('~addBeneficiary_button_continue')
  }

  private get contactsContinueBtnIOS() {
    return $('~Continue')
  }

  /* =========================
   * ANDROID: type selection
   * ========================= */

  private get anotherPersonCardAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/beneficiaryTypeSelection_card_anotherPerson"] | //*[contains(@resource-id,"beneficiaryTypeSelection_card_anotherPerson")])[1]')
  }

  /* =========================
   * ANDROID: country selection
   * ========================= */

  private get countryPickerAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/addBeneficiaryCountrySelection_picker_country"] | //*[contains(@resource-id,"addBeneficiaryCountrySelection_picker_country")])[1]')
  }

  private get countrySearchInputAndroid() {
    return $('(//*[@resource-id="addBeneficiaryCountrySelection_input_search"] | //android.widget.EditText[.//*[@content-desc="Search"] or .//android.widget.TextView[@text="Search"]] | //android.widget.EditText)[1]')
  }

  private get unitedStatesOptionAndroid() {
    // The country list shows "United States of America", not "United States".
    return $('//android.widget.TextView[@text="United States of America"]')
  }

  private get currencyPickerAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/addBeneficiaryCountrySelection_picker_currency"] | //*[contains(@resource-id,"addBeneficiaryCountrySelection_picker_currency")])[1]')
  }

  private get euroOptionAndroid() {
    return $('//*[@content-desc="Euro" or @text="Euro"]')
  }

  private get usdOptionAndroid() {
    // Accessibility id is the full currency name, same pattern as "Euro" -> EUR.
    return $('//*[@content-desc="US Dollar" or @text="US Dollar"]')
  }

  private get countryContinueBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/addBeneficiaryCountrySelection_button_continue"] | //*[contains(@resource-id,"addBeneficiaryCountrySelection_button_continue")])[1]')
  }

  /* =========================
   * ANDROID: details
   * ========================= */

  private get detailsContinueBtnAndroid() {
    //  XML: resource-id="addBeneficiaryDetails_button_continue"
    return $('(//*[@resource-id="com.moneybase.qa:id/addBeneficiaryDetails_button_continue"] | //*[contains(@resource-id,"addBeneficiaryDetails_button_continue")])[1]')
  }

  private get detailsContinueInnerButtonAndroid() {
    return $('//android.view.View[@resource-id="addBeneficiaryDetails_button_continue"]//android.widget.Button')
  }

  private get otpContainerAndroid() {
    return $('(//*[contains(@resource-id,"composeViewRegisterMobile")] | //*[contains(@resource-id,"composeViewOTP")])[1]')
  }

  private get otpInputAndroid() {
    return $('//*[contains(@resource-id,"otp_input") or contains(@resource-id,"otpInput")]')
  }

  private get otpPhoneViewAndroid() {
    // App 2.28 (Compose) shows the number as a plain text with no resource-id, e.g. "+356 9958 7171".
    return $('(//*[contains(@resource-id,"otpPhoneView") or contains(@resource-id,"otp_phone") or contains(@resource-id,"otpPhone")] | //android.widget.TextView[starts-with(@text,"+") and string-length(translate(@text,"+0123456789 ",""))=0])[1]')
  }

  private get otpContinueBtnAndroid() {
    return $('//*[contains(@resource-id,"continue")]')
  }

  private get otpSubmitBtnAndroidById() {
    return $('//*[contains(@resource-id,"otp") and (contains(@resource-id,"continue") or contains(@resource-id,"confirm") or contains(@resource-id,"submit"))]')
  }

  private get otpSubmitBtnAndroidByText() {
    return $('//*[@text="Submit" or @text="Confirm" or @text="Continue" or @text="Submit OTP" or @text="Confirm OTP" or @text="Continue OTP" or @content-desc="Submit" or @content-desc="Confirm" or @content-desc="Continue"]')
  }

  private get otpLockedErrorAndroid() {
    // 2.28 shows the lock under the OTP boxes as Compose text without the errorText id:
    // "Too many attempts. Your account has been temporarily locked."
    return $('(//*[@resource-id="com.moneybase.qa:id/errorText" and contains(@text,"temporarily locked")] | //*[contains(@text,"Too many attempts") and contains(@text,"temporarily locked")])[1]')
  }

  private get otpRateLimitedErrorAndroid() {
    return $('//*[@resource-id="com.moneybase.qa:id/errorText" and (contains(@text,"recently sent") or contains(@text,"try again later"))]')
  }

  private get otpResendBtnAndroidById() {
    return $('//*[contains(@resource-id,"resend") or (contains(@resource-id,"send") and contains(@resource-id,"code"))]')
  }

  private get otpResendBtnAndroidByText() {
    return $('//*[@text="Resend" or @text="Resend code" or @text="Send new code" or @text="Request new code" or @text="Get new code" or @content-desc="Resend" or @content-desc="Resend code"]')
  }

  private get ibanAlreadySavedErrorAndroidByText() {
    return $('//*[(contains(@text,"beneficiary") or contains(@text,"iban")) and (contains(@text,"already") or contains(@text,"exists") or contains(@text,"saved") or contains(@text,"added"))]')
  }

  private get ibanAlreadySavedErrorAndroidByResId() {
    return $('//*[(contains(@resource-id,"error") or contains(@resource-id,"message") or contains(@resource-id,"hint") or contains(@resource-id,"validation")) and (contains(@text,"already") or contains(@text,"exists") or contains(@text,"saved") or contains(@text,"added"))]')
  }

  private get ibanAlreadySavedErrorAndroidBySheetText() {
    return $('//*[contains(@text,"already saved on your list") or contains(@content-desc,"already saved on your list")]')
  }

  private get beneficiaryAddedSuccessAndroidByText() {
    return $('//*[contains(@text,"added successfully") or contains(@text,"adding beneficiary successfully") or (contains(@text,"beneficiary") and contains(@text,"success")) or contains(@content-desc,"added successfully")]')
  }

  private get createConfirmBtnAndroidById() {
    return $('//*[contains(@resource-id,"confirm") or contains(@resource-id,"create") or (contains(@resource-id,"beneficiary") and contains(@resource-id,"continue"))]')
  }

  private get createConfirmBtnAndroidByTextConfirm() {
    return $('//*[@text="Confirm" or @text="Create" or @text="Continue" or @content-desc="Confirm" or @content-desc="Create" or @content-desc="Continue"]')
  }

  private get vopScreenAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/varificationOfPayee_screen"] | //*[contains(@resource-id,"varificationOfPayee_screen")])[1]')
  }

  private get vopScreenAndroidAlt() {
    return $('(//*[@resource-id="com.moneybase.qa:id/verificationOfPayee_screen"] | //*[contains(@resource-id,"verificationOfPayee_screen")])[1]')
  }

  private get vopConfirmBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/varificationOfPayee_button_confirm"] | //*[contains(@resource-id,"varificationOfPayee_button_confirm")])[1]')
  }

  private get vopConfirmBtnAndroidAlt() {
    return $('(//*[@resource-id="com.moneybase.qa:id/verificationOfPayee_button_confirm"] | //*[contains(@resource-id,"verificationOfPayee_button_confirm")])[1]')
  }

  private get vopConfirmBtnAndroidByText() {
    return $('//*[@text="Confirm" or @content-desc="Confirm"]')
  }

  private get detailsContinueViewAndroid() {
    return $('//*[@resource-id="addBeneficiaryDetails_button_continue" or @resource-id="com.moneybase.qa:id/addBeneficiaryDetails_button_continue" or .//android.widget.TextView[@text="Continue"]]')
  }

  private get nameInputAndroid() {
    return this.androidInputByIdLabelOrIndex(
      'addBeneficiaryDetails_input_name',
      '@text="Name" or @text="First name" or @text="First Name"',
      1,
    )
  }

  private get surnameInputAndroid() {
    return this.androidInputByIdLabelOrIndex(
      'addBeneficiaryDetails_input_surname',
      '@text="Surname" or @text="Last name" or @text="Last Name"',
      2,
    )
  }

  private get ibanInputAndroid() {
    return this.androidInputByIdLabelOrIndex(
      'addBeneficiaryDetails_input_iban',
      '@text="IBAN" or contains(@text, "IBAN")',
      3,
    )
  }

  private get friendNameInputAndroid() {
    return this.androidInputByIdOrLabel(
      'addBeneficiaryDetails_input_friendName',
      '@text="Friend name" or @text="Friend Name" or @text="Friendly Name" or @text="Friendly Name (optional)" or @text="Beneficiary name" or @text="Beneficiary Name"',
    )
  }

  private get bicInputAndroidById() {
    return this.androidInputByIdOrLabel(
      'addBeneficiaryDetails_input_bic',
      '@text="BIC" or @text="SWIFT" or @text="BIC / SWIFT" or contains(@text, "BIC") or contains(@text, "SWIFT")',
    )
  }

  private get bicInputAndroidBySwiftId() {
    return this.androidInputByIdOrLabel(
      'addBeneficiaryDetails_input_swift',
      '@text="BIC" or @text="SWIFT" or @text="BIC / SWIFT" or contains(@text, "BIC") or contains(@text, "SWIFT")',
    )
  }

  private get bicInputAndroidByBicSwiftId() {
    return this.androidInputByIdOrLabel(
      'addBeneficiaryDetails_input_bicSwift',
      '@text="BIC" or @text="SWIFT" or @text="BIC / SWIFT" or contains(@text, "BIC") or contains(@text, "SWIFT")',
    )
  }

  private get bicInputAndroidByResIdRegex() {
    return $('//android.widget.EditText[contains(@resource-id,"bic") or contains(@resource-id,"swift")]')
  }

  private get bicInputIOS() {
    return $('~addBeneficiary_textInput_bic')
  }

  private get bicSwiftInputIOS() {
    return $('~addBeneficiary_textInput_swift')
  }

  private get bicSwiftCombinedInputIOS() {
    return $('~addBeneficiary_textInput_bicSwift')
  }

  private get otpContainerIOS() {
    // otp_input may be absent from XCUITest tree on some iOS versions;
    // OTP_entry_0 (first digit slot) is always present when OTP screen is shown.
    return $('-ios predicate string:name == "otp_input" OR name == "OTP_entry_0"')
  }

  private getBeneficiaryByIbanIOS(iban: string) {
    const compact = String(iban || '').replace(/\s+/g, '').toUpperCase()
    const tail = compact.length > 8 ? compact.slice(-8) : compact
    return $(`-ios predicate string:label CONTAINS "${tail}" OR value CONTAINS "${tail}"`)
  }

  private async isPostOtpSuccessAnchorIOS(expectedIban?: string) {
    if (!browser.isIOS) return false

    if (await this.beneficiaryAddedSuccessIOS.isExisting().catch(() => false)) return true
    if (await this.genericAddedSuccessIOS.isExisting().catch(() => false)) return true

    if (expectedIban) {
      const ibanExists = await this.getBeneficiaryByIbanIOS(expectedIban).isExisting().catch(() => false)
      if (ibanExists) return true
    }

    if (await this.homeRootIOS.isExisting().catch(() => false)) return true
    if (await this.payTabIOS.isExisting().catch(() => false)) return true
    if (await this.payScreenIOS.isExisting().catch(() => false)) return true
    if (await this.addBtnIOS.isExisting().catch(() => false)) return true
    if (await this.newTransferTitleIOS.isExisting().catch(() => false)) return true
    if (await this.addBeneficiaryBtnIOS.isExisting().catch(() => false)) return true

    return false
  }

  private getBeneficiaryByIbanAndroid(iban: string) {
    const compact = String(iban || '').replace(/\s+/g, '').toUpperCase()
    const grouped = compact.match(/.{1,4}/g)?.join(' ') ?? compact
    const tail = compact.length > 8 ? compact.slice(-8) : compact
    const tailGrouped = tail.match(/.{1,4}/g)?.join(' ') ?? tail

    const groupedParts = grouped.split(' ')
    const lastTwoGroups = groupedParts.slice(-2).join(' ')

    return [
      $(`//*[contains(@text,"${compact}") or contains(@content-desc,"${compact}")]`),
      $(`//*[contains(@content-desc,"${compact}") or contains(@text,"${compact}")]`),
      $(`//*[contains(@text,"${grouped}") or contains(@content-desc,"${grouped}")]`),
      $(`//*[contains(@content-desc,"${grouped}") or contains(@text,"${grouped}")]`),
      $(`//*[contains(@text,"${tail}") or contains(@content-desc,"${tail}")]`),
      $(`//*[contains(@content-desc,"${tail}") or contains(@text,"${tail}")]`),
      $(`//*[contains(@text,"${tailGrouped}") or contains(@content-desc,"${tailGrouped}")]`),
      $(`//*[contains(@content-desc,"${tailGrouped}") or contains(@text,"${tailGrouped}")]`),
      $(`//*[contains(@text,"${lastTwoGroups}") or contains(@content-desc,"${lastTwoGroups}")]`),
      $(`//*[contains(@content-desc,"${lastTwoGroups}") or contains(@text,"${lastTwoGroups}")]`),
    ]
  }

  private async isAddedBeneficiaryIbanVisibleAndroid(iban: string) {
    const candidates = this.getBeneficiaryByIbanAndroid(iban)
    for (const candidate of candidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return true
    }
    return false
  }

  private async setIbanAndroid(iban: string) {
    await this.ibanInputAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.ibanInputAndroid)
    await this.ibanInputAndroid.clearValue().catch(() => {})
    await this.ibanInputAndroid.setValue(iban)
    await browser.pause(150)

    const currentValue = await this.ibanInputAndroid.getText().catch(() => '')
    const currentAttr = await this.ibanInputAndroid.getAttribute('text').catch(() => '')
    const hasValue = (currentValue && currentValue.length >= 5) || (currentAttr && currentAttr.length >= 5)

    if (!hasValue) {
      await this.tap(this.ibanInputAndroid)
      await this.ibanInputAndroid.clearValue().catch(() => {})
      await browser.keys(iban.split(''))
    }

    await browser.hideKeyboard().catch(() => {})
  }

  private async resolveBicInputAndroid() {
    const candidates = [
      this.bicInputAndroidById,
      this.bicInputAndroidBySwiftId,
      this.bicInputAndroidByBicSwiftId,
      this.bicInputAndroidByResIdRegex,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return candidate
    }

    return null
  }

  private async setBicAndroid(bic: string) {
    const input = await this.resolveBicInputAndroid()
    if (!input) {
      console.warn('[AddBeneficiary] BIC input not found on Android details screen, skipping BIC fill')
      return
    }

    await this.tap(input)
    await input.clearValue().catch(() => {})
    await input.setValue(bic)
    await browser.hideKeyboard().catch(() => {})
  }

  private async setBicIOS(bic: string) {
    const candidates = [this.bicInputIOS, this.bicSwiftInputIOS, this.bicSwiftCombinedInputIOS]

    for (const candidate of candidates) {
      const shown = await candidate.isExisting().catch(() => false)
      if (!shown) continue

      await this.type(candidate, bic)
      return
    }

    console.warn('[AddBeneficiary] BIC input not found on iOS details screen, skipping BIC fill')
  }

  /* =========================
   * ANDROID: US beneficiary details (account number + BIC/SWIFT)
   * Confirmed on real device: the US form has no routing number field.
   * It uses Account No. (addBeneficiaryDetails_input_accountNumber) plus the
   * same BIC/SWIFT field as the EUR flow — Continue stays disabled until BIC is filled.
   * ========================= */

  private get accountNumberInputAndroid() {
    return this.androidInputByIdLabelOrIndex(
      'addBeneficiaryDetails_input_accountNumber',
      '@text="Account No." or @text="Account number" or @text="Account Number"',
      3,
    )
  }

  private get bankNameInputAndroid() {
    return this.androidInputByIdOrLabel(
      'addBeneficiaryDetails_input_bankName',
      '@text="Bank Name" or @text="Bank name" or @text="Beneficiary bank name" or @text="Beneficiary Bank Name" or contains(@text, "Bank Name") or contains(@text, "Bank name")',
    )
  }

  private get bankNameInputAndroidByLabelAncestor() {
    return $('(//android.widget.TextView[@text="Bank Name" or @text="Bank name" or @text="Beneficiary bank name" or @text="Beneficiary Bank Name" or contains(@text, "Bank Name") or contains(@text, "Bank name")]/ancestor::android.view.View[1]//android.widget.EditText)[1]')
  }

  private get bankNameInputAndroidByResIdRegex() {
    return $('//android.widget.EditText[contains(@resource-id,"bankName") or contains(@resource-id,"bank_name") or contains(@resource-id,"bank")]')
  }

  private async resolveBankNameInputAndroid() {
    const candidates = [
      this.bankNameInputAndroid,
      this.bankNameInputAndroidByLabelAncestor,
      this.bankNameInputAndroidByResIdRegex,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return candidate
    }

    return null
  }

  private async readAndroidTextInputValue(el: ChainablePromiseElement) {
    const currentValue = await el.getText().catch(() => '')
    const currentAttr = await el.getAttribute('text').catch(() => '')
    const contentDesc = await el.getAttribute('content-desc').catch(() => '')
    return `${currentValue}${currentAttr}${contentDesc}`.trim()
  }

  private async androidTextInputHasValue(el: ChainablePromiseElement, expectedValue: string) {
    const actual = await this.readAndroidTextInputValue(el)
    const normalize = (value: string) => value.replace(/\s+/g, '').toLowerCase()
    return normalize(actual).includes(normalize(expectedValue))
  }

  private async setComposeTextInputAndroid(el: ChainablePromiseElement, value: string) {
    await this.tap(el)
    await el.clearValue().catch(() => {})
    await el.setValue(value)
    await browser.pause(150)

    if (!(await this.androidTextInputHasValue(el, value))) {
      await this.tap(el)
      await el.clearValue().catch(() => {})
      await browser.keys(value.split(''))
    }
  }

  /** Step: enter beneficiary first/last name on the US details screen. */
  async enterBeneficiaryNameUSAndroid(name: string, surname: string) {
    if (!browser.isAndroid) return

    await this.nameInputAndroid.waitForExist({ timeout: 20000 })
    await this.type(this.nameInputAndroid, name)

    await this.surnameInputAndroid.waitForExist({ timeout: 15000 })
    await this.type(this.surnameInputAndroid, surname)
  }

  /** Step: enter the beneficiary's account number on the US details screen. */
  async enterBeneficiaryAccountNumberUSAndroid(accountNumber: string) {
    if (!browser.isAndroid) return

    await this.accountNumberInputAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.accountNumberInputAndroid)
    await this.accountNumberInputAndroid.clearValue().catch(() => {})
    await this.accountNumberInputAndroid.setValue(accountNumber)
  }

  /** Step: enter the BIC/SWIFT code on the US details screen. */
  async enterBeneficiaryBicUSAndroid(bic: string) {
    if (!browser.isAndroid) return
    await this.setBicAndroid(bic)
  }

  /** Step: enter the beneficiary bank name on the US details screen. */
  async enterBeneficiaryBankNameUSAndroid(bankName = 'Bank of America') {
    if (!browser.isAndroid) return

    let input = await this.resolveBankNameInputAndroid()
    if (!input) {
      await browser
        .waitUntil(
          async () => {
            input = await this.resolveBankNameInputAndroid()
            return input !== null
          },
          { timeout: 10000, interval: 500 }
        )
        .catch(() => false)
    }

    if (!input) {
      throw new Error('[AddBeneficiary][USD] DIAG: Bank Name input not found on Android details screen')
    }

    await this.setComposeTextInputAndroid(input, bankName)
    await browser.hideKeyboard().catch(() => {})
  }

  async fillBeneficiaryDetailsUSAndroid(params: {
    name: string
    surname: string
    accountNumber: string
    bankName?: string
    bic?: string
    friendName?: string
  }) {
    if (!browser.isAndroid) return

    await this.enterBeneficiaryNameUSAndroid(params.name, params.surname)
    await this.enterBeneficiaryAccountNumberUSAndroid(params.accountNumber)

    if (params.bic) {
      await this.enterBeneficiaryBicUSAndroid(params.bic)
    }

    await this.enterBeneficiaryBankNameUSAndroid(params.bankName)

    await browser.hideKeyboard().catch(() => {})

    // Expect continue button to appear after account details are filled
    await this.detailsContinueViewAndroid.waitForExist({ timeout: 8000 }).catch(() => {})

    if (params.friendName) {
      const shown = await this.friendNameInputAndroid.waitForExist({ timeout: 4000 }).catch(() => false)
      if (shown) await this.type(this.friendNameInputAndroid, params.friendName)
    }
  }

  /* =========================
   * ANDROID: US beneficiary address screen
   * Confirmed on real device: US wire transfers require an extra address
   * screen (Address Line 1/2, City, Post Code) after the account/BIC screen.
   * None of its inputs expose a resourceId, so fields are matched by their
   * child label TextView text, and the screen is skipped if it never appears.
   * ========================= */

  private get addressCountryRowAndroid() {
    return $('(//*[contains(@resource-id,"addBeneficiaryAddress_picker_country")]/*[@clickable="true"] | //android.view.View[.//android.widget.TextView[@text="Country"]])[1]')
  }

  private get addressLine1InputAndroid() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="Address Line 1"]]')
  }

  private get addressLine2InputAndroid() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="Address Line 2"]]')
  }

  private get cityInputAndroid() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="City"]]')
  }

  private get postCodeInputAndroid() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="Post Code"]]')
  }

  private get addressContinueBtnAndroid() {
    // The first View that merely contains "Continue" is the whole form; its centre is the post code
    // field, so tapping it reopened the keyboard instead of submitting. Target the button itself.
    return $('(//android.widget.TextView[@text="Continue"]/ancestor-or-self::*[@clickable="true"][1] | //android.widget.TextView[@text="Continue"])[1]')
  }

  private async waitForAddressTransitionSignalAndroid(timeoutMs = 10000) {
    if (!browser.isAndroid) return false

    return await browser
      .waitUntil(
        async () => {
          await this.recoverFromTryAgainSheetAndroid().catch(() => false)

          const otpShown =
            (await this.otpContainerAndroid.isDisplayed().catch(() => false)) ||
            (await this.otpInputAndroid.isDisplayed().catch(() => false))
          if (otpShown) return true

          const vopShown =
            (await this.vopScreenAndroid.isDisplayed().catch(() => false)) ||
            (await this.vopScreenAndroid.isExisting().catch(() => false)) ||
            (await this.vopScreenAndroidAlt.isDisplayed().catch(() => false)) ||
            (await this.vopScreenAndroidAlt.isExisting().catch(() => false))
          if (vopShown) return true

          // Confirm twice before declaring the address screen gone — Compose can
          // briefly hide elements during recomposition, the same flakiness seen on OTP.
          let addressStillShown = await this.addressLine1InputAndroid.isDisplayed().catch(() => false)
          if (!addressStillShown) {
            await browser.pause(300)
            addressStillShown = await this.addressLine1InputAndroid.isDisplayed().catch(() => false)
          }
          if (!addressStillShown) return true

          return false
        },
        { timeout: timeoutMs, interval: 250 }
      )
      .catch(() => false)
  }

  // Same fallback pattern as setIbanAndroid: setValue() can silently fail to reach
  // this field's Compose state, so verify via getText() and fall back to real
  // keystrokes (browser.keys()) which always reach the focused input.
  private async setAddressFieldAndroid(el: ChainablePromiseElement, value: string) {
    await this.setComposeTextInputAndroid(el, value)
  }

  async fillBeneficiaryAddressUSAndroid(params: {
    addressLine1: string
    addressLine2?: string
    city: string
    postCode: string
  }) {
    if (!browser.isAndroid) return

    let addressScreenShown = await this.addressCountryRowAndroid.waitForExist({ timeout: 20000 }).catch(() => false)

    if (!addressScreenShown) {
      // Backend can reject the account/BIC submission with a transient error.
      // "Try Again" resubmits the same request — worth one retry before giving up.
      const backendRejected = await this.tryAgainTextAndroid.isDisplayed().catch(() => false)
      if (backendRejected) {
        console.warn('[AddBeneficiary][USD] Backend rejected account/BIC submission — retrying via Try Again')
        await this.tap(this.tryAgainTextAndroid).catch(() => {})
        addressScreenShown = await this.addressCountryRowAndroid.waitForExist({ timeout: 20000 }).catch(() => false)
      }
    }

    if (!addressScreenShown) {
      const backendRejectedAgain = await this.tryAgainTextAndroid.isDisplayed().catch(() => false)
      if (backendRejectedAgain) {
        throw new Error(
          '[AddBeneficiary][USD] DIAG: backend rejected the account/BIC details twice ("Something went wrong" / Try Again shown) — likely a genuine backend issue, not a flake'
        )
      }
      throw new Error('[AddBeneficiary][USD] DIAG: address screen (Country row) never appeared within 20s')
    }

    // Tap the pre-filled Country row to "confirm" it — the rest of the address fields
    // may stay inert until this happens, even though they report enabled="true" in the XML.
    await this.tap(this.addressCountryRowAndroid).catch(() => {})
    await browser.pause(500)

    // If tapping reopened the same country picker used in the earlier step, re-select it.
    const countryPickerReopened = await this.countrySearchInputAndroid.isDisplayed().catch(() => false)
    if (countryPickerReopened) {
      // The list is alphabetical, so United States is off-screen until searched for.
      await this.countrySearchInputAndroid.setValue('United States').catch(() => {})
      await browser.hideKeyboard().catch(() => {})
      await this.unitedStatesOptionAndroid.waitForExist({ timeout: 10000 }).catch(() => {})
      await this.tap(this.unitedStatesOptionAndroid).catch(() => {})
      await browser.pause(500)
    }

    const addressLine1Shown = await this.addressLine1InputAndroid.waitForExist({ timeout: 10000 }).catch(() => false)
    if (!addressLine1Shown) {
      throw new Error('[AddBeneficiary][USD] DIAG: Address Line 1 field never appeared after tapping Country row')
    }

    await this.setAddressFieldAndroid(this.addressLine1InputAndroid, params.addressLine1)

    if (params.addressLine2) {
      const addressLine2Shown = await this.addressLine2InputAndroid.isDisplayed().catch(() => false)
      if (addressLine2Shown) await this.setAddressFieldAndroid(this.addressLine2InputAndroid, params.addressLine2)
    }

    await this.setAddressFieldAndroid(this.cityInputAndroid, params.city)
    await this.setAddressFieldAndroid(this.postCodeInputAndroid, params.postCode)

    // Compose doesn't render the Continue button at all while the keyboard is open
    // on this screen, so closing it reliably (not just once) is required.
    for (let attempt = 0; attempt < 3; attempt++) {
      await browser.hideKeyboard().catch(() => {})
      const keyboardStillShown = await browser.isKeyboardShown().catch(() => false)
      if (!keyboardStillShown) break
      await browser.pressKeyCode(4).catch(() => {})
      await browser.pause(400)
    }

    const continueRowPresent = await this.addressContinueBtnAndroid.isDisplayed().catch(() => false)
    if (!continueRowPresent) {
      throw new Error(
        '[AddBeneficiary][USD] DIAG: Continue button not present in view hierarchy — keyboard likely still open after fill'
      )
    }

    const readBack = {
      addressLine1: await this.addressLine1InputAndroid.getText().catch(() => '<error>'),
      city: await this.cityInputAndroid.getText().catch(() => '<error>'),
      postCode: await this.postCodeInputAndroid.getText().catch(() => '<error>'),
    }

    const continueEnabledBeforeTap = await browser
      .waitUntil(
        async () => {
          const enabled = await this.addressContinueBtnAndroid.getAttribute('enabled').catch(() => null)
          return enabled === 'true'
        },
        { timeout: 5000, interval: 300 }
      )
      .catch(() => false)

    if (!continueEnabledBeforeTap) {
      throw new Error(
        `[AddBeneficiary][USD] DIAG: Continue still disabled after filling address. Read-back values: ${JSON.stringify(readBack)}`
      )
    }

    // Continue is laid out only while the keyboard is closed; a tap made as the keyboard reopens lands on a
    // field instead. Hide the keyboard before each tap and retry until the screen moves on.
    let transitioned = false
    for (let attempt = 0; attempt < 3 && !transitioned; attempt += 1) {
      if (await browser.isKeyboardShown().catch(() => false)) {
        await browser.hideKeyboard().catch(() => {})
        await browser.pause(500)
      }
      // Continue is laid out again only after the keyboard has gone.
      const continueShown = await this.addressContinueBtnAndroid.waitForDisplayed({ timeout: 4000 }).then(() => true).catch(() => false)
      if (!continueShown) break
      await this.tapAndroidCenterPoint(this.addressContinueBtnAndroid).catch(() => {})
      transitioned = await this.waitForAddressTransitionSignalAndroid(attempt === 2 ? 15000 : 8000)
    }
    console.log('[fillBeneficiaryAddressUSAndroid] transitioned:', transitioned)
    if (!transitioned) {
      console.warn('[AddBeneficiary][USD] Address Continue tap did not trigger a detected transition — proceeding anyway')
    }
  }

  /* =========================
   * FLOW helpers
   * ========================= */

  async openPayTabAndroid() {
    if (!browser.isAndroid) return
    await this.payTabAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.payTabAndroid)
  }

  private async ensureHomeLandingAndroid() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    await browser.waitUntil(
      async () => {
        await this.dismissKnownAndroidBlockingPopups().catch(() => {})

        await this.dismissBlockingAlertAndroid(3000).catch(() => {})

        const homeNow = await this.homeRootAndroid.isDisplayed().catch(() => false)
        if (homeNow) return true

        const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
        if (cardsShown) {
          const homeTabShown = await this.homeTabAndroid.isDisplayed().catch(() => false)
          const homeTabA11yShown = await this.homeTabAndroidA11y.isDisplayed().catch(() => false)
          const homeTabXpathShown = await this.homeTabAndroidXpath.isDisplayed().catch(() => false)

          if (homeTabShown) {
            await this.tap(this.homeTabAndroid).catch(() => {})
            await browser.pause(300)
          } else if (homeTabA11yShown) {
            await this.tap(this.homeTabAndroidA11y).catch(() => {})
            await browser.pause(300)
          } else if (homeTabXpathShown) {
            await this.tap(this.homeTabAndroidXpath).catch(() => {})
            await browser.pause(300)
          }
        }

        await this.dismissKnownAndroidBlockingPopups().catch(() => {})
        await this.dismissBlockingAlertAndroid(3000).catch(() => {})

        const homeAfterRecover = await this.homeRootAndroid.isDisplayed().catch(() => false)
        if (homeAfterRecover) return true

        const alertStillShown = await this.alertBtn3Android.isDisplayed().catch(() => false)
        if (alertStillShown) {
          await this.tap(this.alertBtn3Android).catch(() => {})
          await this.alertBtn3Android.waitForExist({ reverse: true, timeout: 7000 }).catch(() => {})
        }

        return await this.homeRootAndroid.isDisplayed().catch(() => false)
      },
      {
        timeout: 30000,
        interval: 500,
        timeoutMsg: 'Home screen did not appear before opening Add Beneficiary (Android)',
      }
    )
  }

  /** Step: open the Pay tab from Home, ready to start a new transfer. */
  async openPayTabForBeneficiaryAndroid() {
    if (!browser.isAndroid) return

    // Keep the same Android stabilization pattern as Add Funds: loginFlow already
    // waits for Home, then we only normalize account and clear transient alerts.
    await this.ensureSingleAccountAndroid()

    const waitForPayTab = async (timeout: number) =>
      browser.waitUntil(
        async () => {
          await this.throwIfDeviceSecurityBlockedAndroid()

          const payShown = Boolean(await this.getDisplayedPayTabAndroid())
          if (payShown) return true

          // Optional popups: they may appear only for some users (e.g. existing card)
          const gpayShown = await this.googlePayNotNowAndroid.isDisplayed().catch(() => false)
          if (gpayShown) {
            await this.dismissGooglePayPromoAndroid()
          }

          await this.dismissErrorDialogAndroid()
          await this.dismissBlockingAlertAndroid(1500)

          return Boolean(await this.getDisplayedPayTabAndroid())
        },
        {
          timeout,
          interval: 500,
          timeoutMsg: 'Pay tab did not appear (Android)',
        }
      )

    await waitForPayTab(45000).catch(async () => {
      await browser.switchContext('NATIVE_APP').catch(() => {})
      await this.dismissBlockingAlertAndroid(3000).catch(() => {})
      await waitForPayTab(15000)
    })
    const payTab = await this.getDisplayedPayTabAndroid()
    if (!payTab) throw new Error('Pay tab did not appear (Android)')
    await this.tap(payTab)

    await browser.switchContext('NATIVE_APP').catch(() => {})
  }

  /** Step: tap "New" to open the transfer type sheet (skipped if it's already open). */
  async tapNewTransferOrAddAndroid() {
    if (!browser.isAndroid) return

    const transferSheetShown = await this.newTransferTitleAndroid.isDisplayed().catch(() => false)
    const addBeneficiaryShown = await this.newTransferAddBeneficiaryBtnAndroid.isDisplayed().catch(() => false)
    if (transferSheetShown || addBeneficiaryShown) return

    const candidates = [
      this.newBtnAndroid,
      this.newBtnAndroidByText,
      this.newBtnAndroidByPayId,
      this.newBtnAndroidByAddId,
    ]

    // The Pay screen loads slowly on staging: the sheet can take several seconds after the tap.
    const sheetOpened = async () =>
      (await this.newTransferTitleAndroid.isDisplayed().catch(() => false)) ||
      (await this.newTransferAddBeneficiaryBtnAndroid.isDisplayed().catch(() => false)) ||
      (await this.addBeneficiaryBtnAndroid.isDisplayed().catch(() => false))

    for (let attempt = 0; attempt < 3; attempt += 1) {
      for (const candidate of candidates) {
        const shown = await candidate.waitForDisplayed({ timeout: attempt === 0 ? 10000 : 4000 }).catch(() => false)
        if (!shown) continue

        await this.tap(candidate)
        if (await browser.waitUntil(sheetOpened, { timeout: 10000, interval: 500 }).then(() => true).catch(() => false)) return
        break
      }
      await browser.pause(2000)
    }

    throw new Error('New transfer button did not appear/open on Android Pay screen')
  }

  /** Step: tap "Add Beneficiary" from the transfer type sheet. */
  async tapAddBeneficiaryBtnAndroid() {
    if (!browser.isAndroid) return

    const candidates = [
      this.newTransferAddBeneficiaryBtnAndroid,
      this.addBeneficiaryBtnAndroid,
      this.addBeneficiaryBtnAndroidByText,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.waitForDisplayed({ timeout: 5000 }).catch(() => false)
      if (!shown) continue

      await this.tap(candidate)
      return
    }

    throw new Error('Add Beneficiary button did not appear on Android New Transfer sheet')
  }

  async startAddBeneficiaryAndroid() {
    if (!browser.isAndroid) return

    await this.openPayTabForBeneficiaryAndroid()
    await this.tapNewTransferOrAddAndroid()
    await this.tapAddBeneficiaryBtnAndroid()
  }

  private async dismissShareContactsSheetIOS(timeout = 3000) {
    // iOS 16+ "Share All X Contacts" sheet is a SpringBoard system prompt.
    // Check for springboard in parallel with the first accessibility search to save time.
    const shareAllBtn = $('-ios predicate string:label BEGINSWITH "Share All" OR name BEGINSWITH "Share All"')
    const [shownViaA11y, source] = await Promise.all([
      shareAllBtn.waitForExist({ timeout }).catch(() => false),
      browser.getPageSource().catch(() => ''),
    ])

    if (shownViaA11y) {
      await shareAllBtn.click().catch(async () => { await this.tap(shareAllBtn) })
      await browser.pause(1000)
      return true
    }

    const isSpringboard = source.includes('bundleId="com.apple.springboard"')
    if (isSpringboard) {
      // Single tap only — retrying causes multiple taps into the contacts picker after first miss.
      // y=0.92 targets "Share All X Contacts" on iPhone 16 iOS 18 (Select Contacts is above ~0.88).
      console.warn('[AddBeneficiary][iOS] Share All sheet (springboard) — single coordinate tap y=0.92')
      await this.tapIOSScreenPoint(0.5, 0.92, 'finger-ios-share-all')
      await browser.pause(1000)
      return true
    }

    return false
  }

  async startAddBeneficiaryIOS() {
    if (!browser.isIOS) return

    // Real iPhones require the contacts permission UI. XCUITest's
    // mobile: setPermission is simulator-only; the sheet helpers handle devices.
    await this.dismissShareContactsSheetIOS(5000)

    await this.ensureIndividualAccountIOS()

    await this.dismissShareContactsSheetIOS(5000)

    // Bring app to foreground in case a system sheet backgrounded it
    await this.activateMoneybaseIOS()

    // Dismiss iOS 16+ "Share All Contacts" system sheet if visible
    await this.dismissShareContactsSheetIOS()

    // Wait until home screen is stable before touching the tab bar
    await this.homeRootIOS.waitForExist({ timeout: 30000 }).catch(() => {})
    await browser.pause(500)

    await this.dismissShareContactsSheetIOS()

    // Tap Pay tab with retry in case a system sheet reappears mid-tap
    let payTapped = false
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const contactsShared = await this.dismissShareContactsSheetIOS(5000)
      if (contactsShared) {
        await this.activateMoneybaseIOS()
      }
      const payVisible = await this.payTabIOS.isExisting().catch(() => false)
      if (payVisible) {
        await this.payTabIOS.click().catch(() => {})
        payTapped = true
        break
      }
      await browser.pause(1000)
    }
    if (!payTapped) {
      await this.payTabIOS.waitForExist({ timeout: 10000 })
      await this.tap(this.payTabIOS)
    }

    await this.dismissShareContactsSheetIOS()

    const contactsShown = await this.contactsContinueBtnIOS.waitForExist({ timeout: 4000 }).catch(() => false)
    if (contactsShown) {
      await this.tap(this.contactsContinueBtnIOS)
      await browser.pause(500)
    }

    const addShown = await this.addBtnIOS.waitForExist({ timeout: 10000 }).catch(() => false)
    if (!addShown) {
      const contactsShared = await this.dismissShareContactsSheetIOS(5000)
      if (contactsShared) {
        await this.activateMoneybaseIOS()
      }

      const payVisible = await this.payTabIOS.waitForExist({ timeout: 5000 }).catch(() => false)
      if (payVisible) {
        await this.tap(this.payTabIOS)
        await browser.pause(500)
      }
    }

    // The contacts permission sheet can leave iOS focused on SpringBoard/App Switcher.
    // Bring Moneybase back before the final Add button wait, otherwise the XML only has SpringBoard nodes.
    await this.activateMoneybaseIOS()

    const addReadyAfterForeground = await this.addBtnIOS.waitForExist({ timeout: 5000 }).catch(() => false)
    if (!addReadyAfterForeground) {
      await this.dismissShareContactsSheetIOS(5000)
      await this.activateMoneybaseIOS()

      const payVisible = await this.payTabIOS.waitForExist({ timeout: 5000 }).catch(() => false)
      if (payVisible) {
        await this.tap(this.payTabIOS)
        await browser.pause(500)
      }
    }

    await this.addBtnIOS.waitForExist({ timeout: 15000 })
    await this.tap(this.addBtnIOS)

    await this.addBeneficiaryBtnIOS.waitForExist({ timeout: 15000 })
    await this.tap(this.addBeneficiaryBtnIOS)
  }

  async chooseAnotherPersonAndroid() {
    if (!browser.isAndroid) return
    await this.anotherPersonCardAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.anotherPersonCardAndroid)
  }

  async chooseAnotherPersonIOS() {
    if (!browser.isIOS) return
    await this.anotherPersonCardIOS.waitForExist({ timeout: 15000 })
    await this.tap(this.anotherPersonCardIOS)
  }

  /** Step: select country for the beneficiary (Malta for EUR, United States for USD/SWIFT). */
  async selectCountryForBeneficiaryAndroid(currency: 'EUR' | 'USD' = 'EUR', country?: string) {
    if (!browser.isAndroid) return

    const countryName = country ?? (currency === 'USD' ? 'United States of America' : 'Malta')
    const countryOption = $(`//android.widget.TextView[@text="${countryName}"]`)

    await this.countryPickerAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.countryPickerAndroid)

    await this.countrySearchInputAndroid.waitForExist({ timeout: 15000 })
    await this.type(this.countrySearchInputAndroid, countryName)

    await countryOption.waitForExist({ timeout: 15000 })
    await this.tap(countryOption)
  }

  /** Step: select currency/wallet (Euro or USD) and tap Continue. */
  async selectCurrencyForBeneficiaryAndroid(currency: 'EUR' | 'USD' = 'EUR') {
    if (!browser.isAndroid) return

    const currencyOption = currency === 'USD' ? this.usdOptionAndroid : this.euroOptionAndroid

    await this.currencyPickerAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.currencyPickerAndroid)

    await currencyOption.waitForExist({ timeout: 10000 })
    await this.tap(currencyOption)

    // Now continue button should be enabled
    await browser.pause(500)
    await this.countryContinueBtnAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.countryContinueBtnAndroid)
  }

  async continueFromCountrySelectionAndroid(currency: 'EUR' | 'USD' = 'EUR', country?: string) {
    if (!browser.isAndroid) return

    await this.selectCountryForBeneficiaryAndroid(currency, country)
    await this.selectCurrencyForBeneficiaryAndroid(currency)
  }

  async continueFromCountrySelectionIOS(country = 'Malta') {
    if (!browser.isIOS) return

    await this.countryPickerIOS.waitForExist({ timeout: 15000 })
    await this.tap(this.countryPickerIOS)

    await this.countrySearchInputIOS.waitForExist({ timeout: 15000 })
    await this.type(this.countrySearchInputIOS, country)

    const option = country === 'Malta' ? this.monacoOptionIOS : $(`~${country}`)
    await option.waitForExist({ timeout: 15000 })
    await this.tap(option)

    await this.countryContinueBtnIOS.waitForExist({ timeout: 15000 })
    await this.tap(this.countryContinueBtnIOS)
  }

  async fillBeneficiaryDetailsAndroid(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    if (!browser.isAndroid) return

    await this.nameInputAndroid.waitForExist({ timeout: 20000 })
    await this.type(this.nameInputAndroid, params.name)

    await this.surnameInputAndroid.waitForExist({ timeout: 15000 })
    await this.type(this.surnameInputAndroid, params.surname)

    await this.setIbanAndroid(params.iban)

    if (params.bic) {
      await this.setBicAndroid(params.bic)
    }

    // Expect continue button to appear after IBAN is filled
    await this.detailsContinueViewAndroid.waitForExist({ timeout: 8000 }).catch(() => {})

    if (params.friendName) {
      const shown = await this.friendNameInputAndroid.waitForExist({ timeout: 4000 }).catch(() => false)
      if (shown) await this.type(this.friendNameInputAndroid, params.friendName)
    }
  }

  async fillBeneficiaryDetailsIOS(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    if (!browser.isIOS) return

    await this.nameInputIOS.waitForExist({ timeout: 20000 })
    await this.type(this.nameInputIOS, params.name)

    await this.surnameInputIOS.waitForExist({ timeout: 15000 })
    await this.type(this.surnameInputIOS, params.surname)

    await this.ibanInputIOS.waitForExist({ timeout: 15000 })
    await this.type(this.ibanInputIOS, params.iban)

    if (params.bic) {
      await this.setBicIOS(params.bic)
    }

    if (params.friendName) {
      const shown = await this.friendNameInputIOS.isDisplayed().catch(() => false)
      if (shown) await this.type(this.friendNameInputIOS, params.friendName)
    }
  }

  async continueFromDetailsAndroid() {
    if (!browser.isAndroid) return

    console.log('[continueFromDetailsAndroid] Starting...')

    await browser.hideKeyboard().catch(() => {})

    const buttonVisible = await this.detailsContinueBtnAndroid.waitForExist({ timeout: 8000 }).catch(() => false)
    console.log('[continueFromDetailsAndroid] buttonVisible:', buttonVisible)

    if (buttonVisible) {
      console.log('[continueFromDetailsAndroid] Tapping continue button (outer view)')
      await this.tap(this.detailsContinueBtnAndroid).catch(() => {})
    } else {
      console.log('[continueFromDetailsAndroid] Fallback: tapping view container')
      await this.detailsContinueViewAndroid.waitForExist({ timeout: 10000 })
      await this.tap(this.detailsContinueViewAndroid).catch(() => {})
    }

    console.log('[continueFromDetailsAndroid] Waiting for transition signal (1st attempt, 10s)...')
    const transitioned = await this.waitForDetailsTransitionSignalAndroid(10000)
    console.log('[continueFromDetailsAndroid] Transition signal result:', transitioned)
    if (transitioned) return

    // Один force tap якщо звичайний не спрацював
    console.log('[continueFromDetailsAndroid] Attempting force tap...')
    await this.forceTapDetailsContinueAndroid().catch(() => {})
    console.log('[continueFromDetailsAndroid] Waiting for transition signal (2nd attempt after force tap, 10s)...')
    const transitionedAfterForceTap = await this.waitForDetailsTransitionSignalAndroid(10000)
    console.log('[continueFromDetailsAndroid] Transition signal after force tap:', transitionedAfterForceTap)
    if (transitionedAfterForceTap) return

    throw new Error('Continue tap did not trigger transition from Add Beneficiary details (Android)')
  }

  private async forceTapDetailsContinueAndroid() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const target = (await this.detailsContinueBtnAndroid.isDisplayed().catch(() => false))
      ? this.detailsContinueBtnAndroid
      : this.detailsContinueViewAndroid

    const location = await target.getLocation()
    const size = await target.getSize()
    const x = Math.round(location.x + size.width / 2)
    const y = Math.round(location.y + size.height / 2)

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger-details-continue',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x, y },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 100 },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
  }

  private async waitForDetailsTransitionSignalAndroid(timeoutMs = 3000) {
    if (!browser.isAndroid) return false

    console.log(`[waitForDetailsTransitionSignalAndroid] Starting with timeout: ${timeoutMs}ms`)

    return await browser
      .waitUntil(
        async () => {
          await this.recoverFromTryAgainSheetAndroid().catch(() => false)

          const otpShown =
            (await this.otpContainerAndroid.isDisplayed().catch(() => false)) ||
            (await this.otpInputAndroid.isDisplayed().catch(() => false))
          if (otpShown) {
            console.log('[waitForDetailsTransitionSignalAndroid] ✅ OTP detected')
            return true
          }

          const vopShown =
            (await this.vopScreenAndroid.isDisplayed().catch(() => false)) ||
            (await this.vopScreenAndroid.isExisting().catch(() => false)) ||
            (await this.vopScreenAndroidAlt.isDisplayed().catch(() => false)) ||
            (await this.vopScreenAndroidAlt.isExisting().catch(() => false))
          if (vopShown) {
            console.log('[waitForDetailsTransitionSignalAndroid] ✅ VOP detected')
            return true
          }

          const detailsShown = await this.detailsContinueViewAndroid.isDisplayed().catch(() => false)
          console.log('[waitForDetailsTransitionSignalAndroid] Details form still visible:', detailsShown)
          if (!detailsShown) {
            console.log('[waitForDetailsTransitionSignalAndroid] ✅ Details form gone')
            return true
          }

          const ibanAlreadySaved = await this.isIbanAlreadySavedErrorAndroid().catch(() => false)
          if (ibanAlreadySaved) {
            console.log('[waitForDetailsTransitionSignalAndroid] ✅ IBAN already saved error detected')
            return true
          }

          return false
        },
        {
          timeout: timeoutMs,
          interval: 250,
        }
      )
      .catch((err) => {
        console.log('[waitForDetailsTransitionSignalAndroid] ⏱️ Timeout or error:', err.message)
        return false
      })
  }

  private async tryCompleteVopAndroid(): Promise<boolean> {
    const vopShown =
      (await this.vopScreenAndroid.isDisplayed().catch(() => false)) ||
      (await this.vopScreenAndroid.isExisting().catch(() => false)) ||
      (await this.vopScreenAndroidAlt.isDisplayed().catch(() => false)) ||
      (await this.vopScreenAndroidAlt.isExisting().catch(() => false))

    if (!vopShown) return false

    const vopConfirmCandidates = [this.vopConfirmBtnAndroid, this.vopConfirmBtnAndroidAlt, this.vopConfirmBtnAndroidByText]
    for (const candidate of vopConfirmCandidates) {
      const shown = (await candidate.isDisplayed().catch(() => false)) || (await candidate.isExisting().catch(() => false))
      if (!shown) continue

      await this.tap(candidate).catch(async () => {
        await candidate.click().catch(() => {})
      })
      await browser.pause(500)
      return true
    }

    return false
  }

  private async confirmCreationIfRequiredAndroid() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const confirmCandidates = [
      this.vopConfirmBtnAndroid,
      this.vopConfirmBtnAndroidAlt,
      this.vopConfirmBtnAndroidByText,
      this.createConfirmBtnAndroidById,
      this.createConfirmBtnAndroidByTextConfirm,
    ]

    const shouldConfirm = await browser.waitUntil(
      async () => {
        await this.throwIfDeviceSecurityBlockedAndroid()
        await this.recoverFromTryAgainSheetAndroid().catch(() => false)

        const otpShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
        if (otpShown) return false

        const detailsStillShown = await this.detailsContinueViewAndroid.isDisplayed().catch(() => false)
        if (!detailsStillShown) {
          const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
          const payShown = Boolean(await this.getDisplayedPayTabAndroid())
          if (homeShown || payShown) return false
        }

        const vopShown =
          (await this.vopScreenAndroid.isDisplayed().catch(() => false)) ||
          (await this.vopScreenAndroid.isExisting().catch(() => false)) ||
          (await this.vopScreenAndroidAlt.isDisplayed().catch(() => false)) ||
          (await this.vopScreenAndroidAlt.isExisting().catch(() => false))
        if (vopShown) return true

        for (const candidate of confirmCandidates) {
          if ((await candidate.isDisplayed().catch(() => false)) || (await candidate.isExisting().catch(() => false))) return true
        }
        return false
      },
      {
        timeout: 12000,
        interval: 400,
      }
    ).catch(() => false)

    if (!shouldConfirm) return

    if (await this.tryCompleteVopAndroid().catch(() => false)) return

    for (const candidate of confirmCandidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (!shown) continue

      await this.tap(candidate).catch(async () => {
        await candidate.click().catch(() => {})
      })
      await browser.pause(500)
      return
    }
  }

  async waitForOtpAndSubmitAndroid(expectedIban?: string) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const otpAppeared = await browser.waitUntil(
      async () => {
        await this.recoverFromTryAgainSheetAndroid().catch(() => false)

        const vopShown =
          (await this.vopScreenAndroid.isDisplayed().catch(() => false)) ||
          (await this.vopScreenAndroidAlt.isDisplayed().catch(() => false))
        if (vopShown) {
          // VOP verification shown — just confirm without OTP to avoid rate limiting from additional API calls
          await this.tryCompleteVopAndroid().catch(() => false)
          return false // Wait for next screen after VOP confirm
        }

        const containerShown = await this.otpContainerAndroid.isDisplayed().catch(() => false)
          || await this.otpContainerAndroid.isExisting().catch(() => false)
        const inputShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
          || await this.otpInputAndroid.isExisting().catch(() => false)
        const phoneLabelShown = await this.otpPhoneViewAndroid.isDisplayed().catch(() => false)
          || await this.otpPhoneViewAndroid.isExisting().catch(() => false)

        if (containerShown || inputShown || phoneLabelShown) return true

        const source = await browser.getPageSource().catch(() => '')
        if (/composeViewOTP|otp_input|otpPhoneView|Mobile Verification|Enter.*code|OTP/i.test(source)) return true

        // Some users can proceed without OTP screen in this flow.
        const detailsStillShown = await this.detailsContinueViewAndroid.isDisplayed().catch(() => false)
        const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
        const payShown = Boolean(await this.getDisplayedPayTabAndroid())
        const newTransferShown = await this.newTransferTitleAndroid.isDisplayed().catch(() => false)

        if (!detailsStillShown && (homeShown || payShown || newTransferShown)) {
          return true
        }

        return false
      },
      {
        timeout: 90000,
        interval: 500,
        timeoutMsg: 'Neither OTP nor next screen appeared (Android)',
      }
    ).catch(() => false)

    if (!otpAppeared) {
      const ibanAlreadySaved = await this.isIbanAlreadySavedErrorAndroid().catch(() => false)
      if (ibanAlreadySaved) {
        console.warn('[AddBeneficiary] IBAN already saved; finishing flow without OTP')
        return
      }

      throw new Error('OTP step did not appear and flow did not move to a known next screen (Android)')
    }

    const otpInputShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
      || await this.otpInputAndroid.isExisting().catch(() => false)
    const otpPhoneLabelShown = await this.otpPhoneViewAndroid.isDisplayed().catch(() => false)
      || await this.otpPhoneViewAndroid.isExisting().catch(() => false)
    if (!otpInputShown && !otpPhoneLabelShown) {
      // Flow may advance without OTP input for some users.
      const detailsStillShown = await this.detailsContinueViewAndroid.isDisplayed().catch(() => false)
      const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
      const payShown = Boolean(await this.getDisplayedPayTabAndroid())
      const newTransferShown = await this.newTransferTitleAndroid.isDisplayed().catch(() => false)

      if (!detailsStillShown && (homeShown || payShown || newTransferShown)) {
        return
      }

      const ibanAlreadySaved = await this.isIbanAlreadySavedErrorAndroid().catch(() => false)
      if (ibanAlreadySaved) {
        console.warn('[AddBeneficiary] IBAN already saved; OTP is not required')
        return
      }

      throw new Error('Flow moved unexpectedly after details confirm: OTP input not shown and no known next screen detected')
    }

    const otpLockedBeforeSubmit = await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)
    if (otpLockedBeforeSubmit) {
      throw new Error('OTP step blocked (Android): Too many attempts. Account is temporarily locked')
    }
    await this.waitForOtpRateLimitOrResendAndroid()

    const otpPhone = this.getConfiguredOtpPhone()
    if (!otpPhone) {
      throw new Error('OTP phone is not configured. Set ADD_BENEFICIARY_OTP_PHONE, OTP_PHONE, or MB_PHONE')
    }

    const otpPhoneShown = await this.otpPhoneViewAndroid.isDisplayed().catch(() => false)
      || await this.otpPhoneViewAndroid.isExisting().catch(() => false)
    if (!otpPhoneShown) {
      throw new Error('OTP phone label is not visible on OTP screen')
    }

    const shownPhoneText = await this.otpPhoneViewAndroid.getText().catch(() => '')
    const shownDigits = shownPhoneText.replace(/\D/g, '')
    const expectedDigits = String(otpPhone).replace(/\D/g, '')
    const countryCode = String(process.env.OTP_COUNTRY_CODE || '356').replace(/\D/g, '')
    const expectedWithCountry = expectedDigits.startsWith(countryCode) ? expectedDigits : `${countryCode}${expectedDigits}`
    const expectedLocal = expectedWithCountry.startsWith(countryCode)
      ? expectedWithCountry.slice(countryCode.length)
      : expectedDigits

    const phoneMatches = Boolean(
      shownDigits && (
        shownDigits === expectedDigits ||
        shownDigits === expectedWithCountry ||
        (expectedLocal ? shownDigits.endsWith(expectedLocal) : false)
      )
    )

    if (!phoneMatches) {
      throw new Error(
        `OTP phone mismatch. Expected ${expectedWithCountry} (or local ${expectedLocal}), but screen shows ${shownPhoneText}`
      )
    }

    await this.otpInputAndroid.waitForExist({ timeout: 15000 })

    const otpFetchDelayMs = Number(process.env.OTP_FETCH_DELAY_MS || 0)
    if (Number.isFinite(otpFetchDelayMs) && otpFetchDelayMs > 0) {
      await browser.pause(Math.floor(otpFetchDelayMs))
    }

    const beneficiaryOtpTimeoutMs = Math.max(
      90000,
      Number(process.env.BENEFICIARY_OTP_TIMEOUT_MS || process.env.OTP_TIMEOUT_MS || 90000)
    )
    const beneficiaryOtpMaxRequests = Number(process.env.BENEFICIARY_OTP_MAX_REQUESTS || 1)

    console.log(
      `[AddBeneficiary][OTP API] Fetching OTP with maxRequests=${beneficiaryOtpMaxRequests}, timeoutMs=${beneficiaryOtpTimeoutMs}`
    )

    const otp = await OtpHelper.getLatestOtp({
      phone: otpPhone,
      timeoutMs: beneficiaryOtpTimeoutMs,
      intervalMs: Number(process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: beneficiaryOtpMaxRequests,
      requestTimeoutMs: Number(
        process.env.BENEFICIARY_OTP_REQUEST_TIMEOUT_MS ||
          process.env.OTP_REQUEST_TIMEOUT_MS ||
          beneficiaryOtpTimeoutMs
      ),
      excludeTokens: [process.env.LAST_LOGIN_OTP || ''],
    })

    const otpLockedBeforeTyping = await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)
    if (otpLockedBeforeTyping) {
      throw new Error('OTP step blocked before typing (Android): Too many attempts. Account is temporarily locked')
    }
    await browser.waitUntil(
      async () => {
        const otpLocked = await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)
        if (otpLocked) {
          throw new Error('OTP step blocked before typing (Android): Too many attempts. Account is temporarily locked')
        }
        return await this.otpInputAndroid.isEnabled().catch(() => false)
      },
      {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'OTP input is not enabled on Android',
      }
    )

    await browser.pause(3000)

    // Type the whole 6-digit code in one call: per-digit typing drops or repeats digits in the
    // Compose OTP field (2.28 got stuck mid-code), and one value auto-submits like a paste.
    const enterOtpDigits = async (_intervalMs: number) => {
      await this.tap(this.otpInputAndroid)
      await browser.pause(300)
      await this.pasteOtpAndroid(this.otpInputAndroid, otp)
    }

    await enterOtpDigits(20)

    const otpGoneOrSuccess = async () => {
      if (!(await this.otpInputAndroid.isDisplayed().catch(() => false))) return true
      if (await this.beneficiaryAddedSuccessAndroidByText.isDisplayed().catch(() => false)) return true
      return false
    }

    // Compose OTP auto-submits on 6th digit. Wait up to 15s — backend on BrowserStack
    // can take >4s to respond, causing a false-negative that triggered an unnecessary retry.
    const autoSubmitted = await browser
      .waitUntil(otpGoneOrSuccess, { timeout: 15000, interval: 300 })
      .catch(() => false)

    if (!autoSubmitted) {
      // Confirm OTP screen is still genuinely visible before retrying.
      // If backend already navigated away, skip retry to avoid tapping a gone element.
      const otpStillOnScreen = await this.otpInputAndroid.isDisplayed().catch(() => false)
      if (otpStillOnScreen) {
        console.warn('[OTP] Auto-submit did not fire — some digits may have dropped.')
        await this.recoverFromTryAgainSheetAndroid().catch(() => {})
        await browser.pause(500)
        console.warn('[OTP] Retrying with 100ms interval.')
        await enterOtpDigits(100)
        // Wait to confirm this retry triggered auto-submit or success appeared.
        await browser
          .waitUntil(otpGoneOrSuccess, { timeout: 15000, interval: 300 })
          .catch(() => {})
      }
    }

    await browser
      .waitUntil(
        async () => {
          const otpStillShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
          if (!otpStillShown) return true

          const submitByIdReady =
            (await this.otpSubmitBtnAndroidById.isDisplayed().catch(() => false)) &&
            (await this.otpSubmitBtnAndroidById.isEnabled().catch(() => false))
          if (submitByIdReady) {
            await this.tap(this.otpSubmitBtnAndroidById).catch(() => {})
            return true
          }

          const submitByTextReady =
            (await this.otpSubmitBtnAndroidByText.isDisplayed().catch(() => false)) &&
            (await this.otpSubmitBtnAndroidByText.isEnabled().catch(() => false))
          if (submitByTextReady) {
            await this.tap(this.otpSubmitBtnAndroidByText).catch(() => {})
            return true
          }

          return false
        },
        { timeout: 30000, interval: 300 }
      )
      .catch(() => {})

    let successPopupSeen = false
    let otpReentryCount = 0
    let lastOtpReentryAt = 0

    await browser.waitUntil(
      async () => {
        // If backend popup appears after OTP submit, keep dismissing it (OK) and continue waiting.
        await this.recoverFromTryAgainSheetAndroid().catch(() => false)
        await this.dismissBlockingAlertAndroid(2000).catch(() => {})

        const otpLocked = await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)
        if (otpLocked) {
          throw new Error('OTP step blocked (Android): Too many attempts. Account is temporarily locked')
        }
        // NOTE: "A code was recently sent" is an informational UI message (resend cooldown).
        // It does NOT mean our OTP submission failed — ignore it here and keep waiting for success.

        const successPopupShown = await this.beneficiaryAddedSuccessAndroidByText.isDisplayed().catch(() => false)
        if (successPopupShown) {
          successPopupSeen = true
          return true
        }

        if (expectedIban) {
          const addedBeneficiaryShown = await this.isAddedBeneficiaryIbanVisibleAndroid(expectedIban)
          if (addedBeneficiaryShown) {
            return true
          }
        }

        // 2.27.0 opens the new beneficiary's details (Pay / Delete) after a successful OTP.
        const beneficiaryDetailsShown = await $('//*[contains(@resource-id,"beneficiaryDetails_screen")]').isDisplayed().catch(() => false)
        if (beneficiaryDetailsShown) {
          console.log('[waitForOtpAndSubmitAndroid] ✅ Success: beneficiary details screen opened')
          return true
        }

        const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
        const payShown = Boolean(await this.getDisplayedPayTabAndroid())
        const newTransferShown = await this.newTransferTitleAndroid.isDisplayed().catch(() => false)

        // Accept stable next screen as success (some variants return to Home instead of showing beneficiary row immediately).
        if (homeShown || payShown || newTransferShown) {
          // When home screen appears, give it extra time to fully render Pay button and tabs
          console.log('[waitForOtpAndSubmitAndroid] Home screen detected, waiting for elements to stabilize...')
          await browser.pause(2000)

          // Re-check that elements are now visible
          const homeRecheckShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
          const payRecheckShown = Boolean(await this.getDisplayedPayTabAndroid())
          const newTransferRecheckShown = await this.newTransferTitleAndroid.isDisplayed().catch(() => false)

          if (homeRecheckShown || payRecheckShown || newTransferRecheckShown) {
            console.log('[waitForOtpAndSubmitAndroid] ✅ Success: home/pay/transfer confirmed after stabilization')
            return true
          }
        }

        // OTP input still visible — digits may have been dropped or backend rejected the code.
        // Re-enter up to 2 more times with at least 8s between attempts.
        const otpStillShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
        if (otpStillShown) {
          const now = Date.now()
          if (otpReentryCount < 2 && now - lastOtpReentryAt > 8000) {
            // The lock message can render a moment after the code is rejected; never re-enter into a locked account.
            await browser.pause(1500)
            if (await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)) {
              throw new Error('OTP step blocked (Android): Too many attempts. Account is temporarily locked')
            }
            otpReentryCount++
            lastOtpReentryAt = now
            console.warn(`[OTP] Input still visible in poll loop — re-entering digits (attempt ${otpReentryCount}/2)`)
            await this.recoverFromTryAgainSheetAndroid().catch(() => {})
            await browser.pause(500)
            await enterOtpDigits(200)
          }
          return false
        }

        // OTP may disappear briefly during transitions; keep waiting for a stable next screen.
        return false
      },
      {
        timeout: 180000,
        interval: 1000,
        timeoutMsg: expectedIban
          ? `OTP step did not complete (Android): success/beneficiary screen with IBAN ${expectedIban} did not appear`
          : 'OTP step did not complete (Android): next screen did not appear',
      }
    )

    if (expectedIban && !successPopupSeen) {
      console.warn('[OTP] Success popup was not observed; continued by IBAN anchor on beneficiary screen')
    }
  }

  private async isIbanAlreadySavedErrorAndroid(): Promise<boolean> {
    if (!browser.isAndroid) return false

    const bySheetText = await this.ibanAlreadySavedErrorAndroidBySheetText.isDisplayed().catch(() => false)
    if (bySheetText) return true

    const byText = await this.ibanAlreadySavedErrorAndroidByText.isDisplayed().catch(() => false)
    if (byText) return true

    const byResId = await this.ibanAlreadySavedErrorAndroidByResId.isDisplayed().catch(() => false)
    if (byResId) return true

    return false
  }

  private async waitForPostDetailsTransitionAndroid() {
    if (!browser.isAndroid) return

    await browser.waitUntil(
      async () => {
        const otpShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
        if (otpShown) return true

        const otpContainerShown = await this.otpContainerAndroid.isDisplayed().catch(() => false)
        if (otpContainerShown) return true

        const vopShown =
          (await this.vopScreenAndroid.isDisplayed().catch(() => false)) ||
          (await this.vopScreenAndroid.isExisting().catch(() => false)) ||
          (await this.vopScreenAndroidAlt.isExisting().catch(() => false))
        if (vopShown) return true

        const createConfirmShown = await this.createConfirmBtnAndroidById.isDisplayed().catch(() => false)
        if (createConfirmShown) return true

        const createConfirmByTextShown = await this.createConfirmBtnAndroidByTextConfirm.isDisplayed().catch(() => false)
        if (createConfirmByTextShown) return true

        const ibanAlreadySaved = await this.isIbanAlreadySavedErrorAndroid().catch(() => false)
        if (ibanAlreadySaved) return true

        const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
        const payShown = Boolean(await this.getDisplayedPayTabAndroid())
        const newTransferShown = await this.newTransferTitleAndroid.isDisplayed().catch(() => false)
        if (homeShown || payShown || newTransferShown) return true

        return false
      },
      {
        timeout: 45000,
        interval: 400,
      }
    ).catch(() => false)
  }

  async continueFromDetailsIOS() {
    if (!browser.isIOS) return

    await this.detailsContinueBtnIOS.waitForExist({ timeout: 15000 })

    // Dismiss keyboard first — on iOS a tap on Continue while the keyboard is open
    // only closes the keyboard without triggering the button.
    const keyboardShown = await browser.isKeyboardShown().catch(() => false)
    if (keyboardShown) {
      await browser.hideKeyboard().catch(() => {})
      await browser.pause(400)
    }

    await this.tap(this.detailsContinueBtnIOS)
    await browser.pause(500)

    // If the button is still on screen, the keyboard dismiss ate the first tap — retry once.
    const stillThere = await this.detailsContinueBtnIOS.isExisting().catch(() => false)
    if (stillThere) {
      await this.tap(this.detailsContinueBtnIOS)
    }
  }

  async confirmReviewBeneficiaryIOS() {
    if (!browser.isIOS) return
    const confirmBtn = $('-ios predicate string:name == "review_button_confirm" OR name == "Confirm" OR label == "Confirm"')
    const confirmText = $('-ios predicate string:name == "Confirm" OR label == "Confirm"')
    const reviewTitle = $('~Review Beneficiary')

    const reviewShown = await reviewTitle.waitForExist({ timeout: 30000 }).catch(() => false)
    if (!reviewShown) return

    // ~Review Beneficiary also appears as a back-nav label on the OTP screen.
    // otpContainerIOS now matches OTP_entry_0 so this check is reliable.
    const alreadyOnOtp = await this.otpContainerIOS.isExisting().catch(() => false)
    if (alreadyOnOtp) return

    await confirmBtn.waitForExist({
      timeout: 30000,
      timeoutMsg: '[AddBeneficiary][iOS] review_button_confirm did not appear on Review Beneficiary screen',
    })

    const tapConfirmCandidates = [
      async () => confirmBtn.click(),
      async () => this.tap(confirmBtn, 3000),
      async () => confirmText.click(),
      async () => {
        const location = await confirmBtn.getLocation()
        const size = await confirmBtn.getSize()
        await browser.performActions([
          {
            type: 'pointer',
            id: 'finger-ios-review-confirm',
            parameters: { pointerType: 'touch' },
            actions: [
              {
                type: 'pointerMove',
                duration: 0,
                x: Math.round(location.x + size.width / 2),
                y: Math.round(location.y + size.height / 2),
              },
              { type: 'pointerDown', button: 0 },
              { type: 'pause', duration: 100 },
              { type: 'pointerUp', button: 0 },
            ],
          },
        ])
        await browser.releaseActions().catch(() => {})
      },
    ]

    for (const tapConfirm of tapConfirmCandidates) {
      await tapConfirm().catch(() => {})
      const movedForward = await browser
        .waitUntil(
          async () => {
            const otpShown = await this.otpContainerIOS.isExisting().catch(() => false)
            if (otpShown) return true

            const stillOnReview = await reviewTitle.isExisting().catch(() => false)
            return !stillOnReview
          },
          { timeout: 5000, interval: 300 },
        )
        .catch(() => false)

      if (movedForward) return
    }

    throw new Error('[AddBeneficiary][iOS] Review Beneficiary Confirm did not advance to OTP/next screen')
  }

  async waitForOtpAndSubmitIOS(expectedIban?: string, opts: { otpGoneIsSuccess?: boolean } = {}) {
    if (!browser.isIOS) return

    // Check OTP first — ~Review Beneficiary also appears as a back-nav label on the OTP screen,
    // so isExisting() on reviewEl would be true even after we've moved forward.
    const alreadyOnOtpBeforeReviewCheck = await this.otpContainerIOS.isExisting().catch(() => false)
    if (!alreadyOnOtpBeforeReviewCheck) {
      const reviewEl = $('~Review Beneficiary')
      const reviewStillShown = await reviewEl.isExisting().catch(() => false)
      if (reviewStillShown) {
        console.warn('[AddBeneficiary][iOS] Review screen still shown before OTP wait — tapping Confirm again')
        await this.confirmReviewBeneficiaryIOS()
      }
    }

    // Use waitForExist — otp_input may have visible=false (XCUITest Compose bug) while
    // still showing on screen. waitForDisplayed would time out in that case.
    await this.otpContainerIOS.waitForExist({
      timeout: 90000,
      timeoutMsg: '[AddBeneficiary][iOS] OTP screen did not appear after submitting beneficiary details',
    })

    const otpPhone = this.getConfiguredOtpPhone()
    if (!otpPhone) throw new Error('OTP phone is not configured. Set ADD_BENEFICIARY_OTP_PHONE, OTP_PHONE, or MB_PHONE')
    await assertIOSOtpPhone(otpPhone)

    const beneficiaryOtpTimeoutMs = Math.max(
      90000,
      Number(process.env.BENEFICIARY_OTP_TIMEOUT_MS || process.env.OTP_TIMEOUT_MS || 90000),
    )

    const otpFetchDelayMs = Number(process.env.OTP_FETCH_DELAY_MS || 0)
    if (Number.isFinite(otpFetchDelayMs) && otpFetchDelayMs > 0) {
      await browser.pause(Math.floor(otpFetchDelayMs))
    }

    console.log('[AddBeneficiary][OTP iOS] Fetching OTP for the verified challenge destination')
    const otp = await OtpHelper.getLatestOtp({
      phone: otpPhone,
      timeoutMs: beneficiaryOtpTimeoutMs,
      intervalMs: Number(process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Number(process.env.BENEFICIARY_OTP_MAX_REQUESTS || 1),
      requestTimeoutMs: Number(
        process.env.BENEFICIARY_OTP_REQUEST_TIMEOUT_MS ||
          process.env.OTP_REQUEST_TIMEOUT_MS ||
          beneficiaryOtpTimeoutMs,
      ),
      excludeTokens: [process.env.LAST_LOGIN_OTP || ''],
    })

    const firstSlot = $('//XCUIElementTypeTextField[@name="OTP_entry_0"]')
    await firstSlot.waitForExist({ timeout: 15000, timeoutMsg: '[AddBeneficiary][iOS] OTP input fields not found' })
    await firstSlot.addValue(otp)
    await waitForIOSOtpOutcome(async () =>
      !(await this.otpContainerIOS.isExisting())
        && (opts.otpGoneIsSuccess || await this.isPostOtpSuccessAnchorIOS(expectedIban)),
    'Add Beneficiary', 90000)
    if (opts.otpGoneIsSuccess) {
      await browser.pause(2000)
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label)="([^"]{2,80})"/g)].map((m) => m[1]))]
      console.log(`[AddBeneficiary][iOS] after OTP: ${texts.join(' | ').slice(0, 600)}`)
    }
  }

  /**
   * One-shot E2E flow to add beneficiary of type "Another person" on Android, starting from Pay tab. Used in addbeneficiary.individual.spec.ts, but can be reused in future tests if needed.
   */
  async addBeneficiaryAnotherPersonAndroid(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    await this.selectSmokeBeneficiaryAndroid(params)
    await this.submitSmokeBeneficiaryDetailsAndroid(params)
    await this.confirmSmokeBeneficiaryAndroid(params)
  }

  async selectSmokeBeneficiaryAndroid(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    await this.startAddBeneficiaryAndroid()
    await this.chooseAnotherPersonAndroid()
    await this.continueFromCountrySelectionAndroid()
  }

  async submitSmokeBeneficiaryDetailsAndroid(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {

    await this.fillBeneficiaryDetailsAndroid(params)
    await this.continueFromDetailsAndroid()
    await this.waitForPostDetailsTransitionAndroid()

    // If the form reappeared (backend rejected submission), retry Continue once
    const formStillShown = await this.detailsContinueViewAndroid.isDisplayed().catch(() => false)
    if (formStillShown) {
      console.warn('[AddBeneficiary] Details form reappeared after Continue — retrying')
      await browser.pause(2000)
      await this.continueFromDetailsAndroid()
      await this.waitForPostDetailsTransitionAndroid()
    }
  }

  async confirmSmokeBeneficiaryAndroid(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {

    // Temporary: extra confirm click disabled to avoid possible double-submit / second OTP request.
    // await this.confirmCreationIfRequiredAndroid()
    await this.waitForOtpAndSubmitAndroid(params.iban)
  }

  /**
   * Android 2.28: adds a EUR payee up to Review Beneficiary and waits for the name check to settle. Returns the result
   * ("Match", "Close Match", "No Match", "Verification is Unavailable" or "") and the screen texts (IBANs masked).
   * Nothing is confirmed: the caller closes the VOP sheet before the SMS code.
   */
  async readVopResultAndroid(params: { name: string; surname: string; iban: string; bic?: string; country?: string }) {
    await this.navigateBeneficiaryToVopAndroid(params)
    let texts: string[] = []
    let result = ''
    await browser.waitUntil(async () => {
      texts = [...new Set([...String(await browser.getPageSource()).matchAll(/(?:text|content-desc)="([^"]{2,160})"/g)]
        .map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')))]
      if (texts.some((l) => /^Verification in progress/i.test(l))) return false
      result = ['Close Match', 'No Match', 'Match', 'Verification is Unavailable'].find((r) => texts.includes(r))
        || (texts.some((l) => /^Name does not match/i.test(l)) ? 'No Match' : '')
      return Boolean(result) || texts.some((l) => /already|own account/i.test(l))
    }, { timeout: 60000, interval: 1000 }).catch(() => {})
    console.log(`[AddBeneficiary][Android] VOP for "${params.name} ${params.surname}": "${result}"; ${texts.slice(0, 24).join(' | ')}`)
    return { result, texts }
  }

  async navigateBeneficiaryToVopAndroid(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    country?: string
  }) {
    if (!browser.isAndroid) return
    await this.startAddBeneficiaryAndroid()
    await this.chooseAnotherPersonAndroid()
    await this.continueFromCountrySelectionAndroid('EUR', params.country)
    await this.fillBeneficiaryDetailsAndroid(params)
    await this.continueFromDetailsAndroid()
    await this.waitForPostDetailsTransitionAndroid()
  }

  /** iOS: Add Beneficiary up to the Verification of Payee screen (shown before Review and OTP; nothing is created). */
  async navigateBeneficiaryToVopIOS(params: { name: string; surname: string; iban: string; bic?: string; country?: string }) {
    if (!browser.isIOS) return
    await this.startAddBeneficiaryIOS()
    await this.chooseAnotherPersonIOS()
    await this.continueFromCountrySelectionIOS(params.country || 'Malta')
    await this.fillBeneficiaryDetailsIOS(params)
    await this.continueFromDetailsIOS()
  }

  async addBeneficiaryAnotherPersonIOS(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    await this.selectSmokeBeneficiaryIOS(params)
    await this.submitSmokeBeneficiaryDetailsIOS(params)
    await this.confirmSmokeBeneficiaryIOS(params)
  }

  async selectSmokeBeneficiaryIOS(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    await this.startAddBeneficiaryIOS()
    await this.chooseAnotherPersonIOS()
    await this.continueFromCountrySelectionIOS()
  }

  async submitSmokeBeneficiaryDetailsIOS(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {

    await this.fillBeneficiaryDetailsIOS(params)
    await this.continueFromDetailsIOS()
    await this.confirmReviewBeneficiaryIOS()
  }

  /* ---------- US / USD beneficiary on iOS (country picker sets US Dollar; address cells take focus on tap) ---------- */

  async openAnotherPersonBeneficiaryIOS() {
    await this.startAddBeneficiaryIOS()
    await this.chooseAnotherPersonIOS()
    await this.countryPickerIOS.waitForExist({ timeout: 15000, timeoutMsg: 'Add Beneficiary country screen did not open (iOS)' })
  }

  async selectUnitedStatesUsdIOS() {
    await this.tap(this.countryPickerIOS)
    await this.countrySearchInputIOS.waitForExist({ timeout: 15000 })
    await this.countrySearchInputIOS.setValue('United States')
    const us = $('-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND (label BEGINSWITH "United States" OR name BEGINSWITH "United States")')
    await us.waitForExist({ timeout: 15000, timeoutMsg: 'United States not listed in the country picker (iOS)' })
    await this.tap(us)
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "United States of America"')
      .waitForExist({ timeout: 10000, timeoutMsg: 'Bank Country did not change to United States of America (iOS)' })
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "US Dollar"')
      .waitForExist({ timeout: 10000, timeoutMsg: 'Currency should switch to US Dollar for a US bank (iOS)' })
    await this.tap(this.countryContinueBtnIOS)
    await $('~addBeneficiary_textInput_account').waitForExist({ timeout: 15000, timeoutMsg: 'US beneficiary details screen did not open (iOS)' })
  }

  private async setUsdDetailIOS(id: string, value: string) {
    const field = $(`~${id}`)
    await field.waitForExist({ timeout: 10000, timeoutMsg: `${id} not found on the US beneficiary details (iOS)` })
    await this.tap(field)
    await field.clearValue().catch(() => {})
    await field.setValue(value)
  }

  async fillUsdBeneficiaryDetailsIOS(params: { name: string; surname: string; account: string; bic: string; bankName: string }) {
    await this.setUsdDetailIOS('addBeneficiary_textInput_name', params.name)
    await this.setUsdDetailIOS('addBeneficiary_textInput_surname', params.surname)
    await this.setUsdDetailIOS('addBeneficiary_textInput_account', params.account)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bic', params.bic)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bankName', params.bankName)
    await browser.hideKeyboard().catch(() => {})
    await this.tap(this.countryContinueBtnIOS)
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Address Line 1"')
      .waitForExist({ timeout: 20000, timeoutMsg: 'US beneficiary address screen did not open after details (iOS)' })
  }

  /**
   * Lead TC5811 (iOS): a non-IBAN country (United States) asks for an account number instead of an IBAN, and
   * Continue only moves on once BIC/SWIFT and Bank Name are filled. Judged by the next screen, not the enabled
   * flag (SwiftUI reports it unreliably). Stops on the address screen; nothing is submitted.
   */
  async verifyNonIbanCountryFieldsIOS(params: { name: string; surname: string; account: string; bic: string; bankName: string }) {
    const iban = $('~addBeneficiary_textInput_iban')
    for (const id of ['addBeneficiary_textInput_account', 'addBeneficiary_textInput_bic', 'addBeneficiary_textInput_bankName']) {
      await $(`~${id}`).waitForExist({ timeout: 10000, timeoutMsg: `TC5811: ${id} missing for a US beneficiary (iOS)` })
    }
    if (await iban.isExisting().catch(() => false)) throw new Error('TC5811: a US beneficiary should not ask for an IBAN (iOS)')
    const addressScreen = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Address Line 1"')
    // The address screen takes several seconds to open, so a refusal is judged over 10 s and must leave the
    // details form in place; a valid form gets 20 s.
    const continueMovesOn = async (timeout: number) => {
      await browser.hideKeyboard().catch(() => {})
      await this.tap(this.countryContinueBtnIOS).catch(() => {})
      return addressScreen.waitForExist({ timeout }).then(() => true).catch(() => false)
    }
    const stillOnDetails = () => $('~addBeneficiary_textInput_account').isExisting().catch(() => false)
    await this.setUsdDetailIOS('addBeneficiary_textInput_name', params.name)
    await this.setUsdDetailIOS('addBeneficiary_textInput_surname', params.surname)
    await this.setUsdDetailIOS('addBeneficiary_textInput_account', params.account)
    if (await continueMovesOn(10000) || !(await stillOnDetails())) throw new Error('TC5811: Continue moved on without BIC/SWIFT and Bank Name (iOS)')
    await this.setUsdDetailIOS('addBeneficiary_textInput_bic', params.bic)
    if (await continueMovesOn(10000) || !(await stillOnDetails())) throw new Error('TC5811: Continue moved on without Bank Name (iOS)')
    await this.setUsdDetailIOS('addBeneficiary_textInput_bankName', params.bankName)
    if (!(await continueMovesOn(20000))) throw new Error('TC5811: Continue did not move on with account, BIC/SWIFT and Bank Name filled (iOS)')
    console.log('[TC5811] US beneficiary: account number instead of IBAN; Continue needs BIC/SWIFT and Bank Name')
  }

  /**
   * Lead TC5376 (iOS 2.26): with an invalid BIC/SWIFT ("BOFA") Continue does not leave the US details form; once a
   * valid BIC is entered it moves on to the address screen. Stops there; nothing is submitted.
   */
  async verifyInvalidBicBlocksUntilCorrectedIOS(params: { name: string; surname: string; account: string; invalidBic: string; validBic: string; bankName: string }) {
    const addressScreen = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Address Line 1"')
    const stillOnDetails = () => $('~addBeneficiary_textInput_account').isExisting().catch(() => false)
    const continueMovesOn = async (timeout: number) => {
      await browser.hideKeyboard().catch(() => {})
      await this.tap(this.countryContinueBtnIOS).catch(() => {})
      return addressScreen.waitForExist({ timeout }).then(() => true).catch(() => false)
    }
    await this.setUsdDetailIOS('addBeneficiary_textInput_name', params.name)
    await this.setUsdDetailIOS('addBeneficiary_textInput_surname', params.surname)
    await this.setUsdDetailIOS('addBeneficiary_textInput_account', params.account)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bic', params.invalidBic)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bankName', params.bankName)
    if (await continueMovesOn(10000) || !(await stillOnDetails())) throw new Error(`TC5376: Continue moved on with the invalid BIC/SWIFT "${params.invalidBic}" (iOS)`)
    const texts = [...String(await browser.getPageSource()).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1])
    console.log(`[TC5376] iOS refused "${params.invalidBic}"; messages: ${texts.filter((t) => /bic|swift|invalid|valid/i.test(t)).join(' | ') || 'none'}`)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bic', params.validBic)
    if (!(await continueMovesOn(20000))) throw new Error(`TC5376: Continue did not move on after correcting the BIC/SWIFT to ${params.validBic} (iOS)`)
    console.log(`[TC5376] iOS moved on to the address screen after correcting the BIC to ${params.validBic}`)
  }

  /**
   * Lead TC5806 (Android): "A Business" leads to a details form with Company Name instead of first/last name,
   * plus IBAN and BIC. Form only; nothing is typed or submitted.
   */
  async verifyBusinessBeneficiaryFieldsAndroid() {
    await this.startAddBeneficiaryAndroid()
    const business = this.byAndroidResId('beneficiaryTypeSelection_card_business')
    await business.waitForExist({ timeout: 15000, timeoutMsg: 'TC5806: no "A Business" beneficiary type (Android)' })
    await this.tap(business)
    const countryContinue = this.byAndroidResId('addBeneficiaryCountrySelection_button_continue')
    await countryContinue.waitForExist({ timeout: 15000, timeoutMsg: 'TC5806: business beneficiary country screen did not open (Android)' })
    await this.tap(countryContinue)
    const company = this.byAndroidResId('addBeneficiaryDetails_input_companyName')
    await company.waitForExist({ timeout: 15000, timeoutMsg: 'TC5806: business beneficiary details have no Company Name (Android)' })
    const personal = $('//*[contains(@resource-id,"addBeneficiaryDetails_input_name") or contains(@resource-id,"addBeneficiaryDetails_input_surname")]')
    if (await personal.isExisting().catch(() => false)) throw new Error('TC5806: business beneficiary still asks for a first/last name (Android)')
    for (const id of ['addBeneficiaryDetails_input_iban', 'addBeneficiaryDetails_input_swift']) {
      if (!(await this.byAndroidResId(id).isExisting().catch(() => false))) throw new Error(`TC5806: ${id} missing on the business form (Android)`)
    }
    console.log('[TC5806] business beneficiary (Android): Company Name, IBAN and BIC; no first/last name')
  }

  /**
   * Lead TC5810: an IBAN country (Malta) asks for an IBAN, not an account number, and moves on to Review Beneficiary
   * with the BIC cleared (the app may fill it from the IBAN) and Bank Name empty. Starts on the filled Malta details
   * form of the validation specs; stops on the review: no OTP, nothing saved.
   */
  async verifyIbanCountryOptionalFields() {
    if (browser.isIOS) {
      await this.ibanInputIOS.waitForExist({ timeout: 20000, timeoutMsg: 'TC5810: no IBAN field for a Malta beneficiary (iOS)' })
      if (await $('~addBeneficiary_textInput_account').isExisting().catch(() => false)) throw new Error('TC5810: a Malta beneficiary should not ask for an account number (iOS)')
      await this.bicInputIOS.clearValue().catch(() => {})
      await $('~addBeneficiary_textInput_bankName').clearValue().catch(() => {})
      await browser.execute('mobile: hideKeyboard', { keys: ['Done', 'done', 'Return', 'return'] }).catch(() => {})
      await this.tap(this.countryContinueBtnIOS)
      const review = $('-ios predicate string:(type == "XCUIElementTypeNavigationBar" AND name == "Review Beneficiary") OR name == "review_button_confirm"')
      await review.waitForExist({ timeout: 25000, timeoutMsg: 'TC5810: Continue did not reach Review Beneficiary without Bank Name (iOS)' })
      if (await this.otpContainerIOS.isExisting().catch(() => false)) throw new Error('TC5810: the form reached OTP (iOS)')
      console.log('[TC5810] Malta beneficiary (iOS): IBAN field, Bank Name left empty, reached Review Beneficiary')
      return
    }
    await this.ibanInputAndroid.waitForExist({ timeout: 20000, timeoutMsg: 'TC5810: no IBAN field for a Malta beneficiary (Android)' })
    if (await $('//*[contains(@resource-id,"addBeneficiaryDetails_input_accountNumber")]').isExisting().catch(() => false)) {
      throw new Error('TC5810: a Malta beneficiary should not ask for an account number (Android)')
    }
    if (!(await $('//*[@text="Bank Name (optional)"]').isExisting().catch(() => false))) throw new Error('TC5810: Bank Name is not marked optional (Android)')
    await $('//*[contains(@resource-id,"addBeneficiaryDetails_input_swift")]//android.widget.EditText | //android.widget.EditText[contains(@resource-id,"addBeneficiaryDetails_input_swift")]').clearValue().catch(() => {})
    await browser.hideKeyboard().catch(() => {})
    await this.continueFromDetailsAndroid()
    const review = $('//*[@text="Review Beneficiary" or contains(@resource-id,"reviewBeneficiary") or contains(@text,"Verification") or contains(@resource-id,"vop")]')
    await review.waitForExist({ timeout: 25000, timeoutMsg: 'TC5810: Continue did not reach Review Beneficiary without Bank Name (Android)' })
    if (await this.otpContainerAndroid.isExisting().catch(() => false)) throw new Error('TC5810: the form reached OTP (Android)')
    console.log('[TC5810] Malta beneficiary (Android): IBAN field, Bank Name optional and empty, reached Review Beneficiary')
  }

  /**
   * TC3303 (Android 2.28): the three beneficiary types each open their own flow. "Another Person" and "A Business" go
   * to the country step and then to a details form with first/last name or Company Name; "In my name" goes to its own
   * screen. Back returns to the type selection each time; nothing is typed or saved.
   */
  async verifyBeneficiaryTypeRoutesAndroid() {
    await this.startAddBeneficiaryAndroid()
    const typeScreen = this.byAndroidResId('beneficiaryTypeSelection_card_anotherPerson')
    const countryContinue = this.byAndroidResId('addBeneficiaryCountrySelection_button_continue')
    const ids = async () => [...new Set([...String(await browser.getPageSource()).matchAll(/resource-id="(?:com\.moneybase\.qa:id\/)?([A-Za-z]+_[A-Za-z_]+)"/g)].map((m) => m[1]))]
    const backToTypes = async (label: string) => {
      for (let i = 0; i < 4 && !(await typeScreen.isDisplayed().catch(() => false)); i += 1) {
        await browser.back()
        await browser.pause(1500)
      }
      await typeScreen.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3303: Back from the ${label} flow did not return to the beneficiary types` })
    }
    const openDetails = async (card: string, label: string) => {
      await typeScreen.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC3303: the beneficiary type selection did not open' })
      const el = this.byAndroidResId(card)
      await el.waitForExist({ timeout: 10000, timeoutMsg: `TC3303: no "${label}" beneficiary type` })
      await this.tap(el)
      await countryContinue.waitForExist({ timeout: 15000, timeoutMsg: `TC3303: "${label}" did not open the country step` })
      await this.tap(countryContinue)
      await this.byAndroidResId('addBeneficiaryDetails_input_iban').waitForExist({ timeout: 15000, timeoutMsg: `TC3303: "${label}" did not reach the details form` })
    }
    await openDetails('beneficiaryTypeSelection_card_anotherPerson', 'Another Person')
    const personName = $('//*[contains(@resource-id,"addBeneficiaryDetails_input_name") or contains(@resource-id,"addBeneficiaryDetails_input_surname")]')
    if (!(await personName.isExisting().catch(() => false))) throw new Error('TC3303: "Another Person" details have no first/last name')
    if (await this.byAndroidResId('addBeneficiaryDetails_input_companyName').isExisting().catch(() => false)) throw new Error('TC3303: "Another Person" details ask for a Company Name')
    await backToTypes('Another Person')
    await openDetails('beneficiaryTypeSelection_card_business', 'A Business')
    await this.byAndroidResId('addBeneficiaryDetails_input_companyName').waitForExist({ timeout: 5000, timeoutMsg: 'TC3303: "A Business" details have no Company Name' })
    if (await personName.isExisting().catch(() => false)) throw new Error('TC3303: "A Business" details ask for a first/last name')
    await backToTypes('A Business')
    const mine = this.byAndroidResId('beneficiaryTypeSelection_card_inMyName')
    await mine.waitForExist({ timeout: 10000, timeoutMsg: 'TC3303: no "In my name" beneficiary type' })
    await this.tap(mine)
    await browser.waitUntil(async () => !(await typeScreen.isDisplayed().catch(() => false)), { timeout: 15000, timeoutMsg: 'TC3303: "In my name" did not open a flow' })
    await browser.pause(1500)
    const mineIds = await ids()
    console.log(`[TC3303] In my name screen: ${mineIds.slice(0, 25).join(', ')}`)
    if (await personName.isExisting().catch(() => false)) throw new Error('TC3303: "In my name" asks for a first/last name like "Another Person"')
    if (await this.byAndroidResId('addBeneficiaryDetails_input_companyName').isExisting().catch(() => false)) throw new Error('TC3303: "In my name" asks for a Company Name like "A Business"')
    await backToTypes('In my name')
  }

  /**
   * Lead TC5374 (Android 2.28): the add-beneficiary country search does not offer an unsupported (sanctioned) country,
   * while a supported one is found by the same search. Nothing is selected or saved.
   */
  /** Lead TC5374 (iOS 2.26): the beneficiary country search finds Germany but offers none of the unsupported countries. */
  async verifyUnsupportedCountryNotOfferedIOS(unsupported = ['Iran', 'North Korea', 'Syria'], supported = 'Germany') {
    await this.openAnotherPersonBeneficiaryIOS()
    await this.tap(this.countryPickerIOS)
    await this.countrySearchInputIOS.waitForExist({ timeout: 15000, timeoutMsg: 'TC5374: the country search did not open (iOS)' })
    const search = async (name: string) => {
      await this.countrySearchInputIOS.clearValue().catch(() => {})
      await this.countrySearchInputIOS.setValue(name)
      await browser.pause(1500)
      return $(`-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND (label == "${name}" OR label BEGINSWITH "${name} ")`).isExisting().catch(() => false)
    }
    if (!(await search(supported))) throw new Error(`TEST_PRECONDITION: the country search does not find ${supported} (iOS)`)
    for (const name of unsupported) {
      if (await search(name)) throw new Error(`TC5374: the beneficiary country list offers the unsupported country ${name} (iOS)`)
    }
    console.log(`[TC5374] iOS: ${supported} found; ${unsupported.join(', ')} not offered`)
    await browser.hideKeyboard().catch(() => {})
  }

  async verifyUnsupportedCountryNotOfferedAndroid(unsupported = ['Iran', 'North Korea', 'Syria'], supported = 'Germany') {
    await this.startAddBeneficiaryAndroid()
    const person = this.byAndroidResId('beneficiaryTypeSelection_card_anotherPerson')
    await person.waitForExist({ timeout: 15000, timeoutMsg: 'TC5374: the beneficiary type selection did not open' })
    await this.tap(person)
    await this.countryPickerAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5374: the country step has no country picker' })
    await this.tap(this.countryPickerAndroid)
    await this.countrySearchInputAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5374: the country search did not open' })
    const search = async (name: string) => {
      await this.countrySearchInputAndroid.clearValue().catch(() => {})
      await this.countrySearchInputAndroid.setValue(name)
      await browser.pause(1500)
      return $(`//android.widget.TextView[@text="${name}" or starts-with(@text,"${name} ")]`).isExisting().catch(() => false)
    }
    if (!(await search(supported))) throw new Error(`TEST_PRECONDITION: the country search does not find ${supported}`)
    for (const name of unsupported) {
      if (await search(name)) throw new Error(`TC5374: the beneficiary country list offers the unsupported country ${name}`)
    }
    console.log(`[TC5374] ${supported} found; ${unsupported.join(', ')} not offered`)
    await browser.hideKeyboard().catch(() => {})
    for (let i = 0; i < 4 && !(await person.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
    }
  }

  /**
   * Lead TC5681 (Android 2.28): the add-beneficiary country list is searchable and a tapped result becomes the selected
   * country on the country step. Nothing is saved; the flow is left with Back.
   */
  private async screenTextsIOS() {
    return [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button|Cell) [^>]*?label="([^"]*)"[^>]*?visible="true"/g)].map((m) => m[1])
  }

  /** Lead TC5681 (iOS 2.26): the beneficiary country search narrows the list, and the picked country shows on the step. */
  async verifyCountrySearchAndSelectIOS(country = 'Germany') {
    await this.openAnotherPersonBeneficiaryIOS()
    await this.tap(this.countryPickerIOS)
    await this.countrySearchInputIOS.waitForExist({ timeout: 15000, timeoutMsg: 'TC5681: the country search did not open (iOS)' })
    await browser.pause(1000)
    const before = (await this.screenTextsIOS()).length
    await this.countrySearchInputIOS.setValue(country.slice(0, 4))
    await browser.pause(1500)
    const filtered = await this.screenTextsIOS()
    console.log(`[TC5681] iOS "${country.slice(0, 4)}" -> ${filtered.slice(0, 15).join(' | ')} (visible before ${before})`)
    const row = $(`-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND label == "${country}"`)
    if (!(await row.isExisting().catch(() => false))) throw new Error(`TC5681: searching "${country.slice(0, 4)}" does not list ${country} (iOS)`)
    if (filtered.length >= before) throw new Error('TC5681: the country search did not narrow the list (iOS)')
    await row.click()
    await browser.waitUntil(async () => {
      const label = `${await this.countryPickerIOS.getAttribute('label').catch(() => '')} ${await this.countryPickerIOS.getAttribute('value').catch(() => '')}`
      return label.includes(country) || (await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${country}" AND visible == 1`).isExisting().catch(() => false))
    }, { timeout: 10000, interval: 500, timeoutMsg: `TC5681: the country step does not show ${country} after selecting it (iOS)` })
    if (await this.countrySearchInputIOS.isExisting().catch(() => false)) throw new Error('TC5681: the country picker stayed open after picking a country (iOS)')
    console.log(`[TC5681] iOS step shows ${country}: ${(await this.screenTextsIOS()).slice(0, 15).join(' | ')}`)
  }

  async verifyCountrySearchAndSelectAndroid(country = 'Germany') {
    await this.startAddBeneficiaryAndroid()
    const person = this.byAndroidResId('beneficiaryTypeSelection_card_anotherPerson')
    await person.waitForExist({ timeout: 15000, timeoutMsg: 'TC5681: the beneficiary type selection did not open' })
    await this.tap(person)
    await this.countryPickerAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5681: the country step has no country picker' })
    await this.tap(this.countryPickerAndroid)
    await this.countrySearchInputAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5681: the country search did not open' })
    const rows = async () => [...String(await browser.getPageSource()).matchAll(/class="android.widget.TextView"[^>]* text="([^"]+)"/g)].map((x) => x[1])
    const before = (await rows()).length
    await this.countrySearchInputAndroid.setValue(country.slice(0, 4))
    await browser.pause(1500)
    const filtered = await rows()
    console.log(`[TC5681] "${country.slice(0, 4)}" -> ${filtered.join(' | ')}`)
    if (!filtered.includes(country)) throw new Error(`TC5681: searching "${country.slice(0, 4)}" does not list ${country}`)
    if (filtered.length >= before) throw new Error('TC5681: the country search did not narrow the list')
    await browser.hideKeyboard().catch(() => {})
    await this.tap($(`//android.widget.TextView[@text="${country}"]`))
    await browser.waitUntil(async () => String(await this.countryPickerAndroid.getText().catch(() => '')).includes(country)
      || (await $(`//*[contains(@resource-id,"addBeneficiaryCountrySelection_picker_country")]//*[@text="${country}"]`).isExisting().catch(() => false)), {
      timeout: 10000, interval: 500, timeoutMsg: `TC5681: the country step does not show ${country} after selecting it`,
    })
    for (let i = 0; i < 4 && !(await person.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
    }
  }

  /**
   * Lead TC5377 (iOS 2.26): a Malta IBAN with a German BIC is not accepted. The BIC field is filled from the IBAN;
   * after replacing it, Continue goes inactive on the same form (iOS shows no message) and OTP never opens.
   */
  async verifyIbanBicCountryMismatchRejectedIOS(foreignBic = 'DEUTDEFFXXX') {
    const bic = $('~addBeneficiary_textInput_bic')
    await bic.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the details form has no BIC field (iOS)' })
    await browser.waitUntil(async () => /^[A-Z]{6}/.test(String(await bic.getAttribute('value').catch(() => ''))), {
      timeout: 10000, interval: 500, timeoutMsg: 'TEST_PRECONDITION: the BIC was not filled from the IBAN (iOS)',
    })
    console.log(`[TC5377] iOS BIC filled from the IBAN: ${await bic.getAttribute('value')}`)
    await bic.click()
    await bic.clearValue()
    await bic.setValue(foreignBic)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(1000)
    const now = String(await bic.getAttribute('value').catch(() => ''))
    if (now !== foreignBic) throw new Error(`TEST_PRECONDITION: the BIC field shows "${now}" instead of ${foreignBic} (iOS)`)
    await this.verifyIbanRefusedByContinueIOS('BIC-mismatch')
  }

  /**
   * Lead TC5377 (Android 2.28): a Malta IBAN with a German BIC is not accepted — Continue is disabled, or tapping it
   * keeps the bank details screen with an error. Starts on the filled validation details form; no OTP is reached.
   */
  async verifyIbanBicCountryMismatchRejectedAndroid(foreignBic = 'DEUTDEFFXXX') {
    const bic = $('//*[contains(@resource-id,"addBeneficiaryDetails_input_swift")]//android.widget.EditText | //android.widget.EditText[contains(@resource-id,"addBeneficiaryDetails_input_swift")]')
    await bic.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the details form has no BIC field' })
    await bic.clearValue()
    await bic.setValue(foreignBic)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(1000)
    const control = this.validationContinue
    const enabled = await control.isEnabled().catch(() => false)
    if (enabled) {
      await control.click()
      await browser.pause(5000)
    }
    const otp = this.otpContainerAndroid
    const review = $('//*[@text="Review Beneficiary" or contains(@resource-id,"reviewBeneficiary")]')
    const texts = [...String(await browser.getPageSource()).matchAll(/ text="([^"]{3,140})"/g)].map((x) => x[1])
    console.log(`[TC5377] Continue ${enabled ? 'tapped' : 'disabled'}; screen: ${texts.slice(0, 20).join(' | ')}`)
    if (await otp.isExisting().catch(() => false)) throw new Error('TC5377: a Malta IBAN with a German BIC reached OTP verification')
    if (await review.isExisting().catch(() => false)) throw new Error('TC5377: a Malta IBAN with a German BIC reached Review Beneficiary')
    if (enabled && !texts.some((t) => /BIC|SWIFT|bank code|does not match|invalid|not valid/i.test(t) && !/^(BIC|BIC\/SWIFT|SWIFT)( \(optional\))?$/i.test(t))) {
      throw new Error('TC5377: Continue with a mismatching BIC showed no error')
    }
    await this.validationField('iban').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC5377: the bank details screen closed' })
  }

  /**
   * TC3339 (Android 2.28): on the beneficiary country/currency step, one tap on a currency row closes the currency
   * picker and applies the currency — there is no Done/Confirm button in the picker. Nothing is saved.
   */
  /** Lead TC5682 / TC3339 (iOS 2.26): one tap on US Dollar picks it and closes the currency picker; no separate confirm. */
  /**
   * Lead TC5807 (iOS 2.26): the country/currency step of Add Beneficiary needs both values. Reads Continue's state with
   * nothing picked, after the country only (when the currency is not filled in by the country) and after both.
   * Nothing is submitted: the flow is left on this step.
   */
  async verifyCountryAndCurrencyRequiredIOS(country = 'Germany') {
    await this.openAnotherPersonBeneficiaryIOS()
    const cont = this.countryContinueBtnIOS
    await cont.waitForExist({ timeout: 10000, timeoutMsg: 'TC5807: the country/currency step has no Continue (iOS)' })
    const enabled = async () => String(await cont.getAttribute('enabled').catch(() => 'false')) === 'true'
    const currencyShown = async () => {
      const c = $('~addBeneficiary_button_currencySelector')
      const text = `${await c.getAttribute('label').catch(() => '')} ${await c.getAttribute('value').catch(() => '')}`
      return /Euro|Dollar|Pound|Franc|Krona|Krone|Zloty|EUR|USD|GBP/.test(text) ? text.trim() : ''
    }
    const countryShown = async () => {
      const c = this.countryPickerIOS
      return `${await c.getAttribute('label').catch(() => '')} ${await c.getAttribute('value').catch(() => '')}`.trim()
    }
    const start = { country: await countryShown(), currency: await currencyShown(), enabled: await enabled() }
    console.log(`[TC5807] iOS start: ${JSON.stringify(start)}; ${(await this.screenTextsIOS()).slice(0, 15).join(' | ')}`)
    const preset = new RegExp(country).test(start.country) || (start.country && !/select|choose|country/i.test(start.country))
    if (start.enabled && !(start.currency && preset)) throw new Error(`TC5807: Continue is active before a country and currency are picked (iOS): ${JSON.stringify(start)}`)
    await this.tap(this.countryPickerIOS)
    await this.countrySearchInputIOS.waitForExist({ timeout: 15000, timeoutMsg: 'TC5807: the country picker did not open (iOS)' })
    await this.countrySearchInputIOS.setValue(country)
    const row = $(`-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND label == "${country}"`)
    await row.waitForExist({ timeout: 10000, timeoutMsg: `TC5807: ${country} is not listed (iOS)` })
    await row.click()
    await browser.pause(1500)
    const afterCountry = { country: await countryShown(), currency: await currencyShown(), enabled: await enabled() }
    console.log(`[TC5807] iOS after ${country}: ${JSON.stringify(afterCountry)}; ${(await this.screenTextsIOS()).slice(0, 15).join(' | ')}`)
    if (!afterCountry.currency && afterCountry.enabled) throw new Error(`TC5807: Continue is active with a country but no currency (iOS): ${JSON.stringify(afterCountry)}`)
    if (!afterCountry.currency) {
      await this.tap($('~addBeneficiary_button_currencySelector'))
      const euro = $('-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND (label == "Euro" OR label BEGINSWITH "Euro")')
      await euro.waitForExist({ timeout: 10000, timeoutMsg: 'TC5807: the currency picker does not list Euro (iOS)' })
      await euro.click()
      await browser.pause(1500)
    }
    const both = { country: await countryShown(), currency: await currencyShown(), enabled: await enabled() }
    console.log(`[TC5807] iOS with both: ${JSON.stringify(both)}`)
    if (!both.enabled) throw new Error(`TC5807: Continue stays inactive with a country and a currency picked (iOS): ${JSON.stringify(both)}`)
    if (start.enabled) console.log('[TC5807] iOS: the step opens with a country and currency already filled in (partial check)')
  }

  /**
   * Lead TC5817 (iOS 2.26): the add-beneficiary SMS code screen counts down, then offers Resend; tapping it starts a new
   * countdown on the same screen. No code is typed, so the beneficiary is never saved; the flow is left with Back.
   */
  async verifyBeneficiaryOtpResendIOS(params: { name: string; surname: string; iban: string; bic: string }) {
    await this.selectSmokeBeneficiaryIOS(params)
    await this.fillBeneficiaryDetailsIOS(params)
    await this.continueFromDetailsIOS()
    await this.confirmReviewBeneficiaryIOS()
    await this.otpContainerIOS.waitForExist({ timeout: 90000, timeoutMsg: 'TC5817: the SMS code screen did not open after Review Beneficiary (iOS)' })
    // Phone numbers on the screen are masked to their last four digits in the log.
    const texts = async () => [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?(?:label|name)="([^"]{2,80})"/g)]
      .map((m) => m[1].replace(/\+[\d ]{6,}(\d{4})$/, '+… $1'))
    const countdown = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH[c] "You can resend" OR label BEGINSWITH[c] "Resend in" OR label CONTAINS[c] "seconds" OR label MATCHES ".*[0-9]:[0-9]{2}.*")')
    const resend = $('-ios predicate string:name == "otp_resendButton" OR (type IN {"XCUIElementTypeButton","XCUIElementTypeStaticText"} AND label BEGINSWITH[c] "Resend" AND NOT (label CONTAINS[c] " in "))')
    const first = (await texts()).filter((t) => !/^OTP_entry/.test(t))
    console.log(`[TC5817] iOS code screen: ${first.slice(0, 25).join(' | ')}`)
    const hadCountdown = await countdown.isExisting().catch(() => false)
    // The resend cooldown runs about a minute.
    await browser.waitUntil(async () => {
      if (!(await resend.isExisting().catch(() => false))) return false
      return String(await resend.getAttribute('enabled').catch(() => 'true')) !== 'false' && !(await countdown.isExisting().catch(() => false))
    }, { timeout: 130000, interval: 2000, timeoutMsg: `TC5817: Resend did not become available on the SMS code screen (iOS); countdown at start=${hadCountdown}` })
    console.log(`[TC5817] iOS resend offered: ${(await texts()).filter((t) => /resend|code|sent/i.test(t)).join(' | ')}`)
    await resend.click()
    const restarted = await countdown.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false)
    const after = await texts()
    console.log(`[TC5817] iOS after Resend: countdown=${restarted}; ${after.filter((t) => !/^OTP_entry/.test(t)).slice(0, 25).join(' | ')}`)
    if (!(await this.otpContainerIOS.isExisting().catch(() => false))) throw new Error('TC5817: Resend left the SMS code screen (iOS)')
    const sentNote = after.some((t) => /sent|new code|resent/i.test(t))
    if (!restarted && !sentNote) throw new Error('TC5817: Resend shows neither a new countdown nor a code-sent message (iOS)')
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "Review Beneficiary"} OR name IN {"Back", "Review Beneficiary"})')
    if (await back.isExisting().catch(() => false)) await back.click()
    await browser.pause(1500)
  }

  /**
   * Lead TC5816 (iOS 2.26): one wrong SMS code on the add-beneficiary code screen is refused with an error and the code
   * screen stays open; the beneficiary is not saved. Exactly one wrong attempt is made (never more, to avoid a lock),
   * then the flow is left with Back.
   */
  async verifyBeneficiaryWrongOtpIOS(params: { name: string; surname: string; iban: string; bic: string }, wrong = '111111') {
    await this.selectSmokeBeneficiaryIOS(params)
    await this.fillBeneficiaryDetailsIOS(params)
    await this.continueFromDetailsIOS()
    await this.confirmReviewBeneficiaryIOS()
    await this.otpContainerIOS.waitForExist({ timeout: 90000, timeoutMsg: 'TC5816: the SMS code screen did not open after Review Beneficiary (iOS)' })
    const texts = async () => [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?(?:label|name)="([^"]{2,120})"/g)]
      .map((m) => m[1].replace(/\+[\d ]{6,}(\d{4})$/, '+… $1')).filter((t) => !/^OTP_entry/.test(t))
    const before = new Set(await texts())
    const first = $('//XCUIElementTypeTextField[@name="OTP_entry_0"]')
    await first.waitForExist({ timeout: 15000, timeoutMsg: 'TC5816: the code input fields are missing (iOS)' })
    await first.addValue(wrong)
    let error = ''
    await browser.waitUntil(async () => {
      const now = await texts()
      error = now.find((t) => !before.has(t) && /invalid|incorrect|wrong|not valid|try again|expired|attempt/i.test(t)) || ''
      return Boolean(error)
    }, { timeout: 20000, interval: 800 }).catch(() => {})
    const alert = await browser.getAlertText().catch(() => '')
    const added = (await texts()).filter((t) => !before.has(t))
    console.log(`[TC5816] iOS after one wrong code: error="${error}" alert="${alert}"; new: ${added.slice(0, 15).join(' | ')}`)
    if (alert) await browser.acceptAlert().catch(() => {})
    const stillOnCode = await this.otpContainerIOS.isExisting().catch(() => false)
    const ok = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Try again", "Close"}')
    if (!stillOnCode && (await ok.isExisting().catch(() => false))) await ok.click()
    const success = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "beneficiary added" OR label CONTAINS[c] "successfully added")')
    if (await success.isExisting().catch(() => false)) throw new Error('TC5816: a wrong SMS code saved the beneficiary (iOS)')
    if (!error && !/invalid|incorrect|wrong|try again/i.test(alert)) throw new Error(`TC5816: a wrong SMS code shows no error (iOS); new labels: ${added.slice(0, 12).join(' | ')}`)
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "Review Beneficiary"} OR name IN {"Back", "Review Beneficiary"})')
    if (await back.isExisting().catch(() => false)) await back.click()
    await browser.pause(1500)
  }

  async verifyCurrencyPickerSingleTapIOS() {
    await this.openAnotherPersonBeneficiaryIOS()
    const picker = $('~addBeneficiary_button_currencySelector')
    await picker.waitForExist({ timeout: 15000, timeoutMsg: 'TC3339: the country/currency step has no currency picker (iOS)' })
    await this.tap(picker)
    const usd = $('-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND (label == "US Dollar" OR label == "USD" OR label BEGINSWITH "US Dollar")')
    const search = this.countrySearchInputIOS
    if (!(await usd.waitForExist({ timeout: 8000 }).then(() => true).catch(() => false)) && (await search.isExisting().catch(() => false))) {
      await search.setValue('US Dollar')
      await browser.pause(1500)
    }
    await usd.waitForExist({ timeout: 10000, timeoutMsg: 'TC3339: the currency picker did not list US Dollar (iOS)' })
    console.log(`[TC3339] iOS currency picker: ${(await this.screenTextsIOS()).slice(0, 20).join(' | ')}`)
    const confirm = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Done", "Confirm", "Apply", "Select", "OK"}')
    if (await confirm.isExisting().catch(() => false)) throw new Error('TC3339: the currency picker has a separate confirm button (iOS)')
    await usd.click()
    await browser.waitUntil(async () => !(await search.isExisting().catch(() => false)) && (await $('~addBeneficiary_button_continue').isExisting().catch(() => false)), {
      timeout: 5000, interval: 300, timeoutMsg: 'TC3339: one tap on US Dollar did not close the currency picker (iOS)',
    })
    if (await confirm.isExisting().catch(() => false)) throw new Error('TC3339: a confirm button appeared after tapping a currency (iOS)')
    const texts = await this.screenTextsIOS()
    console.log(`[TC3339] iOS step after the tap: ${texts.slice(0, 15).join(' | ')}`)
    if (!texts.some((t) => /US Dollar|USD/.test(t))) throw new Error('TC3339: the picked currency (US Dollar) is not shown on the country/currency step (iOS)')
  }

  async verifyCurrencyPickerSingleTapAndroid() {
    await this.startAddBeneficiaryAndroid()
    const person = this.byAndroidResId('beneficiaryTypeSelection_card_anotherPerson')
    await person.waitForExist({ timeout: 15000, timeoutMsg: 'TC3339: the beneficiary type selection did not open' })
    await this.tap(person)
    await this.currencyPickerAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC3339: the country/currency step has no currency picker' })
    await this.tap(this.currencyPickerAndroid)
    await this.usdOptionAndroid.waitForExist({ timeout: 10000, timeoutMsg: 'TC3339: the currency picker did not list US Dollar' })
    const confirm = $('//*[@text="Done" or @text="Confirm" or @text="Apply" or @text="Select" or @text="OK" or @content-desc="Done" or @content-desc="Confirm"]')
    if (await confirm.isExisting().catch(() => false)) throw new Error('TC3339: the currency picker has a separate confirm button')
    const others = $('//*[@text="Euro" or @content-desc="Euro" or @text="British Pound" or @text="Pound Sterling"]')
    await this.tap(this.usdOptionAndroid)
    await browser.waitUntil(async () => !(await others.isDisplayed().catch(() => false)) || !(await this.usdOptionAndroid.isDisplayed().catch(() => false)) || (await this.countryContinueBtnAndroid.isDisplayed().catch(() => false)), {
      timeout: 5000, timeoutMsg: 'TC3339: one tap on US Dollar did not close the currency picker',
    })
    await browser.pause(800)
    if (await confirm.isExisting().catch(() => false)) throw new Error('TC3339: a confirm button appeared after tapping a currency')
    await this.countryContinueBtnAndroid.waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3339: the country/currency step did not come back after picking a currency' })
    const shown = await this.currencyPickerAndroid.$('.//*[@text="US Dollar" or contains(@text,"USD")]').isExisting().catch(() => false)
      || String(await this.currencyPickerAndroid.getText().catch(() => '')).match(/US Dollar|USD/) !== null
      || (await $('//*[contains(@resource-id,"addBeneficiaryCountrySelection")]//*[@text="US Dollar" or contains(@text,"USD")]').isExisting().catch(() => false))
    if (!shown) throw new Error('TC3339: the picked currency (US Dollar) is not shown on the country/currency step')
    for (let i = 0; i < 3 && !(await person.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
    }
  }

  /** TC3303 on iOS 2.26: same routes as Android, with the iOS addBeneficiary_* ids and the navigation-bar Back. */
  async verifyBeneficiaryTypeRoutesIOS() {
    await this.startAddBeneficiaryIOS()
    const person = $('~beneficiaryTypeSelection_button_anotherPerson')
    const business = $('-ios predicate string:name == "beneficiaryTypeSelection_button_business" OR (type == "XCUIElementTypeStaticText" AND label == "A Business")')
    const mine = $('-ios predicate string:name == "beneficiaryTypeSelection_button_inMyName" OR (type == "XCUIElementTypeStaticText" AND label BEGINSWITH[c] "In my name")')
    const field = (id: string) => $(`~addBeneficiary_textInput_${id}`)
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "BackButton" OR name == "Back" OR label == "Back" OR name ENDSWITH "_button_back")')
    const backToTypes = async (label: string) => {
      for (let i = 0; i < 4 && !(await person.isDisplayed().catch(() => false)); i += 1) {
        const navBack = (await back.isExisting().catch(() => false)) ? back : $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]')
        await navBack.click().catch(() => {})
        await browser.pause(1500)
      }
      await person.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3303: Back from the ${label} flow did not return to the beneficiary types (iOS)` })
    }
    const openDetails = async (type: ReturnType<typeof $>, label: string) => {
      await person.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC3303: the beneficiary type selection did not open (iOS)' })
      await type.waitForExist({ timeout: 10000, timeoutMsg: `TC3303: no "${label}" beneficiary type (iOS)` })
      await this.tap(type)
      await this.countryContinueBtnIOS.waitForExist({ timeout: 15000, timeoutMsg: `TC3303: "${label}" did not open the country step (iOS)` })
      await this.tap(this.countryContinueBtnIOS)
      await field('iban').waitForExist({ timeout: 15000, timeoutMsg: `TC3303: "${label}" did not reach the details form (iOS)` })
    }
    await openDetails(person, 'Another Person')
    if (!(await field('name').isExisting().catch(() => false))) throw new Error('TC3303: "Another Person" details have no first name (iOS)')
    if (await field('companyName').isExisting().catch(() => false)) throw new Error('TC3303: "Another Person" details ask for a Company Name (iOS)')
    await backToTypes('Another Person')
    await openDetails(business, 'A Business')
    await field('companyName').waitForExist({ timeout: 5000, timeoutMsg: 'TC3303: "A Business" details have no Company Name (iOS)' })
    if (await field('name').isExisting().catch(() => false)) throw new Error('TC3303: "A Business" details ask for a first name (iOS)')
    await backToTypes('A Business')
    await mine.waitForExist({ timeout: 10000, timeoutMsg: 'TC3303: no "In my name" beneficiary type (iOS)' })
    await this.tap(mine)
    await browser.waitUntil(async () => !(await person.isDisplayed().catch(() => false)), { timeout: 15000, timeoutMsg: 'TC3303: "In my name" did not open a flow (iOS)' })
    if (await this.countryContinueBtnIOS.isExisting().catch(() => false)) {
      await this.tap(this.countryContinueBtnIOS)
      await field('iban').waitForExist({ timeout: 15000 }).catch(() => {})
    }
    const labels = [...String(await browser.getPageSource()).matchAll(/name="([A-Za-z]+_[A-Za-z_]+)"/g)].map((x) => x[1])
    console.log(`[TC3303] In my name (iOS): ${[...new Set(labels)].slice(0, 20).join(', ')}`)
    // iOS 2.26 reuses the person form for "In my name" but fills the holder's own name in; "Another Person" starts empty.
    if (await field('companyName').isExisting().catch(() => false)) throw new Error('TC3303: "In my name" asks for a Company Name like "A Business" (iOS)')
    if (await field('name').isExisting().catch(() => false)) {
      const own = `${await field('name').getAttribute('value').catch(() => '')} ${await field('surname').getAttribute('value').catch(() => '')}`.trim()
      console.log(`[TC3303] In my name (iOS) name fields: "${own}"`)
      if (!own || /^(first name|name|last name|surname)(\s+(last name|surname))?$/i.test(own)) throw new Error('TC3303: "In my name" shows an empty person form like "Another Person" instead of the holder\'s own name (iOS)')
    }
    await backToTypes('In my name')
  }

  /**
   * Lead TC5873 (iOS 2.26): a business beneficiary ("A Business") is named by its company: with Company Name, IBAN and
   * BIC filled, the friendly name field (if shown) is logged, and Review Beneficiary shows the company name as the
   * beneficiary name. Left with Back before the SMS code; nothing is saved.
   */
  async verifyBusinessBeneficiaryCompanyNameIOS(params: { company: string; country: string; iban: string; bic: string }) {
    await this.startAddBeneficiaryIOS()
    const business = $('-ios predicate string:name == "beneficiaryTypeSelection_button_business" OR (type == "XCUIElementTypeStaticText" AND label == "A Business")')
    await business.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: no "A Business" beneficiary type (iOS)' })
    await this.tap(business)
    await this.continueFromCountrySelectionIOS(params.country)
    const company = $('~addBeneficiary_textInput_companyName')
    await company.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: business beneficiary details have no Company Name (iOS)' })
    await this.type(company, params.company)
    await this.type(this.ibanInputIOS, params.iban)
    await this.setBicIOS(params.bic)
    const friendly = this.friendNameInputIOS
    const friendlyShown = await friendly.isExisting().catch(() => false)
    const friendlyValue = friendlyShown ? String(await friendly.getAttribute('value').catch(() => '') || '') : ''
    console.log(`[TC5873] iOS business details: friendly name field ${friendlyShown ? `"${friendlyValue}"` : 'not shown'}`)
    await this.continueFromDetailsIOS()
    await $('~Review Beneficiary').waitForExist({ timeout: 30000, timeoutMsg: 'TC5873: the business beneficiary did not reach Review Beneficiary (iOS)' })
    await browser.pause(1500)
    const src = String(await browser.getPageSource().catch(() => ''))
    const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,120})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5873] iOS review: ${labels.slice(0, 22).join(' | ')}`)
    const nameAt = labels.indexOf('Name')
    const shownName = nameAt >= 0 ? labels[nameAt + 1] ?? '' : ''
    if (shownName !== params.company && !labels.includes(params.company)) {
      throw new Error(`TC5873: Review Beneficiary does not name the business by its company "${params.company}" (shows "${shownName}") (iOS)`)
    }
    await this.backOutToHomeIOS()
  }

  /**
   * Lead TC5875 (iOS 2.26): an IBAN beneficiary from a country outside SEPA (published Turkish example IBAN) is
   * handled as SWIFT: after the details (with Bank Name) the flow asks for the beneficiary's address, which a SEPA
   * country (Germany, TC5870) skips, and then reaches Review Beneficiary. Left with Back before the SMS code; nothing
   * is saved. The review texts are logged.
   */
  async verifyNonSepaIbanUsesSwiftIOS(params: { country: string; iban: string; bic: string; name: string; surname: string; bankName: string }) {
    await this.startAddBeneficiaryIOS()
    await this.chooseAnotherPersonIOS()
    await this.continueFromCountrySelectionIOS(params.country)
    await this.fillBeneficiaryDetailsIOS({ name: params.name, surname: params.surname, iban: params.iban, bic: params.bic })
    const bankName = $('~addBeneficiary_textInput_bankName')
    await bankName.waitForExist({ timeout: 10000, timeoutMsg: `TC5875: the ${params.country} beneficiary details ask for no Bank Name (iOS)` })
    await this.setUsdDetailIOS('addBeneficiary_textInput_bankName', params.bankName)
    await this.continueFromDetailsIOS()
    const address = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Address Line 1"')
    const review = $('~Review Beneficiary')
    await browser.waitUntil(async () => (await address.isExisting().catch(() => false)) || (await review.isExisting().catch(() => false)), {
      timeout: 25000, interval: 700, timeoutMsg: `TC5875: the ${params.country} IBAN beneficiary reached neither the address step nor Review (iOS)`,
    })
    if (await review.isExisting().catch(() => false)) throw new Error(`TC5875: the ${params.country} IBAN beneficiary skipped the SWIFT address step like a SEPA one (iOS)`)
    await this.fillUsdBeneficiaryAddressIOS({ addressLine1: 'Istiklal Caddesi 1', city: 'Istanbul', postCode: '34433' })
    await review.waitForExist({ timeout: 30000, timeoutMsg: `TC5875: the ${params.country} IBAN beneficiary did not reach Review Beneficiary after the address (iOS)` })
    await browser.pause(1500)
    const labels = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,120})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5875] iOS ${params.country} review: ${labels.slice(0, 26).join(' | ')}`)
    if (await this.otpContainerIOS.isExisting().catch(() => false)) throw new Error('TC5875: Review was skipped straight to the SMS code (iOS)')
    await this.backOutToHomeIOS()
  }

  /** Lead TC5806 (iOS): "A Business" → Company Name, IBAN and BIC; no first/last name. Form only. */
  async verifyBusinessBeneficiaryFieldsIOS() {
    await this.startAddBeneficiaryIOS()
    const business = $('-ios predicate string:name == "beneficiaryTypeSelection_button_business" OR (type == "XCUIElementTypeStaticText" AND label == "A Business")')
    await business.waitForExist({ timeout: 15000, timeoutMsg: 'TC5806: no "A Business" beneficiary type (iOS)' })
    await this.tap(business)
    await this.countryContinueBtnIOS.waitForExist({ timeout: 15000, timeoutMsg: 'TC5806: business beneficiary country screen did not open (iOS)' })
    await this.tap(this.countryContinueBtnIOS)
    await $('~addBeneficiary_textInput_companyName').waitForExist({ timeout: 15000, timeoutMsg: 'TC5806: business beneficiary details have no Company Name (iOS)' })
    for (const id of ['addBeneficiary_textInput_name', 'addBeneficiary_textInput_surname']) {
      if (await $(`~${id}`).isExisting().catch(() => false)) throw new Error(`TC5806: business beneficiary still shows ${id} (iOS)`)
    }
    for (const id of ['addBeneficiary_textInput_iban', 'addBeneficiary_textInput_bic']) {
      if (!(await $(`~${id}`).isExisting().catch(() => false))) throw new Error(`TC5806: ${id} missing on the business form (iOS)`)
    }
    console.log('[TC5806] business beneficiary (iOS): Company Name, IBAN and BIC; no first/last name')
  }

  /** Lead TC5811 (Android): same checks as iOS, judged by the address screen opening. Nothing is submitted. */
  /**
   * Lead TC5874: Back from the bank details screen returns to the country and currency screen with the chosen
   * country (United States of America) and currency (US Dollar) kept. Nothing is filled or submitted.
   */
  async verifyBackFromDetailsKeepsCountryAndCurrency() {
    const usText = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "United States of America"')
      : $('//*[@text="United States of America" or @content-desc="United States of America"]')
    const usdText = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "US Dollar"')
      : $('//*[@text="US Dollar" or @content-desc="US Dollar" or @text="USD"]')
    if (browser.isIOS) {
      await this.openAnotherPersonBeneficiaryIOS()
      await this.selectUnitedStatesUsdIOS()
      // The back button is the navigation bar's first button (labelled "Add Beneficiary").
      const back = $('-ios class chain:**/XCUIElementTypeNavigationBar/XCUIElementTypeButton[1]')
      await back.waitForExist({ timeout: 10000, timeoutMsg: 'TC5874: no back button on the bank details screen (iOS)' })
      await this.tap(back)
      await this.countryPickerIOS.waitForExist({ timeout: 15000, timeoutMsg: 'TC5874: Back did not return to the country and currency screen (iOS)' })
    } else {
      await this.openPayTabForBeneficiaryAndroid()
      await this.tapNewTransferOrAddAndroid()
      await this.tapAddBeneficiaryBtnAndroid()
      await this.chooseAnotherPersonAndroid()
      await this.selectCountryForBeneficiaryAndroid('USD')
      await this.selectCurrencyForBeneficiaryAndroid('USD')
      await this.accountNumberInputAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5874: the US bank details screen did not open (Android)' })
      await browser.hideKeyboard().catch(() => {})
      const back = $('//*[@content-desc="Back" or @content-desc="Navigate up" or contains(@resource-id,"button_back")]')
      if (await back.isDisplayed().catch(() => false)) await this.tap(back)
      else await browser.back()
      await this.countryPickerAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5874: Back did not return to the country and currency screen (Android)' })
    }
    await usText.waitForExist({ timeout: 10000, timeoutMsg: 'TC5874: the chosen country United States of America was not kept' })
    await usdText.waitForExist({ timeout: 10000, timeoutMsg: 'TC5874: the chosen currency US Dollar was not kept' })
    console.log('[TC5874] Back from bank details kept United States of America / US Dollar')
  }

  /**
   * Lead TC5807: the country and currency screen needs both a country and a currency before Continue moves on.
   * Judged by whether Continue leads to the bank details screen. Nothing is filled or submitted.
   */
  async verifyCountryAndCurrencyRequired() {
    // iOS only: Android 2.28 preselects Malta / EUR, so Continue legitimately moves on there.
    await this.openAnotherPersonBeneficiaryIOS()
    const details = $('~addBeneficiary_textInput_name')
    await this.tap(this.countryContinueBtnIOS).catch(() => {})
    const moved = await details.waitForExist({ timeout: 6000 }).then(() => true).catch(() => false)
    const src = String(await browser.getPageSource())
    console.log(`[TC5807] iOS: Continue with nothing chosen moved on=${moved}; country shown: ${/United|Malta|Germany/.test(src)}`)
    if (moved) throw new Error('TC5807: Continue moved on without a country and currency (iOS)')
  }

  /** Lead TC5808: the Add Beneficiary country picker search lists the matching countries only. */
  async verifyBeneficiaryCountryPickerSearch() {
    if (browser.isIOS) {
      await this.openAnotherPersonBeneficiaryIOS()
      await this.tap(this.countryPickerIOS)
      await this.countrySearchInputIOS.waitForExist({ timeout: 15000 })
      await this.countrySearchInputIOS.setValue('Germ')
    } else {
      await this.openPayTabForBeneficiaryAndroid()
      await this.tapNewTransferOrAddAndroid()
      await this.tapAddBeneficiaryBtnAndroid()
      await this.chooseAnotherPersonAndroid()
      await this.countryPickerAndroid.waitForExist({ timeout: 15000 })
      await this.tap(this.countryPickerAndroid)
      await this.countrySearchInputAndroid.waitForExist({ timeout: 15000 })
      await this.type(this.countrySearchInputAndroid, 'Germ')
    }
    await browser.pause(1500)
    const country = (name: string) => browser.isIOS
      ? $(`-ios predicate string:type IN {"XCUIElementTypeStaticText","XCUIElementTypeCell","XCUIElementTypeButton"} AND (label == "${name}" OR name == "${name}")`)
      : $(`//android.widget.TextView[@text="${name}"]`)
    await country('Germany').waitForExist({ timeout: 10000, timeoutMsg: 'TC5808: searching "Germ" should list Germany' })
    for (const other of ['Malta', 'France', 'Italy']) {
      if (await country(other).isDisplayed().catch(() => false)) throw new Error(`TC5808: searching "Germ" should not list ${other}`)
    }
    console.log('[TC5808] country search "Germ" lists Germany and hides other countries')
  }

  async verifyNonIbanCountryFieldsAndroid(params: { name: string; surname: string; account: string; bic: string; bankName: string }) {
    await this.openPayTabForBeneficiaryAndroid()
    await this.tapNewTransferOrAddAndroid()
    await this.tapAddBeneficiaryBtnAndroid()
    await this.chooseAnotherPersonAndroid()
    await this.selectCountryForBeneficiaryAndroid('USD')
    await this.selectCurrencyForBeneficiaryAndroid('USD')
    await this.accountNumberInputAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'TC5811: no account number field for a US beneficiary (Android)' })
    const ibanField = $('//*[contains(@resource-id,"addBeneficiaryDetails_input_iban")] | //android.widget.TextView[@text="IBAN"]')
    if (await ibanField.isExisting().catch(() => false)) throw new Error('TC5811: a US beneficiary should not ask for an IBAN (Android)')
    const addressScreen = $('//*[@text="Address Line 1"]')
    const continueMovesOn = async (timeout: number) => {
      await browser.hideKeyboard().catch(() => {})
      await this.tap(this.detailsContinueBtnAndroid).catch(() => {})
      return addressScreen.waitForExist({ timeout }).then(() => true).catch(() => false)
    }
    const stillOnDetails = () => this.accountNumberInputAndroid.isExisting().catch(() => false)
    await this.enterBeneficiaryNameUSAndroid(params.name, params.surname)
    await this.enterBeneficiaryAccountNumberUSAndroid(params.account)
    if (await continueMovesOn(10000) || !(await stillOnDetails())) throw new Error('TC5811: Continue moved on without BIC/SWIFT and Bank Name (Android)')
    await this.enterBeneficiaryBicUSAndroid(params.bic)
    if (await continueMovesOn(10000) || !(await stillOnDetails())) throw new Error('TC5811: Continue moved on without Bank Name (Android)')
    await this.enterBeneficiaryBankNameUSAndroid(params.bankName)
    if (!(await continueMovesOn(20000))) throw new Error('TC5811: Continue did not move on with account, BIC/SWIFT and Bank Name filled (Android)')
    console.log('[TC5811] US beneficiary (Android): account number instead of IBAN; Continue needs BIC/SWIFT and Bank Name')
  }

  /** The address rows show their label until tapped; the text field appears in the row once it has focus. */
  private async setAddressRowIOS(label: string, value: string) {
    const row = `//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@name="${label}"]]`
    await this.tap($(`${row}//XCUIElementTypeStaticText[@name="${label}"]`))
    await browser.pause(500)
    const field = $(`(${row}//XCUIElementTypeTextField | ${row}/following-sibling::XCUIElementTypeCell[1]//XCUIElementTypeTextField)[1]`)
    if (await field.isExisting().catch(() => false)) await field.setValue(value)
    else await browser.keys(value.split(''))
    await browser.pause(300)
  }

  /**
   * Lead TC5380 (iOS 2.26): on the US beneficiary address screen, each address field keeps at most a fixed number of
   * characters: a 120-character entry is cut short. Logs the length each field kept; nothing is submitted.
   */
  async verifyAddressFieldLimitsIOS(rows = ['Address Line 1', 'Address Line 2', 'City', 'Post Code']) {
    const long = 'A'.repeat(120)
    const kept: string[] = []
    const overLimit: string[] = []
    for (const label of rows) {
      const row = `//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@name="${label}"]]`
      const caption = $(`${row}//XCUIElementTypeStaticText[@name="${label}"]`)
      if (!(await caption.isExisting().catch(() => false))) { kept.push(`${label}: not shown`); continue }
      await this.tap(caption)
      await browser.pause(500)
      const field = $(`(${row}//XCUIElementTypeTextField | ${row}/following-sibling::XCUIElementTypeCell[1]//XCUIElementTypeTextField)[1]`)
      if (!(await field.isExisting().catch(() => false))) { kept.push(`${label}: no field`); continue }
      await field.addValue(long)
      await browser.pause(400)
      const value = String(await field.getAttribute('value').catch(() => '') || '')
      const length = value.replace(/[^A]/g, '').length
      kept.push(`${label}: ${length}`)
      if (length >= long.length) overLimit.push(label)
    }
    await browser.hideKeyboard().catch(() => {})
    console.log(`[TC5380] iOS address field lengths kept from 120 characters: ${kept.join(', ')}`)
    if (!kept.some((k) => /: \d+$/.test(k))) throw new Error(`TEST_PRECONDITION: TC5380: no address field could be typed into (iOS): ${kept.join(', ')}`)
    if (overLimit.length) throw new Error(`TC5380: address fields accept 120 characters with no limit (iOS): ${overLimit.join(', ')}`)
  }

  async fillUsdBeneficiaryAddressIOS(address: { addressLine1: string; city: string; postCode: string }) {
    await this.setAddressRowIOS('Address Line 1', address.addressLine1)
    await this.setAddressRowIOS('City', address.city)
    await this.setAddressRowIOS('Post Code', address.postCode)
    await browser.hideKeyboard().catch(() => {})
    const cont = $('(//XCUIElementTypeButton[@name="addBeneficiary_button_continue"] | //XCUIElementTypeStaticText[@label="Continue"])[1]')
    await this.tap(cont)
  }

  /**
   * Lead TC5848 (iOS 2.26): a US (SWIFT) beneficiary with an account number takes the address step, and Review
   * Beneficiary lists the account, BIC, bank and the entered address. Left with Back before the SMS code; nothing saved.
   * Call after fillUsdBeneficiaryDetailsIOS (on the address step).
   */
  async verifySwiftBeneficiaryAddressOnReviewIOS(address = { addressLine1: '270 Park Avenue', city: 'New York', postCode: '10017' }) {
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Address Line 1"')
      .waitForExist({ timeout: 25000, timeoutMsg: 'TC5848: the US beneficiary did not reach the address step (iOS)' })
    await this.fillUsdBeneficiaryAddressIOS(address)
    const review = $('~Review Beneficiary')
    await review.waitForExist({ timeout: 30000, timeoutMsg: 'TC5848: the SWIFT beneficiary did not reach Review Beneficiary after the address (iOS)' })
    await browser.pause(1500)
    const labels = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,120})"/g)].map((m) => m[1])
    console.log(`[TC5848] iOS SWIFT review: ${labels.slice(0, 26).join(' | ')}`)
    if (await this.otpContainerIOS.isExisting().catch(() => false)) throw new Error('TC5848: Review was skipped straight to the SMS code (iOS)')
    const addressLine = labels.find((l) => l.includes(address.addressLine1)) ?? ''
    if (!addressLine.includes(address.city) || !addressLine.includes(address.postCode)) throw new Error(`TC5848: Review Beneficiary does not show the entered address (got "${addressLine}") (iOS)`)
    if (!labels.includes('CHASUS33')) throw new Error('TC5848: Review Beneficiary does not show the BIC/SWIFT (iOS)')
    await this.backOutToHomeIOS()
  }

  async confirmSmokeBeneficiaryIOS(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    await this.waitForOtpAndSubmitIOS(params.iban)
  }

  async addBeneficiaryAnotherPerson(params: {
    name: string
    surname: string
    iban: string
    bic?: string
    friendName?: string
  }) {
    if (browser.isAndroid) {
      await this.addBeneficiaryAnotherPersonAndroid(params)
      return
    }

    if (browser.isIOS) {
      await this.addBeneficiaryAnotherPersonIOS(params)
      return
    }

    throw new Error('Unsupported platform for addBeneficiaryAnotherPerson')
  }

  async addBeneficiaryAnotherPersonUSDAndroid(params: {
    name: string
    surname: string
    accountNumber: string
    bankName?: string
    bic?: string
    addressLine1: string
    addressLine2?: string
    city: string
    postCode: string
    friendName?: string
  }) {
    await this.startAddBeneficiaryAndroid()
    await this.chooseAnotherPersonAndroid()
    await this.continueFromCountrySelectionAndroid('USD')

    await this.fillBeneficiaryDetailsUSAndroid(params)
    await this.continueFromDetailsAndroid()

    // US wire transfers require an extra beneficiary address screen that the EUR/IBAN flow doesn't have.
    await this.fillBeneficiaryAddressUSAndroid(params)

    // The address Continue tap can silently fail to navigate (only warns, doesn't throw).
    // If we're still on the address screen, retry it once before waiting for OTP.
    const addressScreenStillShown = await this.addressCountryRowAndroid.isDisplayed().catch(() => false)
    if (addressScreenStillShown) {
      console.warn('[AddBeneficiary][USD] Address screen still shown after Continue — retrying')
      await browser.pause(2000)
      await this.fillBeneficiaryAddressUSAndroid(params)
    }

    await this.waitForPostDetailsTransitionAndroid()

    // If the form reappeared (backend rejected submission), retry Continue once
    const formStillShown = await this.detailsContinueViewAndroid.isDisplayed().catch(() => false)
    if (formStillShown) {
      console.warn('[AddBeneficiary][USD] Details form reappeared after Continue — retrying')
      await browser.pause(2000)
      await this.continueFromDetailsAndroid()
      await this.waitForPostDetailsTransitionAndroid()
    }

    // No IBAN anchor for US beneficiaries — success detection relies on the
    // "Added Successfully" popup / home screen checks inside waitForOtpAndSubmitAndroid.
    await this.waitForOtpAndSubmitAndroid()
  }

  async addBeneficiaryAnotherPersonUSD(params: {
    name: string
    surname: string
    accountNumber: string
    bankName?: string
    bic?: string
    addressLine1: string
    addressLine2?: string
    city: string
    postCode: string
    friendName?: string
  }) {
    if (browser.isAndroid) {
      await this.addBeneficiaryAnotherPersonUSDAndroid(params)
      return
    }

    throw new Error('USD beneficiary flow is not yet implemented for iOS')
  }

  /** Lead TC5791 (Android): the Pay tab loads with search, the recent payees list and New, which offers Add Beneficiary. */
  async verifyPayTabLoadsAndroid() {
    await this.openPayTabAndroid()
    await this.byAndroidResId('pay_screen').waitForDisplayed({ timeout: 20000, timeoutMsg: 'Pay tab did not open' })
    await this.byAndroidResId('pay_input_search').waitForDisplayed({ timeout: 10000, timeoutMsg: 'Pay tab search is missing' })
    // Each recent payee row carries its last payment ("Sent €11.00" / "Received …"); the account needs payment history.
    const recentPayee = $('//*[starts-with(@text,"Sent ") or starts-with(@text,"Received ")]')
    await recentPayee.waitForDisplayed({ timeout: 25000, timeoutMsg: 'Pay tab did not load any recent payee' })
    await this.tapNewTransferOrAddAndroid()
    // The sheet row has no resource-id in 2.28; its label is the Add Beneficiary text.
    await this.addBeneficiaryBtnAndroidByText.waitForDisplayed({ timeout: 10000, timeoutMsg: 'New on the Pay tab does not offer Add Beneficiary' })
    await browser.back()
    await this.byAndroidResId('pay_screen').waitForDisplayed({ timeout: 10000 })
  }

  /**
   * Lead TC5800 (Android): New Transfer lists recipients under group headers (bank accounts, contacts, friends),
   * each bank-account row with its IBAN. Opens the sheet and closes it; nothing is paid.
   */
  async verifyNewTransferGroupsAndroid() {
    await this.openPayTabAndroid()
    await this.byAndroidResId('pay_screen').waitForDisplayed({ timeout: 20000, timeoutMsg: 'Pay tab did not open' })
    await this.tapNewTransferOrAddAndroid()
    await $('//*[@text="New Transfer"]').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC5800: New Transfer did not open' })
    await browser.pause(1500)
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(/ text="([^"]+)"/g)].map((m) => m[1])
    const known = ['Friends on Moneybase', 'Other Persons Bank Accounts', 'My Bank Accounts', 'Business Bank Accounts', 'Other Contacts']
    const groups = known.filter((g) => texts.includes(g))
    const i = texts.indexOf('Other Persons Bank Accounts')
    const iban = i >= 0 ? texts.slice(i + 1, i + 8).find((t) => /^[A-Z]{2}\d{2}( ?[A-Z0-9]{4})+/.test(t)) || '' : ''
    console.log(`[TC5800] New Transfer groups (Android): ${groups.join(' | ')}; first bank account IBAN: ${iban || '-'}`)
    if (groups.length < 2) throw new Error(`TC5800: New Transfer should list recipients by group (Android); groups: ${groups.join(', ') || 'none'}`)
    if (i >= 0 && !iban) throw new Error('TC5800: bank account recipients should show their IBAN (Android)')
    await browser.back()
    await this.byAndroidResId('pay_screen').waitForDisplayed({ timeout: 10000 })
  }

  private async payTextsIOS() {
    const src = String(await browser.getPageSource())
    return [...src.matchAll(/<XCUIElementType(?:StaticText|Button|Cell|SearchField) [^>]*?(?:label|name)="([^"]*)"/g)].map((m) => m[1].replace(/&#10;/g, ' / '))
  }

  private async openPayTabIOS() {
    await $('~Pay').click()
    await browser.pause(2000)
    const permission = $('-ios predicate string:name == "ic_contacts_permission" OR label == "Enable Contacts"')
    if (await permission.isExisting().catch(() => false)) await this.dismissContactsPermissionIOS()
    await $('~pay_screen_view').waitForExist({ timeout: 20000, timeoutMsg: 'Pay tab did not open (iOS)' })
  }

  /** Lead TC5791 (iOS 2.26): Pay shows search, recent payees and New, which offers Add Beneficiary. Nothing is paid. */
  async verifyPayTabLoadsIOS() {
    await this.openPayTabIOS()
    // The search bar sits in the navigation bar and shows once the list is pulled down.
    const search = $('~pay_textInput_search')
    const { width, height } = await browser.getWindowSize()
    for (let i = 0; i < 3 && !(await search.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)); i++) {
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.3), toX: Math.round(width / 2), toY: Math.round(height * 0.7), duration: 0.3 })
      await browser.pause(1000)
    }
    await search.waitForExist({ timeout: 5000, timeoutMsg: 'Pay tab search is missing (iOS)' })
    const recent = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "Sent " OR label BEGINSWITH "Received " OR label == "Recent Payees" OR label == "Recent")')
    const seen = await recent.waitForExist({ timeout: 25000 }).then(() => true).catch(() => false)
    console.log(`[TC5791] iOS Pay: ${(await this.payTextsIOS()).slice(0, 40).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    if (!seen) throw new Error('TC5791: Pay tab did not load any recent payee (iOS)')
    await $('~pay_button_add').click()
    const add = $('-ios predicate string:label == "Add Beneficiary" OR name == "pay_button_addBeneficiary"')
    await add.waitForExist({ timeout: 10000, timeoutMsg: 'TC5791: New on the Pay tab does not offer Add Beneficiary (iOS)' })
    console.log(`[TC5791] iOS New: ${(await this.payTextsIOS()).slice(0, 30).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    await this.closeNewTransferIOS()
  }

  /**
   * Lead TC5794 / TC5795 (iOS 2.26): a left swipe on Pay tab rows (pay_item_<name>) reveals row actions. Returns the
   * actions per row; every row is swiped back closed and nothing revealed is tapped.
   */
  async readPayRowSwipeActionsIOS(maxRows = 5) {
    if (!(await $('~pay_screen_view').isExisting().catch(() => false))) await this.openPayTabIOS()
    await browser.pause(2000)
    const { width } = await browser.getWindowSize()
    const src = String(await browser.getPageSource())
    const ids = [...new Set([...src.matchAll(/name="(pay_item_[^"]+)"/g)].map((m) => m[1]))].slice(0, maxRows)
    const found: { row: string; actions: string[] }[] = []
    for (const id of ids) {
      const row = $(`~${id}`)
      if (!(await row.isDisplayed().catch(() => false))) continue
      const labelsNow = async () => [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:Button|StaticText|Other) [^>]*?label="([^"]{2,30})"[^>]*?visible="true"/g)].map((m) => m[1])
      const before = new Set(await labelsNow())
      const { y } = await row.getLocation()
      const { height } = await row.getSize()
      const cy = Math.round(y + height / 2)
      // A SwiftUI row reveals its actions on a quick left swipe on the row itself.
      await browser.execute('mobile: swipe', { direction: 'left', elementId: await row.elementId }).catch(() => {})
      await browser.pause(1200)
      // 2026-12-13: on MUM the swipe landed as a tap and opened the payee details; go back and swipe with a plain
      // finger move (no hold) instead of judging the details screen's buttons as swipe actions.
      if (!(await $('~pay_screen_view').isExisting().catch(() => false))) {
        console.log(`[PaySwipe] iOS swipe on ${id} opened another screen; going back to swipe again`)
        await $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]').click().catch(() => {})
        await $('~pay_screen_view').waitForExist({ timeout: 10000 }).catch(() => {})
        await browser.pause(1000)
        await browser.performActions([{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(width * 0.85), y: cy },
          { type: 'pointerDown', button: 0 },
          { type: 'pointerMove', duration: 180, x: Math.round(width * 0.25), y: cy },
          { type: 'pointerUp', button: 0 },
        ] }]).catch(() => {})
        await browser.releaseActions().catch(() => {})
        await browser.pause(1200)
      }
      let actions = (await labelsNow()).filter((l) => !before.has(l))
      if (!actions.length) {
        await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width * 0.9), fromY: cy, toX: Math.round(width * 0.1), toY: cy, duration: 0.15 })
        await browser.pause(1200)
        actions = (await labelsNow()).filter((l) => !before.has(l))
      }
      if (!(await $('~pay_screen_view').isExisting().catch(() => false))) {
        // Still a tap: record nothing for this row and leave the details screen.
        console.log(`[PaySwipe] iOS row ${id} opened its details again instead of showing swipe actions`)
        actions = []
        await $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]').click().catch(() => {})
        await $('~pay_screen_view').waitForExist({ timeout: 10000 }).catch(() => {})
        found.push({ row: id.replace(/^pay_item_/, ''), actions: ['(opened details)'] })
        continue
      }
      found.push({ row: id.replace(/^pay_item_/, ''), actions })
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width * 0.3), fromY: cy, toX: Math.round(width * 0.95), toY: cy, duration: 0.3 })
      await browser.pause(1000)
    }
    console.log(`[PaySwipe] iOS row actions: ${found.map((f) => `${f.row}=[${f.actions.join(',')}]`).join(' ; ')}`)
    if (!found.length) throw new Error('TEST_PRECONDITION: the Pay tab shows no payee rows to swipe (iOS)')
    return found
  }

  /**
   * Lead TC5793 (iOS 2.26): the Pay tab lists transfers that are still pending under a Pending header, above the recent
   * payees. Read-only: nothing on the tab is tapped.
   */
  async verifyPayTabPendingSectionIOS(payee: string) {
    await this.openPayTabIOS()
    let items: { label: string; y: number }[] = []
    await browser.waitUntil(async () => {
      const src = String(await browser.getPageSource())
      items = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]+)"[^>]*\sy="(-?\d+)"/g)].map((m) => ({ label: m[1], y: Number(m[2]) }))
      return items.some((i) => /^Pending$/i.test(i.label)) || items.some((i) => /^Sent |^Received /.test(i.label))
    }, { timeout: 25000, interval: 1000 }).catch(() => {})
    console.log(`[TC5793] iOS Pay: ${items.slice(0, 40).map((i) => `${i.label}@${i.y}`).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    const header = items.find((i) => /^Pending$/i.test(i.label))
    if (!header) throw new Error(`TC5793: the Pay tab shows no Pending section while "${payee}" has a pending transfer (iOS)`)
    const nextHeader = items.find((i) => i.y > header.y && /^(Recent|Recent Payees|Recent payees)$/i.test(i.label))
    const under = items.filter((i) => i.y > header.y && (!nextHeader || i.y < nextHeader.y)).map((i) => i.label)
    console.log(`[TC5793] iOS Pending section: ${under.join(' | ')}`)
    if (!under.some((l) => l.includes(payee))) throw new Error(`TC5793: the Pending section does not list "${payee}" (iOS): ${under.join(' | ')}`)
  }

  private async payTabTextsAndroid() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...src.matchAll(/<[\w.]+ [^>]*?text="([^"]+)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)]
      .map((m) => ({ label: m[1].replace(/&amp;/g, '&'), x: Number(m[2]), y: Number(m[3]), bottom: Number(m[5]) }))
  }

  /**
   * Lead TC5794 / TC5795 (Android 2.28): a left swipe on a Pay tab row reveals its actions (Pay on a payee, Edit on a
   * beneficiary). Reads up to `maxRows` rows; each row is swiped back (or the opened screen is left with Back). Nothing
   * is tapped.
   */
  async readPayRowSwipeActionsAndroid(maxRows = 5) {
    await this.ensureHomeLandingAndroid()
    await this.openPayTabAndroid()
    const payScreen = $('//*[contains(@resource-id,"pay_screen")]')
    await payScreen.waitForExist({ timeout: 20000, timeoutMsg: 'The Pay tab did not open (Android)' })
    await browser.pause(2500)
    const { width } = await browser.getWindowSize()
    const base = await this.payTabTextsAndroid()
    // Payee names sit at x≈221 with a "Sent …"/"Received …"/IBAN line under them.
    const names = base.filter((i) => i.y > 450 && i.y < 2100 && i.x > 180 && i.x < 260 && !/^(Sent|Received|Pending|Recent|New)\b/.test(i.label) && !/^[A-Z]{2}\d{2}/.test(i.label))
    const rows: { row: string; actions: string[] }[] = []
    for (const n of names.slice(0, maxRows)) {
      const y = Math.round((n.y + n.bottom) / 2)
      await browser.action('pointer', { parameters: { pointerType: 'touch' } })
        .move({ x: Math.round(width * 0.85), y }).down().pause(80).move({ duration: 350, x: Math.round(width * 0.2), y }).up().perform()
      await browser.pause(1500)
      const left = !(await payScreen.isExisting().catch(() => false))
      const after = await this.payTabTextsAndroid()
      const added = [...new Set(after.map((i) => i.label).filter((l) => !base.some((b) => b.label === l)))]
      const descs = [...String(await browser.getPageSource().catch(() => '')).matchAll(/content-desc="(Pay|Edit|Delete|Remove|More)"/g)].map((m) => m[1])
      const actions = [...new Set([...added.filter((l) => l.length < 20), ...descs])]
      rows.push({ row: n.label, actions: left ? [`<opened ${added.slice(0, 4).join('/')}>`] : actions })
      if (left) {
        await browser.back().catch(() => {})
        await payScreen.waitForExist({ timeout: 10000 }).catch(() => {})
      } else if (actions.length) {
        await browser.action('pointer', { parameters: { pointerType: 'touch' } })
          .move({ x: Math.round(width * 0.25), y }).down().pause(80).move({ duration: 350, x: Math.round(width * 0.95), y }).up().perform()
      }
      await browser.pause(1000)
    }
    console.log(`[TC5794] Android Pay row swipes: ${rows.map((r) => `${r.row}=[${r.actions.join(',')}]`).join(' ; ')}`)
    if (!rows.length) throw new Error(`TEST_PRECONDITION: the Pay tab lists no rows to swipe (Android): ${base.map((i) => i.label).slice(0, 15).join(' | ')}`)
    return rows
  }

  /**
   * Lead TC5793 (Android 2.28): the Pay tab lists transfers that are still pending under a Pending header. Read-only.
   */
  async verifyPayTabPendingSectionAndroid(payee: string) {
    await this.ensureHomeLandingAndroid()
    await this.openPayTabAndroid()
    await $('//*[contains(@resource-id,"pay_screen")]').waitForExist({ timeout: 20000, timeoutMsg: 'The Pay tab did not open (Android)' })
    let items: { label: string; y: number }[] = []
    await browser.waitUntil(async () => {
      items = await this.payTabTextsAndroid()
      return items.some((i) => /^Pending$/i.test(i.label)) || items.some((i) => /^Sent |^Received /.test(i.label))
    }, { timeout: 25000, interval: 1000 }).catch(() => {})
    console.log(`[TC5793] Android Pay: ${items.slice(0, 40).map((i) => `${i.label}@${i.y}`).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    const header = items.find((i) => /^Pending$/i.test(i.label))
    if (!header) throw new Error(`TC5793: the Pay tab shows no Pending section while "${payee}" has a pending transfer (Android)`)
    const nextHeader = items.find((i) => i.y > header.y && /^(Recent|Recent Payees|Recent payees|Friends on Moneybase|Beneficiaries)$/i.test(i.label))
    const under = items.filter((i) => i.y > header.y && (!nextHeader || i.y < nextHeader.y)).map((i) => i.label)
    console.log(`[TC5793] Android Pending section: ${under.join(' | ')}`)
    if (!under.some((l) => l.includes(payee))) throw new Error(`TC5793: the Pending section does not list "${payee}" (Android): ${under.join(' | ')}`)
  }

  private async closeNewTransferIOS() {
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Cancel", "Close", "close", "Back"} OR name IN {"Cancel", "close", "Back"})')
    if (await close.isExisting().catch(() => false)) await close.click()
    else {
      const { width, height } = await browser.getWindowSize()
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.15), toX: Math.round(width / 2), toY: Math.round(height * 0.9), duration: 0.2 })
    }
    await browser.pause(1500)
  }

  /** Lead TC5800 (iOS 2.26): New Transfer lists recipients under group headers, bank accounts with their IBAN. Nothing is paid. */
  async verifyNewTransferGroupsIOS() {
    if (!(await $('~pay_screen_view').isExisting().catch(() => false))) await this.openPayTabIOS()
    await $('~pay_button_add').click()
    await browser.pause(2000)
    const texts = await this.payTextsIOS()
    const known = ['Friends on Moneybase', 'Other Persons Bank Accounts', 'My Bank Accounts', 'Business Bank Accounts', 'Other Contacts']
    const groups = known.filter((g) => texts.includes(g))
    const i = texts.indexOf('Other Persons Bank Accounts')
    const iban = i >= 0 ? texts.slice(i + 1, i + 8).find((t) => /(^| \/ )[A-Z]{2}\d{2}( ?[A-Z0-9]{4})+/.test(t)) || '' : ''
    console.log(`[TC5800] New Transfer groups (iOS): ${groups.join(' | ')}; bank account IBAN shown: ${iban ? 'yes' : 'no'}; screen: ${texts.slice(0, 25).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    if (groups.length < 2) throw new Error(`TC5800: New Transfer should list recipients by group (iOS); groups: ${groups.join(', ') || 'none'}`)
    if (i >= 0 && !iban) throw new Error('TC5800: bank account recipients should show their IBAN (iOS)')
    await this.closeNewTransferIOS()
  }

  /** Lead TC5372 (iOS 2.26): the own IBAN is refused without a message: Continue goes inactive and OTP never opens. */
  /**
   * Lead TC5812 (iOS 2.26): an IBAN that is already a saved beneficiary cannot be added again. The refusal is either
   * Continue going inactive on the form (the iOS IBAN rule) or a message saying it already exists; it must never move
   * on to the next step or OTP. Nothing is confirmed.
   */
  async verifyDuplicateIbanRejectedIOS(savedIban: string) {
    await this.enterValidationField('iban', savedIban)
    const control = this.validationContinue
    await control.waitForExist({ timeout: 10000 })
    if (await control.isEnabled().catch(() => false)) await this.tap(control)
    const duplicateText = $('-ios predicate string:label CONTAINS[c] "already" OR label CONTAINS[c] "exist" OR label CONTAINS[c] "duplicate"')
    let outcome = ''
    await browser.waitUntil(async () => {
      if (await duplicateText.isExisting().catch(() => false)) { outcome = `message "${await duplicateText.getAttribute('label').catch(() => '')}"`; return true }
      const alert = String(await browser.getAlertText().catch(() => '') || '')
      if (alert) { outcome = `alert "${alert.replace(/\n/g, ' ')}"`; return true }
      if (await this.otpContainerIOS.isExisting().catch(() => false)) { outcome = 'otp'; return true }
      if (!(await this.validationField('iban').isExisting().catch(() => false))) { outcome = 'left the form'; return true }
      return false
    }, { timeout: 10000, interval: 500 }).catch(() => {})
    if (!outcome) {
      await browser.pause(1500)
      outcome = (await control.isEnabled().catch(() => true)) ? 'continue active' : 'continue inactive'
    }
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]{2,80})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5812] iOS duplicate IBAN outcome: ${outcome}; screen: ${[...new Set(texts)].slice(0, 30).join(' | ')}`)
    if (outcome === 'otp') throw new Error('TC5812: a duplicate beneficiary IBAN reached OTP verification (iOS)')
    if (outcome === 'left the form') throw new Error('TC5812: a duplicate beneficiary IBAN was accepted and the flow moved on (iOS)')
    if (outcome === 'continue active') throw new Error('TC5812: Continue stayed active for an IBAN that is already a saved beneficiary (iOS)')
    const alertOk = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Okay", "Close"}')
    if (outcome.startsWith('alert') && await alertOk.isExisting().catch(() => false)) await alertOk.click()
  }

  /**
   * Lead TC5813 (iOS 2.26): a US account number that is already a saved beneficiary is refused. Fills the US details
   * (and the address when asked) and follows the flow until it refuses, or fails once the SMS code screen opens. No code
   * is ever typed, so nothing is saved.
   */
  async verifyDuplicateAccountNumberRejectedIOS(details: { name: string; surname: string; account: string; bic: string; bankName: string }) {
    await this.openAnotherPersonBeneficiaryIOS()
    await this.selectUnitedStatesUsdIOS()
    await this.setUsdDetailIOS('addBeneficiary_textInput_name', details.name)
    await this.setUsdDetailIOS('addBeneficiary_textInput_surname', details.surname)
    await this.setUsdDetailIOS('addBeneficiary_textInput_account', details.account)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bic', details.bic)
    await this.setUsdDetailIOS('addBeneficiary_textInput_bankName', details.bankName)
    await browser.hideKeyboard().catch(() => {})
    const duplicateText = $('-ios predicate string:label CONTAINS[c] "already" OR label CONTAINS[c] "exist" OR label CONTAINS[c] "duplicate"')
    const address = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Address Line 1"')
    const review = $('~Review Beneficiary')
    const outcomeNow = async () => {
      if (await duplicateText.isExisting().catch(() => false)) return `message "${await duplicateText.getAttribute('label').catch(() => '')}"`
      const alert = String(await browser.getAlertText().catch(() => '') || '')
      if (alert) return `alert "${alert.replace(/\n/g, ' ')}"`
      if (await this.otpContainerIOS.isExisting().catch(() => false)) return 'otp'
      return ''
    }
    const steps: string[] = []
    let outcome = ''
    await this.tap(this.countryContinueBtnIOS)
    for (let step = 0; step < 4 && !outcome; step++) {
      await browser.waitUntil(async () => Boolean(outcome = await outcomeNow()) || (await address.isExisting().catch(() => false)) || (await review.isExisting().catch(() => false)), { timeout: 20000, interval: 700 }).catch(() => {})
      if (outcome) break
      if (await address.isExisting().catch(() => false) && !steps.includes('address')) {
        steps.push('address')
        await this.fillUsdBeneficiaryAddressIOS({ addressLine1: '270 Park Avenue', city: 'New York', postCode: '10017' })
        continue
      }
      if (await review.isExisting().catch(() => false) && !steps.includes('review')) {
        steps.push('review')
        await this.confirmReviewBeneficiaryIOS().catch(() => {})
        continue
      }
      break
    }
    if (!outcome) outcome = (await this.validationContinue.isExisting().catch(() => false)) ? 'stayed on the form' : 'no refusal seen'
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]{2,90})"/g)].map((m) => m[1].replace(/\+[\d ]{6,}(\d{4})$/, '+… $1'))
    console.log(`[TC5813] iOS duplicate account outcome: ${outcome} after ${steps.join(' > ') || 'details'}; screen: ${[...new Set(texts)].slice(0, 25).join(' | ')}`)
    const alertOk = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Okay", "Close"}')
    if (outcome.startsWith('alert') && await alertOk.isExisting().catch(() => false)) await alertOk.click()
    if (outcome === 'otp') {
      const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "Review Beneficiary"} OR name IN {"Back", "Review Beneficiary"})')
      if (await back.isExisting().catch(() => false)) await back.click()
      throw new Error(`TC5813: a US account number that is already saved (${details.account.slice(-4)}) reached SMS code verification (iOS)`)
    }
    if (!/^(message|alert)/.test(outcome)) throw new Error(`TC5813: no duplicate refusal for an already saved account number (iOS): ${outcome}`)
  }

  /**
   * Lead TC5827 (iOS), first half: saves a payee whose name the bank does not match. Review Beneficiary must show
   * No Match; Confirm then goes on to the SMS code and the payee is saved. Returns 'exists' when the app says the
   * account is already saved (a previous run saved it), after leaving the flow.
   */
  async saveBeneficiaryAfterNoMatchIOS(params: { name: string; surname: string; iban: string; bic?: string; country?: string }): Promise<'saved' | 'exists'> {
    await this.navigateBeneficiaryToVopIOS(params)
    const refusal = $('-ios predicate string:label CONTAINS[c] "already" OR label CONTAINS[c] "own account" OR label CONTAINS[c] "your own"')
    const result = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label IN {"Match", "Close Match", "No Match", "Verification is Unavailable"} OR label BEGINSWITH "Name does not match" OR label BEGINSWITH "Name matches")')
    const progress = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Verification in progress"')
    await browser.waitUntil(async () => (await refusal.isExisting().catch(() => false)) || (await browser.getAlertText().catch(() => '')) !== ''
      || ((await result.isExisting().catch(() => false)) && !(await progress.isExisting().catch(() => false))), { timeout: 45000, interval: 1000 }).catch(() => {})
    const alert = await browser.getAlertText().catch(() => '')
    const labels = [...String(await browser.getPageSource()).matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,160})"/g)]
      .map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[AddBeneficiary][iOS] TC5827 review: alert="${alert}"; ${labels.slice(0, 24).join(' | ')}`)
    if (alert || (await refusal.isExisting().catch(() => false))) {
      await browser.acceptAlert().catch(() => {})
      if (!/already/i.test(alert + labels.join(' '))) throw new Error(`TEST_PRECONDITION: TC5827: the IBAN cannot be added on this login (iOS): ${alert || 'refused'}`)
      await this.backOutToHomeIOS()
      return 'exists'
    }
    if (!labels.some((l) => l === 'No Match' || l.startsWith('Name does not match'))) {
      throw new Error(`TC5827: Review Beneficiary does not show No Match for "${params.name} ${params.surname}" (iOS): ${labels.filter((l) => /match|verification/i.test(l)).join(' | ')}`)
    }
    try {
      await this.waitForOtpAndSubmitIOS(params.iban, { otpGoneIsSuccess: true })
    } catch (e) {
      // 2026-12-14: the right code was taken (no "Entered code is incorrect") but the code screen stayed for 90 s and
      // nothing was saved. Record what the screen shows (a loader or not) so the devs get the exact state.
      const src = String(await browser.getPageSource().catch(() => ''))
      const loader = /XCUIElementTypeActivityIndicator/.test(src)
      const shown = [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]{2,80})"/g)].map((m) => m[1]))]
      throw new Error(`TC5827: saving the No Match payee did not finish after the SMS code (loader shown: ${loader}); screen: ${shown.join(' | ').replace(/\+[\d ]{6,}(\d{4})/g, '+… $1').slice(0, 400)}; ${(e as Error).message}`)
    }
    await this.backOutToHomeIOS()
    return 'saved'
  }

  /**
   * Lead TC6057 (iOS 2.26): Back on the add-beneficiary SMS code screen leaves without saving. The payee goes through
   * Review Beneficiary to the code screen; no code is typed. Back is tapped, the flow is left, and Pay must not list
   * the payee. Returns the screen that Back led to.
   */
  async verifyBackOnOtpDoesNotSaveIOS(params: { name: string; surname: string; iban: string; bic?: string; country?: string }) {
    const payeeRow = $(`-ios predicate string:name == "pay_item_${params.name} ${params.surname}"`)
    await this.navigateBeneficiaryToVopIOS(params)
    const refusal = $('-ios predicate string:label CONTAINS[c] "already" OR label CONTAINS[c] "own account" OR label CONTAINS[c] "your own"')
    const result = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label IN {"Match", "Close Match", "No Match", "Verification is Unavailable"} OR label BEGINSWITH "Name does not match")')
    const progress = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Verification in progress"')
    await browser.waitUntil(async () => (await refusal.isExisting().catch(() => false)) || (await browser.getAlertText().catch(() => '')) !== ''
      || ((await result.isExisting().catch(() => false)) && !(await progress.isExisting().catch(() => false))), { timeout: 45000, interval: 1000 }).catch(() => {})
    const alert = await browser.getAlertText().catch(() => '')
    if (alert || (await refusal.isExisting().catch(() => false))) {
      await browser.acceptAlert().catch(() => {})
      throw new Error(`TEST_PRECONDITION: TC6057: the IBAN cannot be added on this login (iOS): ${alert || 'refused'}`)
    }
    await this.confirmReviewBeneficiaryIOS()
    await this.otpContainerIOS.waitForExist({ timeout: 60000, timeoutMsg: 'TC6057: the SMS code screen did not appear after Review Beneficiary (iOS)' })
    const screen = async () => [...new Set([...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button|NavigationBar) [^>]*?(?:label|name)="([^"]{2,80})"/g)].map((m) => m[1]))]
      .map((t) => t.replace(/\+[\d ]{6,}(\d{4})/g, '+… $1').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[AddBeneficiary][iOS] TC6057 code screen: ${(await screen()).slice(0, 15).join(' | ')}`)
    const navBack = $('//XCUIElementTypeNavigationBar/XCUIElementTypeButton[1]')
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"BackButton", "Back"} OR label IN {"Back", "Review Beneficiary"})')
    if (await back.isExisting().catch(() => false)) await back.click()
    else await navBack.click()
    await this.otpContainerIOS.waitForExist({ timeout: 15000, reverse: true, timeoutMsg: 'TC6057: Back did not leave the SMS code screen (iOS)' })
    await browser.pause(1500)
    const after = await screen()
    console.log(`[AddBeneficiary][iOS] TC6057 after Back: ${after.slice(0, 15).join(' | ')}`)
    await this.backOutToHomeIOS()
    await this.openPayTabIOS()
    await browser.pause(3000)
    if (await payeeRow.isExisting().catch(() => false)) throw new Error(`TC6057: "${params.name} ${params.surname}" was saved although Back was tapped on the SMS code screen (iOS)`)
    console.log(`[AddBeneficiary][iOS] TC6057 Pay does not list "${params.name} ${params.surname}"`)
    return after
  }

  /** Leaves an Add Beneficiary flow without confirming anything: Back / close until Home shows again. */
  private async backOutToHomeIOS() {
    for (let i = 0; i < 10; i++) {
      if (await this.homeRootIOS.isExisting().catch(() => false)) return
      const homeTab = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home"')
      if (await homeTab.isDisplayed().catch(() => false)) { await homeTab.click(); await browser.pause(1500); continue }
      const navBack = $('//XCUIElementTypeNavigationBar/XCUIElementTypeButton[1]')
      const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"BackButton", "Back", "close", "Close", "Cancel"} OR label IN {"Back", "Close", "Cancel"})')
      const src = String(await browser.getPageSource().catch(() => ''))
      console.log(`[AddBeneficiary][iOS] back out step ${i}: ${[...new Set([...src.matchAll(/<XCUIElementType(?:NavigationBar|Button) [^>]*?name="([^"]{1,40})"/g)].map((m) => m[1]))].slice(0, 15).join(' | ')}`)
      if (await navBack.isExisting().catch(() => false)) await navBack.click().catch(() => {})
      else if (await back.isExisting().catch(() => false)) await back.click().catch(() => {})
      else {
        const { width, height } = await browser.getWindowSize()
        await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.12), toX: Math.round(width / 2), toY: Math.round(height * 0.9), duration: 0.2 })
      }
      await browser.pause(1200)
    }
    await this.homeRootIOS.waitForExist({ timeout: 10000, timeoutMsg: 'Could not leave the Add Beneficiary flow back to Home (iOS)' })
  }

  /**
   * Lead TC5870 (iOS 2.26, partial): SEPA beneficiaries from several EEA countries are accepted: for each country the
   * details (name, IBAN, BIC) reach Review Beneficiary in EUR. Stops there, before the SMS code; nothing is saved.
   */
  async verifySepaCountriesReachReviewIOS(cases: { country: string; iban: string; bic: string; name?: string; surname?: string }[], tag = 'TC5870') {
    const reached: string[] = []
    for (const c of cases) {
      await this.startAddBeneficiaryIOS()
      await this.chooseAnotherPersonIOS()
      await this.continueFromCountrySelectionIOS(c.country)
      await this.fillBeneficiaryDetailsIOS({ name: c.name || 'Automation', surname: c.surname || `Sepa${c.country.replace(/\W/g, '')}`, iban: c.iban, bic: c.bic })
      await this.continueFromDetailsIOS()
      const review = $('~Review Beneficiary')
      const ok = await review.waitForExist({ timeout: 30000 }).then(() => true).catch(() => false)
      const src = String(await browser.getPageSource().catch(() => ''))
      const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,80})"/g)].map((m) => m[1])
      console.log(`[${tag}] iOS ${c.country} ${c.iban.slice(0, 4)}…${c.iban.slice(-4)}: review=${ok}; ${labels.slice(0, 20).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
      if (!ok) throw new Error(`${tag}: a ${c.country} SEPA beneficiary (${c.iban.slice(0, 4)}…) did not reach Review Beneficiary (iOS)`)
      if (!labels.some((l) => /EUR|Euro/.test(l)) && !labels.includes(c.country)) console.log(`[TC5870] iOS ${c.country}: review shows neither EUR nor the country`)
      reached.push(c.country)
      if (cases.length > 1) await this.backOutToHomeIOS()
    }
    console.log(`[TC5870] iOS reached Review Beneficiary for ${reached.join(', ')}`)
  }

  async verifyOwnIbanRejectedIOS(ownIban: string) {
    await this.enterValidationField('iban', ownIban)
    await this.validationContinue.waitForExist({ timeout: 10000 })
    await this.verifyIbanRefusedByContinueIOS('own')
  }

  /** Lead TC5372 (Android): the account's own Moneybase IBAN cannot be added as a beneficiary.
   * 2.28 shows "This is your moneybase IBAN, please check again." under the IBAN field. */
  async verifyOwnIbanRejectedAndroid(ownIban: string) {
    await this.enterValidationField('iban', ownIban)
    const control = this.validationContinue
    await control.waitForExist({ timeout: 10000 })
    if (await control.isEnabled()) await this.tap(control)
    const error = $('//android.widget.TextView[contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"your moneybase iban") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"own") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"yourself") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"your account") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"not allowed") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"cannot") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"valid iban")]')
    const shown = await error.waitForDisplayed({ timeout: 15000 }).then(() => true).catch(() => false)
    const texts = (await $$('//android.widget.TextView').map(el => el.getText().catch(() => ''))).filter(Boolean)
    console.log(`[TC5372] screen after own IBAN: ${texts.join(' | ').slice(0, 800)}`)
    if (await this.otpContainerAndroid.isExisting()) throw new Error('TC5372: own IBAN reached OTP verification')
    if (!shown) throw new Error('TC5372: own Moneybase IBAN was not rejected with an error')
    console.log(`[TC5372] rejection: ${await error.getText()}`)
  }

  /** Android 2.28: visible texts (text and content-desc), phone numbers masked to the last four digits, IBANs hidden. */
  private async screenTextsAndroid() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/(?:text|content-desc)="([^"]{2,120})"/g)].map((m) => m[1]
      .replace(/\+[\d ]{6,}(\d{4})/g, '+… $1').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')))]
  }

  /**
   * Android 2.28: Malta beneficiary (another person) with the given details, up to the SMS code screen. A VOP result
   * is confirmed on the way (nothing is saved before the code). No code is typed here.
   */
  private async reachBeneficiaryOtpAndroid(params: { name: string; surname: string; iban: string; bic: string }, tc: string) {
    await this.selectSmokeBeneficiaryAndroid(params)
    await this.submitSmokeBeneficiaryDetailsAndroid(params)
    let saved = false
    await browser.waitUntil(async () => {
      if (await this.otpContainerAndroid.isExisting().catch(() => false)) return true
      if (await this.otpInputAndroid.isExisting().catch(() => false)) return true
      if (await this.isIbanAlreadySavedErrorAndroid().catch(() => false)) { saved = true; return true }
      await this.tryCompleteVopAndroid().catch(() => false)
      return false
    }, { timeout: 90000, interval: 1000 }).catch(async () => {
      console.log(`[${tc}] Android screen: ${(await this.screenTextsAndroid()).slice(0, 30).join(' | ')}`)
      throw new Error(`${tc}: the SMS code screen did not open after the beneficiary details (Android)`)
    })
    if (saved) throw new Error(`TEST_PRECONDITION: ${tc}: the generated IBAN is already a saved beneficiary (Android)`)
  }

  /** Android 2.28: leaves the SMS code screen without a code (Back until it is gone). */
  private async leaveBeneficiaryOtpAndroid() {
    for (let i = 0; i < 3 && (await this.otpContainerAndroid.isExisting().catch(() => false)); i++) {
      await browser.back().catch(() => {})
      await browser.pause(1500)
    }
  }

  /**
   * Lead TC5817 (Android 2.28): the add-beneficiary SMS code screen counts down, then offers Resend; tapping it starts a
   * new countdown (or says a code was sent) on the same screen. No code is typed, so nothing is saved; left with Back.
   */
  async verifyBeneficiaryOtpResendAndroid(params: { name: string; surname: string; iban: string; bic: string }) {
    await this.reachBeneficiaryOtpAndroid(params, 'TC5817')
    const first = await this.screenTextsAndroid()
    console.log(`[TC5817] Android code screen: ${first.slice(0, 25).join(' | ')}`)
    const countdownRe = /resend .*in|in \d+ ?s|\d+ seconds|\d:\d{2}|try again in/i
    const resend = $('(//*[contains(@resource-id,"resend")] | //*[starts-with(@text,"Resend") or starts-with(@content-desc,"Resend") or @text="Send again" or @text="Resend code"])[1]')
    const hadCountdown = first.some((t) => countdownRe.test(t))
    await browser.waitUntil(async () => {
      if (!(await resend.isExisting().catch(() => false))) return false
      const texts = await this.screenTextsAndroid()
      const enabled = String(await resend.getAttribute('enabled').catch(() => 'true')) !== 'false'
      return enabled && !texts.some((t) => countdownRe.test(t))
    }, { timeout: 130000, interval: 2000 }).catch(async () => {
      console.log(`[TC5817] Android screen while waiting: ${(await this.screenTextsAndroid()).slice(0, 30).join(' | ')}`)
      throw new Error(`TC5817: Resend did not become available on the SMS code screen (Android); countdown at start=${hadCountdown}`)
    })
    console.log(`[TC5817] Android resend offered: ${(await this.screenTextsAndroid()).filter((t) => /resend|code|sent|again/i.test(t)).join(' | ')}`)
    await resend.click()
    let after: string[] = []
    const restarted = await browser.waitUntil(async () => {
      after = await this.screenTextsAndroid()
      return after.some((t) => countdownRe.test(t) || /sent|new code|resent/i.test(t))
    }, { timeout: 15000, interval: 800 }).then(() => true).catch(() => false)
    console.log(`[TC5817] Android after Resend: restarted=${restarted}; ${after.slice(0, 25).join(' | ')}`)
    const onCode = await this.otpContainerAndroid.isExisting().catch(() => false) || await this.otpInputAndroid.isExisting().catch(() => false)
    if (!onCode) throw new Error('TC5817: Resend left the SMS code screen (Android)')
    if (!restarted) throw new Error('TC5817: Resend shows neither a new countdown nor a code-sent message (Android)')
    await this.leaveBeneficiaryOtpAndroid()
  }

  /**
   * Lead TC5816 (Android 2.28): one wrong SMS code on the add-beneficiary code screen is refused with an error and the
   * code screen stays; the beneficiary is not saved. Exactly one wrong attempt (never more), then left with Back.
   */
  async verifyBeneficiaryWrongOtpAndroid(params: { name: string; surname: string; iban: string; bic: string }, wrong = '111111') {
    await this.reachBeneficiaryOtpAndroid(params, 'TC5816')
    const before = new Set(await this.screenTextsAndroid())
    const input = $('(//*[contains(@resource-id,"otp_input") or contains(@resource-id,"otpInput")] | //*[contains(@resource-id,"composeViewOTP")]//android.widget.EditText)[1]')
    await input.waitForExist({ timeout: 15000, timeoutMsg: 'TC5816: the code input is missing (Android)' })
    await input.click().catch(() => {})
    await input.addValue(wrong)
    let error = ''
    await browser.waitUntil(async () => {
      const now = await this.screenTextsAndroid()
      error = now.find((t) => !before.has(t) && /invalid|incorrect|wrong|not valid|try again|expired|attempt|does not match/i.test(t)) || ''
      return Boolean(error)
    }, { timeout: 20000, interval: 800 }).catch(() => {})
    const now = await this.screenTextsAndroid()
    console.log(`[TC5816] Android after one wrong code: error="${error}"; new: ${now.filter((t) => !before.has(t)).slice(0, 15).join(' | ')}`)
    if (now.some((t) => /beneficiary added|successfully added|beneficiary (was )?created/i.test(t))) throw new Error('TC5816: a wrong SMS code saved the beneficiary (Android)')
    if (!error) throw new Error('TC5816: a wrong SMS code shows no error (Android)')
    const ok = $('//*[@text="OK" or @text="Ok" or @text="Close" or @text="Try again" or @resource-id="android:id/button1"]')
    if (!(await this.otpContainerAndroid.isExisting().catch(() => false)) && (await ok.isExisting().catch(() => false))) await ok.click()
    await this.leaveBeneficiaryOtpAndroid()
  }

  /**
   * Lead TC5812 (Android 2.28): an IBAN that is already a saved beneficiary cannot be added again. 2.28 says it is
   * "already saved on your list" (or keeps Continue inactive); it must never reach the SMS code. Nothing is confirmed.
   */
  async verifyDuplicateIbanRejectedAndroid(savedIban: string) {
    await this.enterValidationField('iban', savedIban)
    const control = this.validationContinue
    await control.waitForExist({ timeout: 10000 })
    if (await control.isEnabled().catch(() => false)) await this.tap(control)
    let outcome = ''
    let vop = false
    const vopWait = 40000
    await browser.waitUntil(async () => {
      if (await this.isIbanAlreadySavedErrorAndroid().catch(() => false)) { outcome = 'already saved message'; return true }
      if (await this.otpContainerAndroid.isExisting().catch(() => false)) { outcome = 'otp'; return true }
      // 2.28 may show the payee check first; confirming it saves nothing, and the duplicate is refused after it.
      if (await this.tryCompleteVopAndroid().catch(() => false)) vop = true
      return false
    }, { timeout: vopWait, interval: 700 }).catch(() => {})
    if (!outcome) outcome = (await control.isExisting().catch(() => false))
      ? ((await control.isEnabled().catch(() => true)) ? 'continue active' : 'continue inactive') : 'left the form'
    console.log(`[TC5812] Android duplicate IBAN outcome: ${outcome} (payee check on the way: ${vop}); screen: ${(await this.screenTextsAndroid()).slice(0, 30).join(' | ')}`)
    if (outcome === 'otp') throw new Error('TC5812: a duplicate beneficiary IBAN reached OTP verification (Android)')
    if (outcome === 'left the form') throw new Error('TC5812: a duplicate beneficiary IBAN was accepted and the flow moved on (Android)')
    if (outcome === 'continue active') throw new Error('TC5812: Continue stayed active for an IBAN that is already a saved beneficiary (Android)')
  }

  /**
   * Lead TC5380 (Android 2.28): on the US beneficiary address screen, each address field keeps at most a fixed number
   * of characters: a 120-character entry is cut short. Logs the length each field kept; nothing is submitted.
   */
  async verifyAddressFieldLimitsAndroid(details: { name: string; surname: string; account: string; bic: string; bankName: string }) {
    await this.startAddBeneficiaryAndroid()
    await this.chooseAnotherPersonAndroid()
    await this.continueFromCountrySelectionAndroid('USD')
    await this.fillBeneficiaryDetailsUSAndroid({ name: details.name, surname: details.surname, accountNumber: details.account, bic: details.bic, bankName: details.bankName })
    await this.continueFromDetailsAndroid()
    await this.addressCountryRowAndroid.waitForExist({ timeout: 25000, timeoutMsg: 'TC5380: the address step did not open after the US details (Android)' })
    await this.tap(this.addressCountryRowAndroid).catch(() => {})
    await browser.pause(500)
    if (await this.countrySearchInputAndroid.isDisplayed().catch(() => false)) {
      await this.countrySearchInputAndroid.setValue('United States').catch(() => {})
      await browser.hideKeyboard().catch(() => {})
      await this.tap(this.unitedStatesOptionAndroid).catch(() => {})
      await browser.pause(500)
    }
    const long = 'A'.repeat(120)
    const kept: string[] = []
    const overLimit: string[] = []
    const fields: [string, ChainablePromiseElement][] = [
      ['Address Line 1', this.addressLine1InputAndroid], ['Address Line 2', this.addressLine2InputAndroid],
      ['City', this.cityInputAndroid], ['Post Code', this.postCodeInputAndroid],
    ]
    for (const [label, el] of fields) {
      if (!(await el.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false))) { kept.push(`${label}: not shown`); continue }
      await this.setAddressFieldAndroid(el, long).catch(() => {})
      await browser.pause(400)
      const value = String(await el.getText().catch(() => '') || '')
      const length = value.replace(/[^A]/g, '').length
      kept.push(`${label}: ${length}`)
      if (length >= long.length) overLimit.push(label)
    }
    await browser.hideKeyboard().catch(() => {})
    console.log(`[TC5380] Android address field lengths kept from 120 characters: ${kept.join(', ')}`)
    if (!kept.some((k) => /: [1-9]\d*$/.test(k))) throw new Error(`TEST_PRECONDITION: TC5380: no address field could be typed into (Android): ${kept.join(', ')}`)
    if (overLimit.length) throw new Error(`TC5380: address fields accept 120 characters with no limit (Android): ${overLimit.join(', ')}`)
  }

  /**
   * Lead TC5813 (Android 2.28): a US account number that is already a saved beneficiary is refused. Fills the US details
   * (and the address when asked) and follows the flow until it refuses, or fails once the SMS code screen opens. No code
   * is typed, so nothing is saved.
   */
  async verifyDuplicateAccountNumberRejectedAndroid(details: { name: string; surname: string; account: string; bic: string; bankName: string }) {
    await this.startAddBeneficiaryAndroid()
    await this.chooseAnotherPersonAndroid()
    await this.continueFromCountrySelectionAndroid('USD')
    await this.fillBeneficiaryDetailsUSAndroid({ name: details.name, surname: details.surname, accountNumber: details.account, bic: details.bic, bankName: details.bankName })
    await this.continueFromDetailsAndroid()
    const dupRe = /already|exist|duplicate/i
    const outcomeNow = async () => {
      if (await this.isIbanAlreadySavedErrorAndroid().catch(() => false)) return 'already saved message'
      const msg = (await this.screenTextsAndroid()).find((t) => dupRe.test(t) && /beneficiar|account|saved|list/i.test(t))
      if (msg) return `message "${msg}"`
      if (await this.otpContainerAndroid.isExisting().catch(() => false)) return 'otp'
      return ''
    }
    const steps: string[] = []
    let outcome = ''
    for (let step = 0; step < 4 && !outcome; step++) {
      await browser.waitUntil(async () => Boolean(outcome = await outcomeNow())
        || (!steps.includes('address') && await this.addressCountryRowAndroid.isExisting().catch(() => false))
        || await this.tryCompleteVopAndroid().catch(() => false), { timeout: 25000, interval: 1000 }).catch(() => {})
      if (outcome) break
      if (!steps.includes('address') && await this.addressCountryRowAndroid.isExisting().catch(() => false)) {
        steps.push('address')
        await this.fillBeneficiaryAddressUSAndroid({ addressLine1: '270 Park Avenue', city: 'New York', postCode: '10017' })
        continue
      }
      steps.push('wait')
    }
    if (!outcome) outcome = 'no refusal seen'
    console.log(`[TC5813] Android duplicate account outcome: ${outcome} after ${steps.join(' > ') || 'details'}; screen: ${(await this.screenTextsAndroid()).slice(0, 25).join(' | ')}`)
    if (outcome === 'otp') {
      await this.leaveBeneficiaryOtpAndroid()
      throw new Error(`TC5813: a US account number that is already saved (${details.account.slice(-4)}) reached SMS code verification (Android)`)
    }
    if (outcome === 'no refusal seen') throw new Error('TC5813: no duplicate refusal for an already saved account number (Android)')
  }
}
