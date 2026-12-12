import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import { waitForControlEnabled } from '../helpers/controlState.helper'

class PersonalDetailsPage extends BasePage {
  // ── Navigation entry points ───────────────────────────────────────────────

  private get userAvatarAndroid() {
    return $('(//*[@resource-id="home_button_userAvatar"] | //*[@resource-id="com.moneybase.qa:id/home_button_userAvatar"] | //*[@content-desc="home_button_userAvatar"])[1]')
  }

  private get moreTabIOS() {
    return $('~More')
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  private get settingsAndroid() {
    return $('(//*[@text="Settings" or @content-desc="Settings"]/ancestor::*[@clickable="true"][1] | //*[@text="Settings" or @content-desc="Settings"])[1]')
  }

  private get settingsIOS() {
    return $('~Settings')
  }

  // ── Personal Details row ──────────────────────────────────────────────────

  private get personalDetailsRowAndroid() {
    return $('(//*[@text="Personal Details" or @content-desc="Personal Details"]/ancestor::*[@clickable="true"][1] | //*[@text="Personal Details" or @content-desc="Personal Details"])[1]')
  }

  private get personalDetailsRowIOS() {
    return $('~Personal Details')
  }

  // ── Fields on Personal Details screen ────────────────────────────────────

  private fieldAndroid(label: string) {
    return $(`//*[@text="${label}" or @content-desc="${label}"]`)
  }

  private fieldIOS(label: string) {
    return $(`-ios predicate string:label == "${label}" OR name == "${label}" OR value CONTAINS "${label}"`)
  }

  private firstNameContainerAndroid() {
    // 2.28: Compose screen with personalDetails_* ids.
    return $('(//*[contains(@resource-id,"personalDetails_input_firstName")] | //*[@resource-id="com.moneybase.qa:id/textName"] | //*[@resource-id="com.moneybase.qa:id/layoutFirstName"])[1]')
  }

  private lastNameContainerAndroid() {
    return $('(//*[contains(@resource-id,"personalDetails_input_lastName")] | //*[@resource-id="com.moneybase.qa:id/textSurname"] | //*[@resource-id="com.moneybase.qa:id/layoutSurname"])[1]')
  }

  // ── Editable input fields ─────────────────────────────────────────────────

  private get firstNameInputAndroid() {
    return $('(//*[contains(@resource-id,"personalDetails_input_firstName")] | //*[@resource-id="com.moneybase.qa:id/textName"])[1]')
  }

  private get lastNameInputAndroid() {
    return $('(//*[contains(@resource-id,"personalDetails_input_lastName")] | //*[@resource-id="com.moneybase.qa:id/textSurname"])[1]')
  }

  // New iOS build: the name fields carry no First/Last label; they are the 1st and 2nd text fields after the mobile row.
  private get firstNameInputIOS() {
    return $('(//XCUIElementTypeTextField[contains(@label,"First") or contains(@name,"First")] | //XCUIElementTypeStaticText[@name="Mobile Number"]/following::XCUIElementTypeButton[1]/following::XCUIElementTypeTextField[1])[1]')
  }

  private get lastNameInputIOS() {
    return $('(//XCUIElementTypeTextField[contains(@label,"Last") or contains(@name,"Last")] | //XCUIElementTypeStaticText[@name="Mobile Number"]/following::XCUIElementTypeButton[1]/following::XCUIElementTypeTextField[2])[1]')
  }

  private get saveButtonAndroid() {
    // 2.28: personalDetails_button_save carries the enabled state; its "Save" label is a child text.
    return $('(//*[contains(@resource-id,"personalDetails_button_save")] | //*[@text="Save" or @content-desc="Save" or @text="Update" or @content-desc="Update"])[1]')
  }

  private get saveButtonIOS() {
    return $('-ios predicate string:label == "Save" OR label == "Update" OR name == "Save" OR name == "Update"')
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  async navigateToPersonalDetails() {
    if (browser.isIOS) {
      // New build: no More tab; More opens from Home's profile header and lists Personal Details directly.
      if (!(await this.moreTabIOS.isExisting().catch(() => false))) {
        const { default: home } = await import('./HomeScreenPage')
        await home.openIOSMoreMenu()
        const row = $('//XCUIElementTypeStaticText[(@name="Personal Details" or @label="Personal Details") and @visible="true"]')
        if (await row.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)) {
          await this.tap(row)
        } else {
          await this.tap(this.settingsIOS, 15000)
          await browser.pause(600)
          await this.tap(this.personalDetailsRowIOS, 15000)
        }
      } else {
        await this.tap(this.moreTabIOS, 15000)
        await browser.pause(600)
        await this.tap(this.settingsIOS, 15000)
        await browser.pause(600)
        await this.tap(this.personalDetailsRowIOS, 15000)
      }
    } else {
      const topMoreButtonShown = await this.userAvatarAndroid.isDisplayed().catch(() => false)

      if (topMoreButtonShown) {
        await this.tap(this.userAvatarAndroid)
        await browser.pause(600)

        const personalDetailsVisible = await this.personalDetailsRowAndroid.isDisplayed().catch(() => false)
        if (personalDetailsVisible) {
          await this.tap(this.personalDetailsRowAndroid, 15000)
        } else {
          await this.tap(this.settingsAndroid, 15000)
          await browser.pause(600)
          await this.tap(this.personalDetailsRowAndroid, 15000)
        }
      } else {
        await this.userAvatarAndroid.waitForExist({ timeout: 20000 })
        await this.tap(this.userAvatarAndroid)
        await browser.pause(1000)
        await this.tap(this.personalDetailsRowAndroid, 15000)
      }
    }
    await browser.pause(800)
  }

  // ── Verifications ─────────────────────────────────────────────────────────

  async verifyPersonalDetailsScreenVisible(timeout = 10000) {
    await browser.waitUntil(
      async () => {
        const el = browser.isIOS
          ? $('-ios predicate string:label == "Personal Details" OR name == "Personal Details"')
          : $('//*[@text="Personal Details" or @content-desc="Personal Details"]')
        return el.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: 'Personal Details screen title not visible' },
    )
  }

  async verifyFirstNameFieldVisible(timeout = 8000) {
    await browser.waitUntil(
      async () => {
        const el = browser.isIOS
          ? this.firstNameInputIOS
          : this.firstNameContainerAndroid()
        return el.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: 'First name field not visible on Personal Details' },
    )
  }

  async verifyLastNameFieldVisible(timeout = 8000) {
    await browser.waitUntil(
      async () => {
        const el = browser.isIOS
          ? this.lastNameInputIOS
          : this.lastNameContainerAndroid()
        return el.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: 'Last name field not visible on Personal Details' },
    )
  }

  /**
   * iOS: Email and Address sit below the fold on Personal Details; scroll down between checks and log the
   * screen if the field never shows.
   */
  private async waitForFieldIOS(selector: string, what: string, timeout: number) {
    const el = $(selector)
    const deadline = Date.now() + Math.max(timeout, 15000)
    for (let scroll = 0; Date.now() < deadline; scroll++) {
      if (await el.isDisplayed().catch(() => false)) return
      if (scroll < 4) await browser.execute('mobile: scroll', { direction: 'down' }).catch(() => {})
      await browser.pause(700)
    }
    const src = String(await browser.getPageSource().catch(() => ''))
    const texts = [...new Set([...src.matchAll(/ (?:name|label|value)="([^"]{1,60})"/g)].map((m) => m[1]))]
    console.log(`[PersonalDetails] ${what} not found (iOS); screen shows: ${texts.join(' | ').slice(0, 1500)}`)
    throw new Error(`${what} field not visible on Personal Details`)
  }

  async verifyEmailFieldVisible(timeout = 8000) {
    if (browser.isIOS) {
      return this.waitForFieldIOS('-ios predicate string:label CONTAINS[c] "Email" OR name CONTAINS[c] "Email" OR value CONTAINS "@"', 'Email', timeout)
    }
    await browser.waitUntil(
      async () => {
        const el = browser.isIOS
          ? $('-ios predicate string:label CONTAINS "Email" OR name CONTAINS "Email" OR label CONTAINS "email"')
          : $('(//*[contains(@resource-id,"personalDetails_input_email")] | //*[@resource-id="com.moneybase.qa:id/textEmail"] | //*[@resource-id="com.moneybase.qa:id/layoutEmail"])[1]')
        return el.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: 'Email field not visible on Personal Details' },
    )
  }

  async verifyAddressFieldVisible(timeout = 8000) {
    if (browser.isIOS) {
      // New iOS build: the address lines carry no "Address" label; line 1 is the 3rd text field after the mobile
      // row (after first and last name), above "Country of Residence".
      return this.waitForFieldIOS('(//XCUIElementTypeTextField[contains(@label,"Address") or contains(@name,"Address")] | //XCUIElementTypeStaticText[@name="Mobile Number"]/following::XCUIElementTypeButton[1]/following::XCUIElementTypeTextField[3][following::XCUIElementTypeStaticText[@name="Country of Residence"]])[1]', 'Address', timeout)
    }
    await browser.waitUntil(
      async () => {
        const el = browser.isIOS
          ? $('-ios predicate string:label CONTAINS "Address" OR name CONTAINS "Address"')
          : $('(//*[contains(@resource-id,"personalDetails_input_addressLine1")] | //*[@resource-id="com.moneybase.qa:id/textAddress1"] | //*[@resource-id="com.moneybase.qa:id/layoutAddressLine1"])[1]')
        return el.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: 'Address field not visible on Personal Details' },
    )
  }

  // ── Write operations ──────────────────────────────────────────────────────

  /**
   * Android 2.28: the name fields are tappable texts; a tap raises the "new Identity Document" confirmation, and only
   * after Confirm does an editable field take focus. Older builds edit the field directly. Returns the field to type in.
   */
  private async nameFieldForEditAndroid(field: ChainablePromiseElement) {
    if ((await field.getAttribute('class').catch(() => '')) === 'android.widget.EditText') return field
    await field.click()
    // 2.28 draws this confirmation in Compose, outside any classic dialog container.
    const confirm = $('//*[@text="Confirm" or @text="CONFIRM" or @text="Continue" or @text="CONTINUE"]')
    if (await confirm.waitForDisplayed({ timeout: 8000 }).then(() => true).catch(() => false)) await confirm.click()
    const id = (await field.getAttribute('resource-id').catch(() => '')) || 'personalDetails_input_'
    const focused = $(`(//*[contains(@resource-id,"${id}")]/descendant-or-self::android.widget.EditText | //android.widget.EditText[@focused="true"])[1]`)
    await focused.waitForDisplayed({ timeout: 10000, timeoutMsg: 'no editable name field after confirming the identity-document warning (Android)' })
    return focused
  }

  async editFirstName(value: string, timeout = 10000) {
    const field = browser.isIOS ? this.firstNameInputIOS : this.firstNameInputAndroid
    // iOS: the Email/Address checks scroll down; bring the name fields back on screen.
    for (let i = 0; browser.isIOS && i < 3 && !(await field.isDisplayed().catch(() => false)); i++) {
      await browser.execute('mobile: scroll', { direction: 'up' }).catch(() => {})
      await browser.pause(500)
    }
    await field.waitForDisplayed({ timeout })
    const input = browser.isIOS ? field : await this.nameFieldForEditAndroid(field)
    await input.clearValue()
    await input.setValue(value)
    await browser.hideKeyboard().catch(() => undefined)
  }

  async verifyNameEditRequiresConfirmation() {
    const field = browser.isIOS ? this.firstNameInputIOS : this.firstNameInputAndroid
    const alert = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeAlert"')
      : $('//*[@resource-id="android:id/parentPanel" or contains(@resource-id,":id/parentPanel") or @class="android.app.Dialog"]')
    const warning = browser.isIOS
      ? alert.$('.//XCUIElementTypeStaticText[contains(@label,"Identity Document") or contains(@label,"identity document")]')
      // 2.28 draws the notice in Compose, outside any dialog container: these Android selectors are screen-wide.
      : $('//*[contains(@text,"Identity Document") or contains(@text,"identity document")]')
    const cancel = browser.isIOS
      ? alert.$('.//XCUIElementTypeButton[@label="Cancel"]')
      : $('//*[@text="Cancel" or @text="CANCEL"]')
    const confirm = browser.isIOS
      ? alert.$('.//XCUIElementTypeButton[@label="Confirm" or @label="Continue"]')
      : $('//*[@text="Confirm" or @text="CONFIRM" or @text="Continue" or @text="CONTINUE"]')
    const readName = () => browser.isIOS ? field.getAttribute('value') : field.getText()
    await field.waitForDisplayed({ timeout: 10000 })
    const originalValue = await readName()

    await field.click()
    await warning.waitForDisplayed({ timeout: 10000 })
    await cancel.click()
    await (browser.isIOS ? alert : warning).waitForDisplayed({ reverse: true, timeout: 10000 })
    await browser.waitUntil(async () => !await browser.isKeyboardShown(), { timeout: 10000 })
    if ((await readName()) !== originalValue) throw new Error('Cancel changed the first name')

    await field.click()
    await warning.waitForDisplayed({ timeout: 10000 })
    await confirm.click()
    await (browser.isIOS ? alert : warning).waitForDisplayed({ reverse: true, timeout: 10000 })
    await field.waitForEnabled({ timeout: 10000 })
    // 2.28: the first name is an EditText before and after Confirm, and Confirm may only close the notice. The gate is
    // passed when the field then takes focus for editing (at once, or on the next tap) without the notice again.
    const editable = $('//*[contains(@resource-id,"personalDetails_input_firstName")]/descendant-or-self::android.widget.EditText[@focused="true"]')
    const editing = (timeout: number) => browser.waitUntil(async () => await browser.isKeyboardShown()
      || (browser.isAndroid && await editable.isExisting().catch(() => false)), { timeout }).then(() => true).catch(() => false)
    let ok = await editing(5000)
    if (!ok && browser.isAndroid) {
      await field.click()
      if (await warning.waitForDisplayed({ timeout: 3000 }).then(() => true).catch(() => false)) {
        throw new Error('TC2976: after Confirm, tapping the first name shows the identity-document notice again')
      }
      ok = await editing(10000)
    }
    if (!ok) throw new Error('TC2976: after Confirm the first name did not become editable (no focus, no keyboard)')
  }

  async verifyMobileEditCanBeCancelled() {
    const mobile = browser.isIOS
      // New iOS build: "Mobile Number" is a plain text and its edit control is the unlabeled icon button after it.
      ? $('(//XCUIElementTypeButton[contains(@name,"editMobile")] | //XCUIElementTypeCell[starts-with(@label,"Mobile Number") or starts-with(@label,"Phone Number")] | //XCUIElementTypeStaticText[@name="Mobile Number" or @name="Phone Number"]/following::XCUIElementTypeButton[1])[1]')
      // 2.27.0: the mobile row (layout_mobile_number) edits through its pencil icon, labelled "Mobile Number".
      : $('(//*[contains(@resource-id,"personalDetails_button_mobileNumber")] | //*[contains(@resource-id,"layout_mobile_number")]//*[contains(@resource-id,"icon_pencil")] | //*[contains(@resource-id,"editMobile") or contains(@resource-id,"editPhone")] | //*[@text="Mobile number" or @text="Mobile Number" or @text="Phone number"]/ancestor::*[@clickable="true"][1])[1]')
    await mobile.waitForDisplayed({ timeout: 10000 })
    // The pencil icon has no text, so compare the number field itself on Android.
    const numberField = browser.isIOS ? mobile : $('(//*[contains(@resource-id,"personalDetails_button_mobileNumber")] | //*[contains(@resource-id,"textInputLayout_mobileNumber") and not(contains(@resource-id,"CountryCode"))] | //*[contains(@resource-id,"editMobile")])[1]')
    const original = await numberField.getText().catch(() => '')
    await this.tap(mobile, 10000)

    {
      // New iOS build (and possibly Android 2.28): the edit opens a "Change Mobile" passcode screen instead of an
      // alert. Leaving it without the passcode is the cancel; the passcode is never entered, so the number cannot change.
      const gate = browser.isIOS
        ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "passcode" AND label CONTAINS[c] "mobile"')
        : $('//*[contains(translate(@text,"PASSCODE","passcode"),"passcode") and contains(translate(@text,"MOBILE","mobile"),"mobile")]')
      if (await gate.waitForExist({ timeout: browser.isIOS ? 10000 : 4000 }).then(() => true).catch(() => false)) {
        if (browser.isIOS) {
          const back = $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton | //XCUIElementTypeButton[@name="close" or @name="Back" or contains(@name,"button_close") or contains(@name,"button_back")])[1]')
          await this.tap(back, 10000)
        } else {
          await browser.back()
        }
        await gate.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC2977: the Change Mobile passcode screen did not close (iOS)' })
        await this.verifyPersonalDetailsScreenVisible()
        await mobile.waitForDisplayed({ timeout: 10000 })
        if (await numberField.getText().catch(() => '') !== original) throw new Error('TC2977: cancelling should leave the mobile row unchanged')
        return
      }
    }

    const alert = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeAlert"')
      : $('//*[@resource-id="android:id/parentPanel" or contains(@resource-id,":id/parentPanel") or @class="android.app.Dialog"]')
    const attribute = browser.isIOS ? '@label' : '@text'
    const lower = `translate(${attribute},"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")`
    // 2.27.0 says "Changing your mobile number will require you to validate your new number."
    const messageXPath = `//*[(contains(${lower},"verif") or contains(${lower},"valid")) and (contains(${lower},"mobile") or contains(${lower},"number"))]`
    const cancelXPath = `//*[translate(${attribute},"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="cancel"]`
    // Android 2.28 draws the confirmation in Compose, without the classic dialog container: search the whole screen.
    const inDialog = browser.isIOS || await alert.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)
    const message = inDialog ? alert.$(`.${messageXPath}`) : $(messageXPath)
    if (!await message.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)) {
      const shown = [...String(await browser.getPageSource()).matchAll(/(?:text|label|content-desc)="([^"]{2,80})"/g)].map((m) => m[1]).slice(0, 40).join(' | ')
      throw new Error(`TC2977: no "validate your new number" confirmation after tapping the mobile number; screen: ${shown}`)
    }
    const cancel = inDialog ? alert.$(`.${cancelXPath}`) : $(cancelXPath)
    await this.tap(cancel, 10000)
    await message.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.verifyPersonalDetailsScreenVisible()
    await mobile.waitForDisplayed({ timeout: 10000 })
    if (await numberField.getText().catch(() => '') !== original) throw new Error('TC2977: cancelling should leave the mobile row unchanged')
  }

  async editLastName(value: string, timeout = 10000) {
    const field = browser.isIOS ? this.lastNameInputIOS : this.lastNameInputAndroid
    await field.waitForDisplayed({ timeout })
    const input = browser.isIOS ? field : await this.nameFieldForEditAndroid(field)
    await input.clearValue()
    await input.setValue(value)
    await browser.hideKeyboard().catch(() => undefined)
  }

  async tapSave(timeout = 10000) {
    const btn = browser.isIOS ? this.saveButtonIOS : this.saveButtonAndroid
    await this.tap(btn, timeout)
    await browser.pause(1000)
  }

  async verifyFieldValue(expectedValue: string, timeout = 8000) {
    // iOS 2.26 returns to More after Save; reopen Personal Details from its row to read the saved fields.
    if (browser.isIOS) {
      const row = $('-ios predicate string:(name == "Personal Details" OR label == "Personal Details") AND visible == 1 AND type != "XCUIElementTypeNavigationBar"')
      const fieldShown = await $(`-ios predicate string:value == "${expectedValue}"`).isDisplayed().catch(() => false)
      if (!fieldShown && await row.isDisplayed().catch(() => false)) {
        await this.tap(row)
        await browser.pause(2000)
      }
    }
    await browser.waitUntil(
      async () => {
        const el = browser.isIOS
          ? $(`-ios predicate string:value == "${expectedValue}" OR label == "${expectedValue}"`)
          : $(`//*[@text="${expectedValue}" or @content-desc="${expectedValue}"]`)
        return el.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: `Value "${expectedValue}" not found on Personal Details screen` },
    )
  }

  /**
   * TC2975 (Android): the first name rejects a short or numeric value, shown as the field warning or a disabled Save.
   * Nothing is saved: the screen is left with Back and any discard prompt is accepted.
   */
  /** iOS: the first name is the first text field after the mobile number row (fields carry no First/Last label). */
  private get firstNameFieldAfterMobileIOS() {
    return $('(//XCUIElementTypeStaticText[@name="Mobile Number"]/following::XCUIElementTypeButton[1]/following::XCUIElementTypeTextField[1])[1]')
  }

  /**
   * TC2975 on iOS: a 1-character or numeric first name is rejected (an inline warning, or Save stays disabled).
   * The original name is typed back before leaving, so nothing changes even if the app saves on exit.
   */
  async verifyFirstNameValidationIOS() {
    const fresh = () => this.firstNameFieldAfterMobileIOS
    await fresh().waitForExist({ timeout: 15000, timeoutMsg: 'First name field not found on Personal Details (iOS)' })
    const original = String(await fresh().getAttribute('value'))
    await this.tap(fresh())
    await browser.pause(1500) // the edit-confirmation alert is accepted by BrowserStack
    const screenTexts = async () => (await $$('//XCUIElementTypeStaticText').map((t) => t.getAttribute('label').catch(() => ''))).map(String)
    const baseline = new Set(await screenTexts())
    const rejected = async (value: string) => {
      await fresh().clearValue().catch(() => {})
      await fresh().setValue(value)
      await browser.pause(1200)
      const warnings = (await screenTexts()).filter((t) => t && !baseline.has(t) && /name|character|letter|invalid|valid|only|minimum|at least/i.test(t))
      const save = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "Save" OR label == "Save")')
      const saveEnabled = String(await save.getAttribute('enabled').catch(() => 'true')) === 'true'
      const shown = String(await fresh().getAttribute('value').catch(() => ''))
      const texts = (await screenTexts()).filter((t) => t && !baseline.has(t))
      console.log(`[PersonalDetails] iOS first name "${value}": field shows "${shown}", new texts [${texts.join(' | ')}], warnings [${warnings.join(' | ')}], Save enabled ${saveEnabled}`)
      return warnings.length > 0 || !saveEnabled
    }
    try {
      if (!(await rejected('A'))) throw new Error('TC2975: a 1-character first name should be rejected (iOS)')
      if (!(await rejected('Ann3'))) throw new Error('TC2975: a first name with digits should be rejected (iOS)')
    } finally {
      await fresh().clearValue().catch(() => {})
      await fresh().setValue(original).catch(() => {})
      await browser.hideKeyboard().catch(() => undefined)
      const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "More" OR label == "More" OR name == "Back")')
      if (await back.isExisting().catch(() => false)) await this.tap(back).catch(() => {})
    }
  }

  private async isPersonalDetails228() {
    return browser.isAndroid && await $('//*[contains(@resource-id,"personalDetails_button_save") or contains(@resource-id,"personalDetails_input_firstName")]').isExisting().catch(() => false)
  }

  async verifyFirstNameValidationAndroid() {
    const field = this.firstNameInputAndroid
    const warning = $('//*[@resource-id="com.moneybase.qa:id/textNameWarning"]')
    const alert = $('//*[@resource-id="android:id/parentPanel" or contains(@resource-id,":id/parentPanel") or @class="android.app.Dialog"]')
    await field.waitForDisplayed({ timeout: 10000 })
    const original = await field.getText()
    let input = field
    if (await this.isPersonalDetails228()) {
      // 2.28: the name is a tappable text; Confirm on the identity-document notice opens an editable field.
      input = await this.nameFieldForEditAndroid(field)
    } else {
      await field.click()
      if (await alert.waitForDisplayed({ timeout: 8000 }).catch(() => false)) {
        await this.tap(alert.$('.//*[@text="Confirm" or @text="CONFIRM" or @text="Continue" or @text="CONTINUE"]'))
        await alert.waitForDisplayed({ reverse: true, timeout: 10000 })
      }
    }
    const rejected = async (value: string) => {
      const field = input
      await field.clearValue()
      await field.setValue(value)
      await browser.hideKeyboard().catch(() => undefined)
      await browser.pause(1000)
      const warningText = (await warning.isDisplayed().catch(() => false)) ? await warning.getText().catch(() => '') : ''
      const saveEnabled = (await this.saveButtonAndroid.getAttribute('enabled').catch(() => 'true')) === 'true'
      console.log(`[PersonalDetails] first name "${value}": warning "${warningText}", Save enabled ${saveEnabled}`)
      return warningText.trim().length > 0 || !saveEnabled
    }
    if (!(await rejected('A'))) throw new Error('TC2975: a 1-character first name should be rejected')
    if (!(await rejected('Ann3'))) throw new Error('TC2975: a first name with digits should be rejected')
    await input.clearValue()
    await input.setValue(original)
    await browser.hideKeyboard().catch(() => undefined)
    for (let i = 0; i < 3 && (await field.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
      const discard = $('//*[@resource-id="android:id/button2" or @text="Discard" or @text="DISCARD" or @text="Cancel" or @text="CANCEL" or @text="Leave" or @text="LEAVE"]')
      if (await discard.isDisplayed().catch(() => false)) await this.tap(discard)
    }
  }
  /**
   * TC3166 (Android 2.28): Mobile number → Confirm → current passcode opens "Enter your new mobile number".
   * Continue must stay disabled while the field is empty, also after typing a digit and deleting it.
   * Nothing is submitted; the screen is left with Back.
   */
  /** iOS 2.26: tap the mobile row, pass the "Change Mobile" passcode screen and wait for the new number screen. */
  private async openChangeMobileNumberIOS(pin: string, tc: string) {
    const mobile = $('(//XCUIElementTypeButton[contains(@name,"editMobile")] | //XCUIElementTypeCell[starts-with(@label,"Mobile Number") or starts-with(@label,"Phone Number")] | //XCUIElementTypeStaticText[@name="Mobile Number" or @name="Phone Number"]/following::XCUIElementTypeButton[1])[1]')
    await this.tap(mobile, 10000)
    const confirm = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Confirm" OR name == "Confirm")')
    if (await confirm.waitForExist({ timeout: 4000 }).then(() => true).catch(() => false)) await confirm.click()
    const key = (d: string) => $(`~loginKeyPad_${d}`)
    await key('1').waitForExist({ timeout: 15000, timeoutMsg: `${tc}: the mobile row did not open the passcode screen (iOS)` })
    for (const digit of pin.split('')) {
      await key(digit).click()
      await browser.pause(250)
    }
    await key('1').waitForExist({ timeout: 20000, reverse: true, timeoutMsg: `${tc}: the passcode did not open the Change Mobile number screen (iOS)` })
    const field = $('-ios predicate string:type == "XCUIElementTypeTextField" AND visible == 1')
    await field.waitForExist({ timeout: 15000, timeoutMsg: `${tc}: the new mobile number field was not found (iOS)` })
    const src = String(await browser.getPageSource())
    console.log(`[${tc}] iOS Change Mobile screen: ${[...src.matchAll(/<XCUIElementType(?:StaticText|Button|TextField) [^>]*?name="([^"]*)"[^>]*?(?:value="([^"]*)")?/g)].map((m) => m[2] ? `${m[1]}=${m[2]}` : m[1]).slice(0, 30).join(' | ')}`)
    return field
  }

  /** Lead TC5472 / TC3166 (iOS 2.26): Continue stays disabled while the new mobile number is empty. Nothing is submitted. */
  async verifyChangeMobileContinueDisabledWhenEmptyIOS(pin: string) {
    const field = await this.openChangeMobileNumberIOS(pin, 'TC3166')
    const value = String(await field.getAttribute('value').catch(() => '') || '')
    const placeholder = String(await field.getAttribute('placeholderValue').catch(() => '') || '')
    if (value && value !== placeholder && /\d{4,}/.test(value)) throw new Error(`TC3166: the new mobile number field should start empty (iOS), got "${value}"`)
    const continueBtn = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Continue" OR name == "Continue" OR name CONTAINS "button_continue")')
    await continueBtn.waitForExist({ timeout: 10000, timeoutMsg: 'TC3166: the Change Mobile screen has no Continue (iOS)' })
    if (String(await continueBtn.getAttribute('enabled')) === 'true') {
      await continueBtn.click()
      await browser.pause(2000)
      if (!(await field.isExisting().catch(() => false))) throw new Error('TC3166: Continue with an empty number left the Change Mobile screen (iOS)')
    }
    console.log('[TC3166] iOS Change Mobile: Continue does nothing while the number is empty')
  }

  async verifyChangeMobileContinueDisabledWhenEmptyAndroid(pin: string) {
    const mobile = $('//*[contains(@resource-id,"personalDetails_button_mobileNumber")]')
    await this.tap(mobile, 10000)
    const confirm = $('//*[@text="Confirm" or @content-desc="Confirm"]')
    await confirm.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3166: no "validate your new number" confirmation after tapping the mobile number' })
    await this.tap(confirm)
    await $('//*[contains(@resource-id,"pin_screen")]').waitForExist({ timeout: 15000, timeoutMsg: 'TC3166: Confirm did not open the current passcode screen' })
    for (const digit of pin.split('')) {
      await this.tap($(`//*[contains(@resource-id,"keypad_text_${digit}")]`))
      await browser.pause(250)
    }
    const screen = $('//*[contains(@resource-id,"changeMobileNumber_screen")]')
    await screen.waitForExist({ timeout: 20000, timeoutMsg: 'TC3166: the passcode did not open the Change Mobile number screen' })
    const input = $('//*[contains(@resource-id,"requestPhoneNumber_input_mobileNumber")]')
    await input.waitForExist({ timeout: 10000 })
    // The number field and Continue sit inside changeMobileNumber_screen (the header compose view only holds Back and the title).
    const field = $('//*[contains(@resource-id,"changeMobileNumber_screen")]//android.widget.EditText')
    const continueBtn = $('(//*[contains(@resource-id,"changeMobileNumber_screen")]//*[@text="Continue" or @content-desc="Continue"] | //*[@text="Continue" or @content-desc="Continue"])[1]')
    await field.waitForExist({ timeout: 10000, timeoutMsg: 'TC3166: the new mobile number field was not found' })
    if (((await field.getText().catch(() => '')) || '').replace(/Mobile Number/i, '').trim()) {
      throw new Error('TC3166: the new mobile number field should start empty')
    }
    await waitForControlEnabled(continueBtn, false, 'TC3166: Change Mobile Continue with an empty number')
    await field.click()
    await field.addValue('9')
    await browser.waitUntil(async () => (await field.getText().catch(() => '')).includes('9'), { timeout: 5000, timeoutMsg: 'TC3166: the typed digit did not appear in the field' })
    await field.clearValue()
    await browser.waitUntil(async () => !(await field.getText().catch(() => '')).includes('9'), { timeout: 5000, timeoutMsg: 'TC3166: the digit could not be deleted' })
    await waitForControlEnabled(continueBtn, false, 'TC3166: Change Mobile Continue after the number was deleted')
    await browser.hideKeyboard().catch(() => undefined)
    for (let i = 0; i < 3 && (await screen.isExisting().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
    }
    if (await screen.isExisting().catch(() => false)) throw new Error('TC3166: Back did not leave the Change Mobile screen')
  }
}

export default new PersonalDetailsPage()
