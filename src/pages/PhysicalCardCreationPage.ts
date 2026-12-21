import { loginPage } from './LoginPage'
import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import HomeScreenPage from './HomeScreenPage'
import OtpHelper from '../helpers/otp.helper'
import { AUTH } from '../data/credentials'
import { assertIOSOtpPhone, waitForIOSOtpOutcome } from '../helpers/iosOtp.helper'
import { navTab } from '../helpers/navTab'


class PhysicalCardCreationPage extends BasePage {
  /* =========================
   * ANDROID: HOME / ACCOUNT (Single vs Business)
   * ========================= */

  private get userAvatarBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/home_button_userAvatar"] | //*[contains(@resource-id,"home_button_userAvatar")] | //*[@content-desc="home_button_userAvatar"])[1]')
  }

  private get businessAccountLabelAndroid() {
    return $('//*[contains(@text,"Business") or contains(@content-desc,"Business")]')
  }

  private get singleAccountItemAndroid() {
    return $('//*[@content-desc="Single" or @text="Single"]')
  }

  private get singleAccountItemAndroidByText() {
    return $('//*[@text="Single" or @content-desc="Single"]')
  }

  private get homeRootAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/home_screen"] | //*[contains(@resource-id,"home_screen")] | //*[@content-desc="home_screen"])[1]')
  }

  private get cardsRootAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cards_screen"] | //*[contains(@resource-id,"cards_screen")] | //*[@content-desc="cards_screen"])[1]')
  }

  private get cardsRootIOS() {
    return $('-ios predicate string:name BEGINSWITH "CARDS_" OR name == "card_item_addCard" OR name == "cards_screen"')
  }

    /* =========================
   * ANDROID: blocking AlertDialog (AFTER switch only)
   * ========================= */

  

  private async dismissBlockingAlertAndroid(timeoutMs = 10000) {
    await this.dismissCommonAndroidAlert(timeoutMs).catch(() => false)
  }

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

  private get googlePayNotNowAndroid() {
    return $('//*[@text="Not Now" or @content-desc="Not Now"]')
  }

  private get googlePayPromoTitleAndroid() {
    return $('//*[contains(@text,"Google Pay") or contains(@content-desc,"Google Pay")]')
  }

  public async dismissGooglePayPromoAndroid(timeoutMs = 7000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const notNowShown = await this.googlePayNotNowAndroid.waitForExist({ timeout: 1500 }).catch(() => false)
    if (notNowShown) {
      await this.googlePayNotNowAndroid.click().catch(() => {})
      await this.googlePayNotNowAndroid.waitForExist({ reverse: true, timeout: timeoutMs }).catch(() => {})
      return
    }

    // If promo is not present at all — skip early
    const promoShown = await this.googlePayPromoTitleAndroid.isExisting().catch(() => false)
    if (!promoShown) return

    // Wait for the "Not Now" button and tap it
    const notNowReady = await this.googlePayNotNowAndroid
      .waitForExist({ timeout: timeoutMs })
      .catch(() => false)
    if (!notNowReady) return

    await this.googlePayNotNowAndroid.click().catch(() => {})
    await this.googlePayNotNowAndroid.waitForExist({ reverse: true, timeout: timeoutMs }).catch(() => {})
  }

  /* =========================
   * ANDROID: Account menu helpers + ensure Single
   * ========================= */

  /** Switch to Single if needed */
  private async ensureSingleAccountAndroid() {
    await this.ensureAndroidIndividualAccount()
  }

  // Backward-compatible alias (if referenced elsewhere)
  public async ensureSingleAccountAndroidFlow() {
    await this.ensureSingleAccountAndroid()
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

  /** PUBLIC: ensure account context = Individual (iOS) / Single (Android) */
  public async ensureIndividualAccount() {
    if (browser.isIOS) return this.ensureIndividualAccountIOS()
    if (browser.isAndroid) return this.ensureSingleAccountAndroid()
  }

  
  /* =========================
   * ANDROID LOCATORS
   * ========================= */

  private get cardsTabAndroid() {
    return navTab('Cards')
  }

  private get cardsTabIOS() {
    return navTab('Cards')
  }

  private get cardsTabIOSByPredicate() {
    return $('-ios predicate string:name == "Cards" OR label == "Cards" OR name == "ic card NavBar"')
  }

  private get cardsTabAndroidById() {
    return $('id=com.moneybase.qa:id/navigation_button_cards')
  }

  private get addNewCardBtnAndroid() {
  return $('(//*[@resource-id="com.moneybase.qa:id/cards_card_addNewCard"] | //*[contains(@resource-id,"cards_card_addNewCard")])[1]')
}

  private get addNewCardBtnIOS() {
    return $('~card_item_addCard')
  }

  private get addNewCardBtnIOSByText() {
    return $('//XCUIElementTypeStaticText[@name="Add Card" or @label="Add Card" or @value="Add Card"]/ancestor::XCUIElementTypeCell[1]')
  }

  private get addNewCardTextIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name == "Add Card" OR label == "Add Card" OR value == "Add Card")')
  }

  private get addNewCardPlusIOS() {
    return $('//XCUIElementTypeCell[@name="card_item_addCard"]//XCUIElementTypeImage[@name="plus.circle.fill" or @label="plus.circle.fill" or @label="add"]')
  }

  private get virtualCardTypeAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cardTypeSelection_card_virtualCard"] | //*[contains(@resource-id,"cardTypeSelection_card_virtualCard")])[1]')
  }

  private get physicalCardTypeAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cardTypeSelection_card_physicalCard"] | //*[contains(@resource-id,"cardTypeSelection_card_physicalCard")])[1]')
  }

  private get physicalCardTypeIOS() {
    return $('~addCard_button_physical')
  }

  private get physicalCardTypeIOSByText() {
    return $('-ios predicate string:(label CONTAINS[c] "Physical" OR name CONTAINS[c] "Physical" OR value CONTAINS[c] "Physical")')
  }

  private get physicalCardTypeIOSByContainer() {
    return $('//XCUIElementTypeStaticText[contains(@name,"Physical") or contains(@label,"Physical") or contains(@value,"Physical")]/ancestor::XCUIElementTypeOther[2]')
  }

  private get virtualCardTypeIOSByText() {
    return $('-ios predicate string:(label CONTAINS[c] "Virtual" OR name CONTAINS[c] "Virtual" OR value CONTAINS[c] "Virtual")')
  }

  private get confirmDesignBtnAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cardDesignSelection_button_confirm"] | //*[contains(@resource-id,"cardDesignSelection_button_confirm")])[1]')
  }

  private get confirmDesignBtnIOS() {
    return $('~addCardDesign_button_order')
  }

  private get orderPhysicalCardBtnAndroid() {
    return $('//*[@text="Order" or @content-desc="Order"]')
  }

  private get orderPhysicalCardBtnAndroidByXpath() {
    return $('//*[@text="Order"]/ancestor::android.view.View[@clickable="true"][1]')
  }

  private get cardDesignScreenAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cardDesignSelection_screen"] | //*[contains(@resource-id,"cardDesignSelection_screen")])[1]')
  }

  private get otpInputAndroid() {
    return $('//*[@resource-id="com.moneybase.qa:id/otp_input" or @resource-id="otp_input"]')
  }

  private get pinInputAndroidFocused() {
    return $('//android.widget.EditText[@focused="true"]')
  }

  private get pinInputAndroidFirst() {
    return $('(//android.widget.EditText)[1]')
  }

  private get otpLockedErrorAndroid() {
    return $('//*[contains(@text,"Too many attempts") or contains(@content-desc,"Too many attempts") or contains(@text,"temporarily locked") or contains(@content-desc,"temporarily locked")]')
  }

  private get closeSheetAndroid() {
    return $('~Close sheet')
  }

  private get closeSheetAndroidByXpath() {
    return $('//android.view.View[@content-desc="Close sheet"]')
  }

  private get closeButtonAndroid() {
    return $('//*[@text="Close" or @content-desc="Close"]')
  }

  private get closeButtonParentAndroid() {
    return $('//android.widget.TextView[@text="Close"]/parent::android.view.View[@clickable="true"]')
  }

  private get viewMyCardsBtnAndroid() {
    return $('//*[@text="View my Cards" or @content-desc="View my Cards"]')
  }

  private get cardAddedSuccessTextAndroid() {
    return $('//*[@text="Card added successfully" or @content-desc="Card added successfully"]')
  }

  private get confirmAddressBtnAndroid() {
    return $('//*[@text="Confirm Address" or @content-desc="Confirm Address"]')
  }

  private get confirmAddressBtnIOS() {
    return $('~cardDelivery_button_confirm')
  }

  private get addressLine1Android() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="Address Line 1"]]')
  }

  private get addressLine1IOS() {
    return $('~address_textInput_address1')
  }

  private get addressLine2Android() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="Address Line 2"]]')
  }

  private get addressLine2IOS() {
    return $('~address_textInput_address2')
  }

  private get cityAndroid() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="City"]]')
  }

  private get cityIOS() {
    return $('~address_textInput_city')
  }

  private get postCodeAndroid() {
    return $('//android.widget.EditText[.//android.widget.TextView[@text="Post Code"]]')
  }

  private get postCodeIOS() {
    return $('~address_textInput_postCode')
  }

  private get freezeButtonAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cards_button_freeze"] | //*[contains(@resource-id,"cards_button_freeze")] | //*[@content-desc="cards_button_freeze"])[1]')
  }

  private get freezeButtonIOS() {
    // New iOS build: the Freeze action is a "Freeze" text under the card, without the cards_button_freeze id.
    return $('(//*[@name="cards_button_freeze"] | //XCUIElementTypeButton[.//XCUIElementTypeStaticText[@name="Freeze"]] | //XCUIElementTypeStaticText[@name="Freeze"])[1]')
  }

  private get freezeTextAndroid() {
    return $('//*[@text="Freeze" or @content-desc="Freeze"]')
  }

  private get unfreezeTextAndroid() {
    return $('//*[@text="Unfreeze" or @content-desc="Unfreeze"]')
  }

  private get physicalCardItemAndroid() {
    return $('(//*[contains(@text,"Physical") or contains(@content-desc,"Physical")]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get activeCardItemAndroid() {
    return $('(//*[contains(@text,"Active") or contains(@content-desc,"Active")]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get maskedCardItemAndroid() {
    return $('(//*[contains(@text,"****") or contains(@text,"••") or contains(@content-desc,"****") or contains(@content-desc,"••")]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get physicalCardItemIOS() {
    return $('-ios class chain:**/XCUIElementTypeCell[`label CONTAINS "Physical" OR name CONTAINS "Physical"`]')
  }

  private get activeCardItemIOS() {
    return $('-ios class chain:**/XCUIElementTypeCell[`label CONTAINS "Active" OR name CONTAINS "Active"`]')
  }

  private get maskedCardItemIOS() {
    return $('-ios class chain:**/XCUIElementTypeCell[`label CONTAINS "****" OR name CONTAINS "****" OR label CONTAINS "••" OR name CONTAINS "••"`]')
  }

  private get cardSearchFieldIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeSearchField" AND (label == "Search" OR name == "Search" OR value == "Search")')
  }

  private get unfreezeButtonIOS() {
    return $('(//*[@name="cards_button_unfreeze"] | //XCUIElementTypeButton[.//XCUIElementTypeStaticText[@name="Unfreeze"]] | //XCUIElementTypeStaticText[@name="Unfreeze"])[1]')
  }

  private get blockButtonIOS() {
    return $('~cards_button_block')
  }

  private get blockButtonIOSByText() {
    return $('~Block')
  }

  private get blockConfirmButtonIOS() {
    return $('-ios class chain:**/XCUIElementTypeButton[name == "Block"]')
  }

  private get reportButtonAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/cards_button_report"] | //*[contains(@resource-id,"cards_button_report")] | //*[@content-desc="cards_button_report"] | //*[starts-with(@text,"Report") and not(ancestor::*[contains(@resource-id,"cards_pager")])])[1]')
  }

  private get blockButtonAndroid() {
    return $('//*[contains(@text,"Block") or contains(@text,"BLOCK") or contains(@content-desc,"Block") or contains(@content-desc,"BLOCK")]')
  }

  private get confirmBlockButtonAndroid() {
    return $('//*[@resource-id="android:id/button1"]')
  }

  private get blockedSuccessTextAndroid() {
    return $('//*[@text="Your card has been blocked." or @content-desc="Your card has been blocked."]')
  }

  private get otpEntryIOS() {
    return $('~OTP_entry_0')
  }

  private get otpTextViewIOS() {
    return $('-ios class chain:**/XCUIElementTypeTextView')
  }

  private get applePayProposalCloseBtnIOS() {
    return $('~applePayProposal_button_close')
  }

  /* =========================
   * PRIVATE HELPERS
   * ========================= */

  private async isSyncIndicatorVisibleAndroid() {
    if (!browser.isAndroid) return false
    const indicators = await $$('//android.widget.ProgressBar')
    for (const el of indicators) {
      if (await el.isDisplayed().catch(() => false)) return true
    }
    return false
  }

  private async isSyncIndicatorVisibleIOS() {
    if (!browser.isIOS) return false
    const indicators = await $$('-ios class chain:**/XCUIElementTypeActivityIndicator')
    for (const el of indicators) {
      if (await el.isDisplayed().catch(() => false)) return true
    }
    return false
  }

  private async waitForSyncToFinishAndroid(timeoutMs = 60000, pollMs = 1000) {
    if (!browser.isAndroid) return
    await browser.switchContext('NATIVE_APP').catch(() => {})
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      if (!(await this.isSyncIndicatorVisibleAndroid())) return
      await browser.pause(pollMs)
    }
  }

  private async waitForSyncToFinishIOS(timeoutMs = 60000, pollMs = 1000) {
    if (!browser.isIOS) return
    await browser.switchContext('NATIVE_APP').catch(() => {})
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      if (!(await this.isSyncIndicatorVisibleIOS())) return
      await browser.pause(pollMs)
    }
  }

  private async waitForFreezeReadyAndroid(timeoutMs = 60000, pollMs = 1000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    await this.waitForSyncToFinishAndroid(timeoutMs, pollMs)

    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const freezeShown = await this.freezeTextAndroid.isDisplayed().catch(() => false)
      const unfreezeShown = await this.unfreezeTextAndroid.isDisplayed().catch(() => false)
      if (freezeShown || unfreezeShown) return
      await browser.pause(pollMs)
    }
  }

  private async waitForFreezeReadyIOS(timeoutMs = 60000, pollMs = 1000) {
    if (!browser.isIOS) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    await this.waitForSyncToFinishIOS(timeoutMs, pollMs)

    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const freezeShown = await this.freezeButtonIOS.isExisting().catch(() => false)
      const unfreezeShown = await this.unfreezeButtonIOS.isExisting().catch(() => false)
      if (freezeShown || unfreezeShown) return
      await browser.pause(pollMs)
    }
  }

  private async tapFirstIOSCandidate(candidates: Array<ReturnType<typeof $>>, label: string, timeoutMs = 20000) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      for (const candidate of candidates) {
        const shown = await candidate.isExisting().catch(() => false)
        if (!shown) continue
        await this.tap(candidate)
        return
      }
      await browser.pause(500)
    }

    throw new Error(`${label} did not appear`)
  }

  private async tapIOSCenter(el: ReturnType<typeof $>, timeoutMs = 20000) {
    await el.waitForExist({ timeout: timeoutMs })
    const loc = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: tap', {
      x: Math.round(loc.x + size.width / 2),
      y: Math.round(loc.y + size.height / 2),
    })
  }

  private async isCardTypeSelectionVisibleIOS() {
    const candidates = [
      this.physicalCardTypeIOS,
      this.physicalCardTypeIOSByContainer,
      this.physicalCardTypeIOSByText,
      this.virtualCardTypeIOSByText,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.isDisplayed().catch(() => false)
      if (shown) return true
      const exists = await candidate.isExisting().catch(() => false)
      if (exists) return true
    }

    return false
  }

  private async waitForCardTypeSelectionIOS(timeoutMs = 3000) {
    return browser
      .waitUntil(async () => await this.isCardTypeSelectionVisibleIOS(), {
        timeout: timeoutMs,
        interval: 300,
      })
      .then(() => true)
      .catch(() => false)
  }

  private async typeOtpAndroid(value: string) {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const candidates = [
      this.otpInputAndroid,
      this.pinInputAndroidFocused,
      this.pinInputAndroidFirst,
    ]

    await browser.waitUntil(
      async () => {
        for (const el of candidates) {
          if (await el.isDisplayed().catch(() => false)) return true
        }
        return false
      },
      {
        timeout: 20000,
        interval: 400,
        timeoutMsg: 'PIN/OTP input did not appear on Android',
      }
    )

    let target: ChainablePromiseElement | null = null
    for (const el of candidates) {
      if (await el.isDisplayed().catch(() => false)) {
        target = el
        break
      }
    }

    if (!target) {
      throw new Error('PIN/OTP input did not appear on Android')
    }

    await this.tap(target)
    // Paste the code: typing drops digits in 2.28 Compose code fields.
    await this.pasteOtpAndroid(target, value)
  }

  private async closeCardSheetAndroid(timeoutMs = 60000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})
    let otpLockedSeen = await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)
    if (otpLockedSeen) {
      throw new Error('OTP step blocked (Android): Too many attempts. Account is temporarily locked')
    }

    await browser.waitUntil(
      async () => {
        otpLockedSeen = await this.otpLockedErrorAndroid.isDisplayed().catch(() => false)
        if (otpLockedSeen) return true

        const errorDialog = await $('//*[@resource-id="com.moneybase.qa:id/alertTitle"]').isDisplayed().catch(() => false)
        if (errorDialog) {
          await $('//*[@resource-id="android:id/button1"]').click().catch(() => {})
          return false
        }
        const closeSheetExists = await this.closeSheetAndroid.isDisplayed().catch(() => false)
          || await this.closeSheetAndroid.isExisting().catch(() => false)
        const closeSheetAltExists = await this.closeSheetAndroidByXpath.isDisplayed().catch(() => false)
          || await this.closeSheetAndroidByXpath.isExisting().catch(() => false)
        const closeButtonVisible = await this.closeButtonAndroid.isDisplayed().catch(() => false)
        const viewMyCardsVisible = await this.viewMyCardsBtnAndroid.isDisplayed().catch(() => false)
        const successVisible = await this.cardAddedSuccessTextAndroid.isDisplayed().catch(() => false)
        const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
          || await this.cardsRootAndroid.isExisting().catch(() => false)
        const freezeShown = await this.freezeButtonAndroid.isDisplayed().catch(() => false)
        const reportShown = await this.reportButtonAndroid.isDisplayed().catch(() => false)
        return closeSheetExists || closeSheetAltExists || closeButtonVisible || viewMyCardsVisible || successVisible || cardsShown || freezeShown || reportShown
      },
      {
        timeout: timeoutMs,
        interval: 500,
        timeoutMsg: 'Close sheet not visible in time',
      }
    )

    if (otpLockedSeen) {
      throw new Error('OTP step blocked (Android): Too many attempts. Account is temporarily locked')
    }

    const tapCenter = async (el: ChainablePromiseElement) => {
      const target = await el
      const location = await target.getLocation()
      const size = await target.getSize()
      const x = Math.round(location.x + size.width / 2)
      const y = Math.round(location.y + size.height / 2)
      await browser.execute('mobile: clickGesture', { x, y }).catch(async () => {
        await target.click()
      })
    }

    let tappedControl = false
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const closeButtonParentVisible = await this.closeButtonParentAndroid.isDisplayed().catch(() => false)
      const closeButtonVisible = await this.closeButtonAndroid.isDisplayed().catch(() => false)
      const viewMyCardsVisible = await this.viewMyCardsBtnAndroid.isDisplayed().catch(() => false)
      const closeSheetVisible = await this.closeSheetAndroid.isDisplayed().catch(() => false)
        || await this.closeSheetAndroid.isExisting().catch(() => false)
      const closeSheetAltVisible = await this.closeSheetAndroidByXpath.isDisplayed().catch(() => false)
        || await this.closeSheetAndroidByXpath.isExisting().catch(() => false)
      const successVisible = await this.cardAddedSuccessTextAndroid.isDisplayed().catch(() => false)
      const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
        || await this.cardsRootAndroid.isExisting().catch(() => false)
      const freezeShown = await this.freezeButtonAndroid.isDisplayed().catch(() => false)
      const reportShown = await this.reportButtonAndroid.isDisplayed().catch(() => false)
      const addNewShown = await this.addNewCardBtnAndroid.isDisplayed().catch(() => false)

      if (!closeSheetVisible && !closeSheetAltVisible && !closeButtonParentVisible && !closeButtonVisible && !viewMyCardsVisible && !successVisible) {
        if (cardsShown || freezeShown || reportShown || addNewShown) return
      }

      if (closeButtonParentVisible) {
        await tapCenter(this.closeButtonParentAndroid)
        tappedControl = true
      } else if (closeButtonVisible) {
        await tapCenter(this.closeButtonAndroid)
        tappedControl = true
      } else if (viewMyCardsVisible) {
        await tapCenter(this.viewMyCardsBtnAndroid)
        tappedControl = true
      } else if (closeSheetVisible) {
        await tapCenter(this.closeSheetAndroid)
        tappedControl = true
      } else if (closeSheetAltVisible) {
        await tapCenter(this.closeSheetAndroidByXpath)
        tappedControl = true
      } else if (cardsShown || freezeShown || reportShown || addNewShown) {
        return
      } else if (!successVisible) {
        break
      }

      await browser.pause(1000)
    }

    if (!tappedControl) throw new Error('Close sheet controls not found')

    await browser.waitUntil(
      async () => {
        const closeSheetStill = await this.closeSheetAndroid.isDisplayed().catch(() => false)
        const closeSheetAltStill = await this.closeSheetAndroidByXpath.isDisplayed().catch(() => false)
        const closeButtonStill = await this.closeButtonAndroid.isDisplayed().catch(() => false)
        const viewMyCardsStill = await this.viewMyCardsBtnAndroid.isDisplayed().catch(() => false)
        const successStill = await this.cardAddedSuccessTextAndroid.isDisplayed().catch(() => false)
        const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
          || await this.cardsRootAndroid.isExisting().catch(() => false)
        const freezeShown = await this.freezeButtonAndroid.isDisplayed().catch(() => false)
        const reportShown = await this.reportButtonAndroid.isDisplayed().catch(() => false)
        const addNewShown = await this.addNewCardBtnAndroid.isDisplayed().catch(() => false)
        return !closeSheetStill && !closeSheetAltStill && !closeButtonStill && !viewMyCardsStill && !successStill && (cardsShown || freezeShown || reportShown || addNewShown)
      },
      {
        timeout: timeoutMs,
        interval: 500,
        timeoutMsg: 'Card sheet did not close in time',
      }
    )
  }

  private async cleanupExistingCardAndroid(timeoutMs = 20000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})
    const hasExistingCard = await browser.waitUntil(
      async () => {
        const freezeShown = await this.freezeButtonAndroid.isDisplayed().catch(() => false)
        const reportShown = await this.reportButtonAndroid.isDisplayed().catch(() => false)
        const addNewShown = await this.addNewCardBtnAndroid.isDisplayed().catch(() => false)
        if (freezeShown || reportShown) return true
        if (addNewShown) return false
        return false
      },
      {
        timeout: 8000,
        interval: 500,
        timeoutMsg: 'Card screen readiness timeout',
      }
    ).catch(() => false)

    if (!hasExistingCard) return

    await this.reportAndBlockCardAndroid(timeoutMs).catch(async (error: Error) => {
      // The Cards screen can reset to Add New Card; that state is ready for a new card.
      if (!await this.addNewCardBtnAndroid.isDisplayed().catch(() => false)) throw error
      console.warn('[PhysicalCard] Existing card cleanup ended on Add New Card:', error.message)
    })
    await this.cardsRootAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})
    await this.addNewCardBtnAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})
  }

  private async freezeAndUnfreezeCardAndroid(timeoutMs = 60000) {
    if (!browser.isAndroid) return

    await this.waitForFreezeReadyAndroid(timeoutMs)
    await this.freezeButtonAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})
    const canFreeze = await this.freezeTextAndroid.isDisplayed().catch(() => false)
    if (!canFreeze) return

    await this.tap(this.freezeButtonAndroid)
    await this.unfreezeTextAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})

    await this.tap(this.freezeButtonAndroid)
    await this.unfreezeTextAndroid.waitForDisplayed({ reverse: true, timeout: timeoutMs }).catch(() => {})
    await this.freezeTextAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})
  }

  private async closeApplePayProposalIOS(timeoutMs = 10000) {
    if (!browser.isIOS) return
    const shown = await this.applePayProposalCloseBtnIOS.waitForExist({ timeout: timeoutMs }).catch(() => false)
    if (!shown) return
    await this.tap(this.applePayProposalCloseBtnIOS)
    await this.applePayProposalCloseBtnIOS.waitForExist({ reverse: true, timeout: timeoutMs }).catch(() => {})
  }

  private async typeOtpIOS(value: string) {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    const otpShown = await this.otpEntryIOS.waitForExist({ timeout: 5000 }).catch(() => false)
    if (otpShown) {
      await this.tap(this.otpEntryIOS)
      await this.otpEntryIOS.addValue(value)
      return
    }

    await this.otpTextViewIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.otpTextViewIOS)
    let typed = true
    for (const digit of value) {
      const ok = await this.otpTextViewIOS.addValue(digit).then(() => true).catch(() => false)
      if (!ok) {
        typed = false
        break
      }
    }
    if (!typed) {
      await browser.execute('mobile: type', { text: value }).catch(() => {})
    }
  }

  private async waitForOtpEntryIOS(timeoutMs = 40000) {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      if (await this.otpEntryIOS.isExisting().catch(() => false)) return
      if (await this.otpTextViewIOS.isExisting().catch(() => false)) return

      const confirmShown = await this.confirmAddressBtnIOS.isExisting().catch(() => false)
      if (confirmShown) {
        await this.tap(this.confirmAddressBtnIOS)
      }

      await browser.pause(500)
    }

    await this.otpEntryIOS.waitForExist({ timeout: 5000 })
  }

  private async confirmPinIOS(timeoutMs = 15000) {
    await this.confirmAddressBtnIOS.waitForExist({ timeout: timeoutMs }).catch(() => {})
    if (await this.confirmAddressBtnIOS.isExisting().catch(() => false)) {
      await this.tap(this.confirmAddressBtnIOS)
    }
  }

  private async blockCardIOS(timeoutMs = 20000) {
    if (!browser.isIOS) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    let blockButton = await this.getIOSBlockButton(timeoutMs)
    if (blockButton) {
      await this.tap(blockButton)

      const confirmShown = await this.blockConfirmButtonIOS.waitForExist({ timeout: timeoutMs }).catch(() => false)
      if (confirmShown) {
        await this.tap(this.blockConfirmButtonIOS)
      } else {
        blockButton = await this.getIOSBlockButton(timeoutMs)
        if (blockButton && await blockButton.isDisplayed().catch(() => false)) {
          await this.tap(blockButton)
        }
      }
    }

    await this.assertCardsAfterDeletionIOS(20000)
  }

  private async getIOSBlockButton(timeoutMs = 10000): Promise<ChainablePromiseElement | null> {
    const candidates = [
      this.blockButtonIOS,
      this.blockButtonIOSByText,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.waitForExist({ timeout: timeoutMs }).catch(() => false)
      if (shown) return candidate
    }

    return null
  }

  private async isIOSCardsSurfaceVisible() {
    if (!browser.isIOS) return false

    const addCardShown = await this.addNewCardBtnIOS.isExisting().catch(() => false)
    const addCardByTextShown = await this.addNewCardBtnIOSByText.isExisting().catch(() => false)
    const addCardTextShown = await this.addNewCardTextIOS.isExisting().catch(() => false)
    const freezeShown = await this.freezeButtonIOS.isExisting().catch(() => false)
    const unfreezeShown = await this.unfreezeButtonIOS.isExisting().catch(() => false)
    const physicalShown = await this.physicalCardItemIOS.isExisting().catch(() => false)
    const activeShown = await this.activeCardItemIOS.isExisting().catch(() => false)
    const maskedShown = await this.maskedCardItemIOS.isExisting().catch(() => false)

    return addCardShown || addCardByTextShown || addCardTextShown || freezeShown || unfreezeShown || physicalShown || activeShown || maskedShown
  }

  private async getDisplayedIOSCardListItem(): Promise<WebdriverIO.Element | null> {
    if (!browser.isIOS) return null

    const explicitCandidates = [
      this.physicalCardItemIOS,
      this.activeCardItemIOS,
      this.maskedCardItemIOS,
    ]

    for (const candidate of explicitCandidates) {
      const shown = await candidate.isExisting().catch(() => false)
      if (shown) return (await candidate) as unknown as WebdriverIO.Element
    }

    const cells = await $$('-ios class chain:**/XCUIElementTypeCell')
    for (const cell of cells) {
      const shown = await cell.isExisting().catch(() => false)
      if (!shown) continue

      const label = await cell.getAttribute('label').catch(async () => await cell.getText().catch(() => ''))
      const name = await cell.getAttribute('name').catch(() => '')
      const descriptor = `${label} ${name}`.toLowerCase()

      if (!descriptor.trim()) continue
      if (descriptor.includes('search')) continue
      if (descriptor.includes('add') && descriptor.includes('card')) continue
      if (descriptor === 'cards') continue
      if (descriptor.includes('story position')) continue

      const looksLikeCard =
        descriptor.includes('physical') ||
        descriptor.includes('active') ||
        descriptor.includes('freeze') ||
        descriptor.includes('unfreeze') ||
        descriptor.includes('****') ||
        descriptor.includes('••')

      if (looksLikeCard) return cell
    }

    return null
  }

  private async reportAndBlockCardAndroid(timeoutMs = 15000) {
    if (!browser.isAndroid) return

    if (!(await this.cardsRootAndroid.isDisplayed().catch(() => false))) {
      await this.openCardsTabAndroid()
    }

    await browser.switchContext('NATIVE_APP').catch(() => {})

    // 2.28 keeps ROG's approved virtual card in the same pager and may select it. Freeze/Report act on
    // the selected card, so select the physical card first and never act on anything else.
    const physicalCard = $('//*[contains(@content-desc,"Physical card")]')
    if (await physicalCard.isExisting().catch(() => false)) {
      const selectedPhysical = $('//*[starts-with(@content-desc,"Selected") and contains(@content-desc,"Physical card")]')
      // The next card peeks at the screen edge and does not react to taps; swipe the pager to it.
      const pager = $('//*[contains(@resource-id,"cards_pager_cards")]')
      for (let i = 0; i < 6 && !await selectedPhysical.isExisting().catch(() => false); i++) {
        const loc = await pager.getLocation()
        const size = await pager.getSize()
        const y = Math.round(loc.y + size.height / 2)
        const toLeft = i < 3
        const fromX = Math.round(loc.x + size.width * (toLeft ? 0.85 : 0.15))
        const toX = Math.round(loc.x + size.width * (toLeft ? 0.15 : 0.85))
        await browser.performActions([{
          type: 'pointer', id: 'finger-card-pager', parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x: fromX, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pointerMove', duration: 350, x: toX, y },
            { type: 'pointerUp', button: 0 },
          ],
        }])
        await browser.releaseActions().catch(() => {})
        await browser.pause(1200)
      }
      if (!await selectedPhysical.isExisting().catch(() => false)) {
        throw new Error('Could not select the physical card in the Cards pager; refusing to freeze/report')
      }
    } else if (await $('//*[contains(@content-desc,"Virtual card")]').isExisting().catch(() => false)) {
      throw new Error('Only a virtual card is listed; refusing to freeze/report it (physical card cleanup)')
    }

    await this.waitForFreezeReadyAndroid(timeoutMs)
    const freezeShown = await this.freezeButtonAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => false)
    if (freezeShown) {
      await this.tap(this.freezeButtonAndroid, timeoutMs)
      // Wait briefly for freeze to take effect before checking report button
      await browser.pause(1500)
    }

    let reportShown = await this.reportButtonAndroid.waitForDisplayed({ timeout: 5000 }).catch(() => false)
    // 2.28 moved Report under "More".
    const moreBtn = $('//*[contains(@resource-id,"cards_button_more")]')
    if (!reportShown && await moreBtn.isDisplayed().catch(() => false)) {
      await this.tap(moreBtn).catch(() => {})
      reportShown = await this.reportButtonAndroid.waitForDisplayed({ timeout: 10000 }).catch(() => false)
    }

    // Fallback: if report button still not visible — navigate Home → Cards to force UI refresh
    if (!reportShown) {
      console.log('[PhysicalCard] report button not visible, navigating Home → Cards to refresh...')
      const homeTab = $('//*[@resource-id="com.moneybase.qa:id/navigation_button_home"]')
      const homeTabA11y = navTab('Home')
      if (await homeTab.isDisplayed().catch(() => false)) {
        await homeTab.click().catch(() => {})
      } else if (await homeTabA11y.isDisplayed().catch(() => false)) {
        await homeTabA11y.click().catch(() => {})
      }
      await this.homeRootAndroid.waitForDisplayed({ timeout: 10000 }).catch(() => {})
      await browser.pause(1000)
      await this.openCardsTabAndroid()
      await this.waitForFreezeReadyAndroid(timeoutMs)
      // After re-open, wait report directly (without tapping More)
      await this.reportButtonAndroid.waitForDisplayed({ timeout: timeoutMs })
    }

    await this.tap(this.reportButtonAndroid, timeoutMs)

    await this.blockButtonAndroid.waitForDisplayed({ timeout: timeoutMs })
    await this.tap(this.blockButtonAndroid, timeoutMs)

    await this.blockedSuccessTextAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})

    const viewMyCardsShown = await this.viewMyCardsBtnAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => false)
    if (viewMyCardsShown) {
      await this.tap(this.viewMyCardsBtnAndroid)
      await this.cardsRootAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => {})
    }

    await this.assertCardsAfterDeletionAndroid(timeoutMs)
  }

  private async assertCardsAfterDeletionAndroid(timeoutMs = 15000) {
    if (!browser.isAndroid) return
    await this.cardsRootAndroid.waitForDisplayed({ timeout: timeoutMs })

    const addNewShown = await this.addNewCardBtnAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => false)
    if (addNewShown) return

    // Fallback: backend/card-state sync can lag; refresh Cards surface via Home tab
    console.log('[PhysicalCard] add new card not visible after deletion, navigating Home → Cards to refresh...')

    const homeTab = $('//*[@resource-id="com.moneybase.qa:id/navigation_button_home"]')
    const homeTabA11y = navTab('Home')

    if (await homeTab.isDisplayed().catch(() => false)) {
      await homeTab.click().catch(() => {})
    } else if (await homeTabA11y.isDisplayed().catch(() => false)) {
      await homeTabA11y.click().catch(() => {})
    }

    await this.homeRootAndroid.waitForDisplayed({ timeout: 10000 }).catch(() => {})
    await browser.pause(1000)

    await this.openCardsTabAndroidCurrentAccount()
    await this.cardsRootAndroid.waitForDisplayed({ timeout: timeoutMs })
    await this.addNewCardBtnAndroid.waitForDisplayed({ timeout: timeoutMs })
  }

  private async assertCardsAfterDeletionIOS(timeoutMs = 15000) {
    if (!browser.isIOS) return
    await this.cardsRootIOS.waitForExist({ timeout: timeoutMs })
    await this.addNewCardBtnIOS.waitForExist({ timeout: timeoutMs })
  }

  /* =========================
   * PUBLIC FLOW
   * ========================= */

  public async openCardsTabAndroid() {
    if (!browser.isAndroid) return
    await this.ensureSingleAccountAndroid()
    await this.openCardsTabAndroidCurrentAccount()
  }

  public async openCardsTabAndroidCurrentAccount() {
    if (!browser.isAndroid) return

    await browser.pause(700)
    await browser.switchContext('NATIVE_APP').catch(() => {})
    await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
    await this.dismissBlockingAlertAndroid(3000)
    await this.dismissGooglePayPromoAndroid(7000)
    await browser.pause(1000) // Wait for UiAutomator2 to stabilize after login
    await this.cardsTabAndroid.waitForDisplayed({ timeout: 20000 }).catch(async () => {
      await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
      await this.dismissBlockingAlertAndroid(3000)
      await this.dismissGooglePayPromoAndroid(7000)
      await this.cardsTabAndroidById.waitForDisplayed({ timeout: 20000 })
    })

    if (await this.cardsTabAndroid.isDisplayed().catch(() => false)) {
      await this.tap(this.cardsTabAndroid)
    } else {
      await this.tap(this.cardsTabAndroidById)
    }

    await this.cardsRootAndroid.waitForDisplayed({ timeout: 20000 }).catch(async () => {
      if (await this.cardsTabAndroidById.isDisplayed().catch(() => false)) {
        await this.tap(this.cardsTabAndroidById)
      } else if (await this.cardsTabAndroid.isDisplayed().catch(() => false)) {
        await this.tap(this.cardsTabAndroid)
      }
      await this.cardsRootAndroid.waitForDisplayed({ timeout: 20000 })
    })
  }

  public async openActivePhysicalCardDetailsAndroid(timeoutMs = 60000) {
    if (!browser.isAndroid) return

    if (!(await this.cardsRootAndroid.isDisplayed().catch(() => false))) {
      await this.openCardsTabAndroidCurrentAccount()
    }

    await this.waitForSyncToFinishAndroid(timeoutMs)
    if (await this.freezeButtonAndroid.isDisplayed().catch(() => false)) return
    if (await this.unfreezeTextAndroid.isDisplayed().catch(() => false)) return

    const candidates = [
      this.physicalCardItemAndroid,
      this.activeCardItemAndroid,
      this.maskedCardItemAndroid,
    ]

    for (const candidate of candidates) {
      const shown = await candidate.waitForDisplayed({ timeout: 3000 }).catch(() => false)
      if (!shown) continue

      await this.tap(candidate)
      await this.waitForFreezeReadyAndroid(timeoutMs)
      return
    }

    throw new Error('Active physical card was not found on Android Cards screen')
  }

  public async freezeAndUnfreezeActivePhysicalCardAndroid(timeoutMs = 60000) {
    if (!browser.isAndroid) return

    await this.openActivePhysicalCardDetailsAndroid(timeoutMs)
    await this.waitForFreezeReadyAndroid(timeoutMs)

    const alreadyFrozen = await this.unfreezeTextAndroid.isDisplayed().catch(() => false)
    if (alreadyFrozen) {
      await this.tap(this.freezeButtonAndroid)
      await this.freezeTextAndroid.waitForDisplayed({ timeout: timeoutMs })
    }

    await this.freezeTextAndroid.waitForDisplayed({ timeout: timeoutMs })
    await this.tap(this.freezeButtonAndroid)
    await this.unfreezeTextAndroid.waitForDisplayed({ timeout: timeoutMs })

    await this.tap(this.freezeButtonAndroid)
    await this.unfreezeTextAndroid.waitForDisplayed({ reverse: true, timeout: timeoutMs }).catch(() => {})
    await this.freezeTextAndroid.waitForDisplayed({ timeout: timeoutMs })
  }

  public async openCardsTabIOS() {
    if (!browser.isIOS) return
    await this.ensureIndividualAccountIOS()
    await this.openCardsTabIOSCurrentAccount()
  }

  public async openCardsTabIOSCurrentAccount() {
    if (!browser.isIOS) return

    await browser.switchContext('NATIVE_APP').catch(() => {})
    if (await this.isIOSCardsSurfaceVisible()) return

    const cardsTabCandidates = [this.cardsTabIOS, this.cardsTabIOSByPredicate]
    await browser.waitUntil(
      async () => {
        for (const candidate of cardsTabCandidates) {
          if (await candidate.isExisting().catch(() => false)) return true
        }
        return false
      },
      {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'Cards tab did not appear on iOS',
      }
    )

    for (const candidate of cardsTabCandidates) {
      if (await candidate.isExisting().catch(() => false)) {
        await this.tap(candidate)
        break
      }
    }
    await browser.waitUntil(
      async () => await this.isIOSCardsSurfaceVisible(),
      {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'Cards screen did not load on iOS',
      }
    )
  }

  public async openActivePhysicalCardDetailsIOS(timeoutMs = 60000) {
    if (!browser.isIOS) return

    await this.openCardsTabIOSCurrentAccount()
    await this.waitForSyncToFinishIOS(timeoutMs)
    if (await this.freezeButtonIOS.isExisting().catch(() => false)) return
    if (await this.unfreezeButtonIOS.isExisting().catch(() => false)) return
    const cardItem = await this.getDisplayedIOSCardListItem()
    if (cardItem) {
      await cardItem.click()
      await this.waitForFreezeReadyIOS(timeoutMs)
      return
    }

    throw new Error('Active physical card was not found on iOS Cards screen')
  }

  public async freezeAndUnfreezeActivePhysicalCardIOS(timeoutMs = 60000) {
    if (!browser.isIOS) return

    await this.openActivePhysicalCardDetailsIOS(timeoutMs)
    await this.waitForFreezeReadyIOS(timeoutMs)

    const alreadyFrozen = await this.unfreezeButtonIOS.isExisting().catch(() => false)
    if (alreadyFrozen) {
      await this.tap(this.unfreezeButtonIOS)
      await this.freezeButtonIOS.waitForExist({ timeout: timeoutMs })
    }

    await this.freezeButtonIOS.waitForExist({ timeout: timeoutMs })
    await this.tap(this.freezeButtonIOS)
    await this.unfreezeButtonIOS.waitForExist({ timeout: timeoutMs })

    await this.tap(this.unfreezeButtonIOS)
    await this.unfreezeButtonIOS.waitForExist({ reverse: true, timeout: timeoutMs }).catch(() => {})
    await this.freezeButtonIOS.waitForExist({ timeout: timeoutMs })
  }

  public async startAddNewCardAndroid() {
    if (!(await this.cardsRootAndroid.isDisplayed().catch(() => false))) {
      await this.openCardsTabAndroid()
    }
    await this.addNewCardBtnAndroid.waitForDisplayed({ timeout: 20000 })
    await this.tap(this.addNewCardBtnAndroid)
  }

  public async startAddNewCardIOS() {
    if (!(await this.isIOSCardsSurfaceVisible())) {
      await this.openCardsTabIOS()
    }

    await browser.switchContext('NATIVE_APP').catch(() => {})
    await this.addNewCardBtnIOS.waitForExist({ timeout: 20000 }).catch(() => {})

    const candidates = [
      this.addNewCardTextIOS,
      this.addNewCardBtnIOS,
      this.addNewCardBtnIOSByText,
      this.addNewCardPlusIOS,
    ]

    for (let attempt = 0; attempt < 2; attempt++) {
      for (const candidate of candidates) {
        const exists = await candidate.isExisting().catch(() => false)
        if (!exists) continue

        await this.tapIOSCenter(candidate, 3000).catch(async () => {
          await this.tap(candidate).catch(() => {})
        })

        if (await this.waitForCardTypeSelectionIOS(4000)) return
      }
    }

    await this.debugSnapshot('physical-card-ios-add-card-not-opened')
    throw new Error('[PhysicalCard][iOS] Add Card did not open card type selection; backend/card eligibility issue')
  }

  public async chooseVirtualCardTypeAndroid() {
    await this.virtualCardTypeAndroid.waitForDisplayed({ timeout: 20000 })
    await this.tap(this.virtualCardTypeAndroid)
  }

  public async choosePhysicalCardTypeAndroid() {
    await this.physicalCardTypeAndroid.waitForDisplayed({ timeout: 20000 })
    await this.tap(this.physicalCardTypeAndroid)
  }

  public async choosePhysicalCardTypeIOS() {
    await this.tapFirstIOSCandidate(
      [
        this.physicalCardTypeIOS,
        this.physicalCardTypeIOSByContainer,
        this.physicalCardTypeIOSByText,
      ],
      'Physical card type (iOS)',
      20000
    )
  }

  public async confirmDefaultDesignAndroid() {
    await this.confirmDesignBtnAndroid.waitForDisplayed({ timeout: 20000 })
    await this.tap(this.confirmDesignBtnAndroid)
  }

  public async confirmDefaultDesignIOS() {
    await this.confirmDesignBtnIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.confirmDesignBtnIOS)
  }

  public async confirmPhysicalCardAndroid() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const canConfirmDesign = await this.confirmDesignBtnAndroid
      .waitForDisplayed({ timeout: 20000 })
      .then(() => true)
      .catch(() => false)

    if (canConfirmDesign) {
      await this.tap(this.confirmDesignBtnAndroid)
      await browser.pause(500)
    }

    const canOrderByText = await this.orderPhysicalCardBtnAndroid
      .waitForDisplayed({ timeout: 10000 })
      .then(() => true)
      .catch(() => false)
    const canOrderByXpath = await this.orderPhysicalCardBtnAndroidByXpath.isDisplayed().catch(() => false)

    if (canOrderByXpath) {
      await this.tap(this.orderPhysicalCardBtnAndroidByXpath)
    } else if (canOrderByText) {
      await this.tap(this.orderPhysicalCardBtnAndroid)
    }

    await browser.waitUntil(
      async () => {
        const confirmAddress = await this.confirmAddressBtnAndroid.isDisplayed().catch(() => false)
        const otpShown = await this.otpInputAndroid.isDisplayed().catch(() => false)
        const addressLineShown = await this.addressLine1Android.isDisplayed().catch(() => false)
        const stillOnDesign = await this.cardDesignScreenAndroid.isDisplayed().catch(() => false)
        return confirmAddress || otpShown || addressLineShown || !stillOnDesign
      },
      {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'Physical card flow did not move past card design screen',
      }
    )

    const stillOnDesign = await this.cardDesignScreenAndroid.isDisplayed().catch(() => false)
    if (stillOnDesign) {
      const retryOrderByXpath = await this.orderPhysicalCardBtnAndroidByXpath.isDisplayed().catch(() => false)
      if (retryOrderByXpath) {
        await this.tap(this.orderPhysicalCardBtnAndroidByXpath)
      } else if (await this.orderPhysicalCardBtnAndroid.isDisplayed().catch(() => false)) {
        await this.tap(this.orderPhysicalCardBtnAndroid)
      }
    }
  }

  public async confirmDeliveryAddressAndroid() {
    const canConfirmAddress = await this.confirmAddressBtnAndroid.waitForDisplayed({ timeout: 20000 }).catch(() => false)
    if (!canConfirmAddress) return

    await this.tap(this.confirmAddressBtnAndroid)
  }

  public async confirmDeliveryAddressIOS() {
    const canConfirmAddress = await this.confirmAddressBtnIOS.waitForExist({ timeout: 20000 }).catch(() => false)
    if (!canConfirmAddress) return
    await this.tap(this.confirmAddressBtnIOS)
  }

  public async fillDeliveryAddressAndroid(params?: {
    address1?: string
    address2?: string
    city?: string
    postCode?: string
  }) {
    const n = Math.floor(Math.random() * 900) + 1
    const pc = Math.floor(Math.random() * 90) + 1000
    const {
      address1 = `Triq it-Torri ${n}`,
      address2 = `Apt ${n}`,
      city = 'Valletta',
      postCode = `VLT ${pc}`,
    } = params || {}

    if (await this.addressLine1Android.waitForDisplayed({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.addressLine1Android)
      await this.addressLine1Android.clearValue().catch(() => {})
      await this.addressLine1Android.setValue(address1)
    }

    if (await this.addressLine2Android.waitForDisplayed({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.addressLine2Android)
      await this.addressLine2Android.clearValue().catch(() => {})
      await this.addressLine2Android.setValue(address2)
    }

    if (await this.cityAndroid.waitForDisplayed({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.cityAndroid)
      await this.cityAndroid.clearValue().catch(() => {})
      await this.cityAndroid.setValue(city)
    }

    if (await this.postCodeAndroid.waitForDisplayed({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.postCodeAndroid)
      await this.postCodeAndroid.clearValue().catch(() => {})
      await this.postCodeAndroid.setValue(postCode)
      await browser.hideKeyboard().catch(() => {})
    }
  }

  public async fillDeliveryAddressIOS(params?: {
    address1?: string
    address2?: string
    city?: string
    postCode?: string
  }) {
    const n = Math.floor(Math.random() * 900) + 1
    const pc = Math.floor(Math.random() * 90) + 1000
    const {
      address1 = `Triq it-Torri ${n}`,
      address2 = `Apt ${n}`,
      city = 'Valletta',
      postCode = `VLT ${pc}`,
    } = params || {}

    if (await this.addressLine1IOS.waitForExist({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.addressLine1IOS)
      await this.addressLine1IOS.clearValue().catch(() => {})
      await this.addressLine1IOS.setValue(address1)
    }

    if (await this.addressLine2IOS.waitForExist({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.addressLine2IOS)
      await this.addressLine2IOS.clearValue().catch(() => {})
      await this.addressLine2IOS.setValue(address2)
    }

    if (await this.cityIOS.waitForExist({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.cityIOS)
      await this.cityIOS.clearValue().catch(() => {})
      await this.cityIOS.setValue(city)
    }

    if (await this.postCodeIOS.waitForExist({ timeout: 10000 }).catch(() => false)) {
      await this.tap(this.postCodeIOS)
      await this.postCodeIOS.clearValue().catch(() => {})
      await this.postCodeIOS.setValue(postCode)
    }
  }

  public async createPinAndroid(pin: string) {
    await this.typeOtpAndroid(pin)
  }

  public async reenterPinAndroid(pin: string) {
    await this.typeOtpAndroid(pin)
  }

  public async enterOtpAndroid(otp: string) {
    await this.typeOtpAndroid(otp)
  }

  public async createPinIOS(pin: string) {
    await this.typeOtpIOS(pin)
    await this.confirmPinIOS()
  }

  public async reenterPinIOS(pin: string) {
    await this.typeOtpIOS(pin)
    await this.confirmPinIOS()
  }

  public async enterOtpIOS(otp: string) {
    await this.waitForOtpEntryIOS()
    await this.typeOtpIOS(otp)
  }

  /** Full flow — but data must come from spec */
  public async createVirtualCardAndroid(pin: string, otp: string) {
    await this.openCardsTabAndroid()
    await this.startAddNewCardAndroid()
    await this.chooseVirtualCardTypeAndroid()
    await this.confirmDefaultDesignAndroid()
    await this.createPinAndroid(pin)
    await this.reenterPinAndroid(pin)
    await this.enterOtpAndroid(otp)
    await this.closeCardSheetAndroid()
    await this.freezeAndUnfreezeCardAndroid()
  }

  public async createPhysicalCardAndroid(pin: string) {
    await this.preparePhysicalCardAndroid()
    await this.enterPhysicalCardDeliveryAndroid()
    await this.setPhysicalCardPinAndroid(pin)
    await this.confirmPhysicalCardOtpAndroid()
    await this.finishPhysicalCardAndroid()
  }

  public async preparePhysicalCardAndroid() {
    await this.openCardsTabAndroid()
    await this.cleanupExistingCardAndroid(30000)
    await this.startAddNewCardAndroid()
    await this.choosePhysicalCardTypeAndroid()
    await this.confirmPhysicalCardAndroid()
  }

  public async enterPhysicalCardDeliveryAndroid() {
    await this.fillDeliveryAddressAndroid()
    await this.confirmDeliveryAddressAndroid()
  }

  public async setPhysicalCardPinAndroid(pin: string) {
    await this.createPinAndroid(pin)
    // 2.28 dropped the Confirm PIN step and goes straight to the card OTP after one PIN entry.
    const confirmPin = $('//*[contains(@text,"Confirm your card PIN")]')
    const otpScreen = $('//*[contains(@text,"Enter the 6-digit code")]')
    let needsConfirm = false
    await browser.waitUntil(async () => {
      if (await confirmPin.isDisplayed().catch(() => false)) { needsConfirm = true; return true }
      return otpScreen.isDisplayed().catch(() => false)
    }, { timeout: 15000, interval: 400, timeoutMsg: 'Neither Confirm card PIN nor the card OTP appeared after the PIN (Android)' })
    if (!needsConfirm) return
    // Digits typed before the Confirm screen settles are lost, which leaves the PIN boxes empty.
    await browser.pause(1000)
    await this.reenterPinAndroid(pin)
  }

  public async confirmPhysicalCardOtpAndroid() {
    // The PIN and OTP screens share one input ID, so the OTP must wait until the PIN screen has left.
    await $('//*[contains(@text,"Confirm your card PIN") or contains(@text,"Re-enter 4 digits")]').waitForDisplayed({
      reverse: true,
      timeout: 120000,
      timeoutMsg: 'Card creation stayed on the Confirm PIN spinner for 120 s (Android)',
    })
    await this.otpInputAndroid.waitForDisplayed({ timeout: 20000 })
    const otp = await this.getPhysicalCardOtp()
    await this.enterOtpAndroid(otp)

    // Known Android bug: the card is created, but the app returns to Confirm PIN instead of the main screen.
    const pinScreen = $('//*[contains(@text,"Confirm your card PIN")]')
    const backOnPinScreen = await pinScreen.waitForDisplayed({ timeout: 30000 }).catch(() => false)
    if (backOnPinScreen) {
      console.warn('[KNOWN BUG] Android returned to Confirm PIN after the card OTP; leaving through Back')
      // A cold relaunch can hit the Device Security block on BrowserStack, so try Back first.
      const reachedHome = await this.backUntilAndroidHomeTab(6).then(() => true).catch(() => false)
      if (!reachedHome) {
        console.warn('[KNOWN BUG] Back did not reach Home; relaunching the app')
        const appPackage = process.env.ANDROID_APP_PACKAGE?.trim() || 'com.moneybase.qa'
        await browser.terminateApp(appPackage)
        await browser.activateApp(appPackage)
        // BrowserStack devices reopen on the signed-out Welcome screen.
        const signIn = $('//*[@text="Sign In" or @content-desc="Sign In"]')
        if (await signIn.waitForDisplayed({ timeout: 10000 }).catch(() => false)) {
          await this.tapAndroidCenterPoint(signIn)
          await browser.pause(2000)
        }
        await loginPage.loginFlow(AUTH)
      }
      await this.openCardsTabAndroid()
      await this.waitForFreezeReadyAndroid(60000)
      return
    }
    await this.closeCardSheetAndroid()
  }

  public async finishPhysicalCardAndroid() {
    await this.reportAndBlockCardAndroid(30000)
  }

  public async createPhysicalCardIOS(pin: string) {
    await this.preparePhysicalCardIOS()
    await this.enterPhysicalCardDeliveryIOS()
    await this.setPhysicalCardPinIOS(pin)
    await this.confirmPhysicalCardOtpIOS()
    await this.finishPhysicalCardIOS()
  }

  public async preparePhysicalCardIOS() {
    await this.openCardsTabIOS()
    await this.cleanupExistingPhysicalCardsIOS()
    await this.startAddNewCardIOS()
    await this.choosePhysicalCardTypeIOS()
    await this.confirmDefaultDesignIOS()
  }

  public async enterPhysicalCardDeliveryIOS() {
    await this.fillDeliveryAddressIOS()
    await this.confirmDeliveryAddressIOS()
  }

  public async setPhysicalCardPinIOS(pin: string) {
    await this.createPinIOS(pin)
    await this.reenterPinIOS(pin)
  }

  private async getPhysicalCardOtp() {
    const endpointConfigured = Boolean(String(process.env.OTP_GET_LATEST_URL || process.env.OTP_API_BASE_URL || '').trim())
    if (!endpointConfigured) throw new Error('CONFIGURATION_ERROR: Physical card verification requires an OTP API endpoint')

    const phone = process.env.PHYSICAL_CARD_OTP_PHONE || process.env.PHYSICAL_CARD_MB_PHONE || AUTH.phone
    if (browser.isIOS) await assertIOSOtpPhone(phone)

    return OtpHelper.getLatestOtp({
      phone,
      timeoutMs: Number(process.env.PHYSICAL_CARD_OTP_TIMEOUT_MS || process.env.OTP_TIMEOUT_MS || 90000),
      intervalMs: Number(process.env.PHYSICAL_CARD_OTP_POLL_INTERVAL_MS || process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Number(process.env.PHYSICAL_CARD_OTP_MAX_REQUESTS || 1),
      excludeTokens: [process.env.LAST_LOGIN_OTP || ''],
    })
  }

  public async confirmPhysicalCardOtpIOS() {
    await this.waitForOtpEntryIOS()
    const resolvedOtp = await this.getPhysicalCardOtp()
    await this.enterOtpIOS(resolvedOtp)
    // Success: the Apple Wallet proposal, or the new card's details (Freeze plus the delivery tracker).
    const tracker = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label IN {"Ordered", "We are working on your card."})')
    await waitForIOSOtpOutcome(async () =>
      await this.applePayProposalCloseBtnIOS.isExisting() || await this.freezeButtonIOS.isExisting() || await tracker.isExisting(),
    'Physical Card')
    await this.closeApplePayProposalIOS()
  }

  // Same rule as Android: ROG's virtual card is used by other tests, so Freeze/Block (which act on the
  // selected card) may only run once the physical card is confirmed selected. If that cannot be
  // confirmed, refuse instead of touching any card.
  private async selectPhysicalCardIOS() {
    // iOS cards are cells: physical ones carry a "Card_Std_*" image, virtual ones "Card_Virt_*".
    // Only a physical card shows the delivery tracker (Ordered / Processing / Posted) in its details.
    const physicalCell = $('//XCUIElementTypeCell[.//XCUIElementTypeImage[starts-with(@name,"Card_Std")]]')
    const tracker = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label IN {"Ordered", "Processing", "Posted", "Delivered"}')
    await physicalCell.waitForExist({ timeout: 20000 }).catch(() => {})
    if (!await physicalCell.isExisting().catch(() => false)) {
      throw new Error('iOS: no physical card (Card_Std image) in the Cards list; refusing to freeze/block')
    }
    if (await tracker.isExisting().catch(() => false)) return
    await this.tapAndVerify(physicalCell, async () => tracker.isExisting().catch(() => false), 'iOS Cards → select the physical card')
  }

  // Like Android's pre-cleanup: block physical cards a failed run left behind before ordering a new one.
  // Only Card_Std (physical) cards are touched; the virtual card is never selected.
  private async cleanupExistingPhysicalCardsIOS() {
    const physicalCell = $('//XCUIElementTypeCell[.//XCUIElementTypeImage[starts-with(@name,"Card_Std")]]')
    for (let i = 0; i < 3; i++) {
      if (!await physicalCell.waitForExist({ timeout: 8000 }).then(() => true).catch(() => false)) return
      console.warn(`[PhysicalCard][iOS] Blocking a leftover physical card before the spec (${i + 1})`)
      await this.selectPhysicalCardIOS()
      await this.waitForFreezeReadyIOS(60000)
      if (await this.freezeButtonIOS.isExisting().catch(() => false)) {
        await this.tap(this.freezeButtonIOS)
        await this.unfreezeButtonIOS.waitForExist({ timeout: 20000 }).catch(() => {})
      }
      await this.waitForSyncToFinishIOS(60000)
      await this.blockCardIOS(20000)
      await this.openCardsTabIOS().catch(() => {})
    }
  }

  public async finishPhysicalCardIOS() {
    await this.selectPhysicalCardIOS()
    await this.waitForFreezeReadyIOS(60000)
    await this.freezeButtonIOS.waitForExist({ timeout: 60000 })
    await this.tap(this.freezeButtonIOS)
    await this.unfreezeButtonIOS.waitForExist({ timeout: 20000 }).catch(() => {})
    await this.waitForSyncToFinishIOS(60000)
    await this.blockCardIOS(20000)
  }

  /* ---------- order-form rules (no card is created: the flow stops before the OTP) ---------- */

  private async isConfirmAddressEnabledAndroid() {
    const btn = $('(//*[@text="Confirm Address" or @content-desc="Confirm Address"]/ancestor-or-self::*[@clickable="true"][1] | //*[@text="Confirm Address" or @content-desc="Confirm Address"])[1]')
    return (await btn.getAttribute('enabled').catch(() => 'false')) === 'true'
  }

  private async setFieldAndroid(field: ChainablePromiseElement, value: string) {
    await this.tap(field)
    await field.clearValue().catch(() => {})
    if (value) await field.setValue(value)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(600)
  }

  /** Opens Add New Card, picks the physical card and confirms the default design, stopping on the delivery form. */
  public async openPhysicalCardDeliveryFormAndroid() {
    await this.openCardsTabAndroid()
    await this.startAddNewCardAndroid()
    await this.choosePhysicalCardTypeAndroid()
    await this.confirmPhysicalCardAndroid()
    await this.addressLine1Android.waitForDisplayed({ timeout: 20000, timeoutMsg: 'Delivery address form did not open' })
  }

  /** TC3223: Confirm Address needs Line 1, City and Post Code; Line 2 is optional. */
  public async verifyDeliveryRequiredFieldsAndroid() {
    await this.setFieldAndroid(this.addressLine1Android, 'Triq it-Torri 12')
    await this.setFieldAndroid(this.addressLine2Android, '')
    await this.setFieldAndroid(this.cityAndroid, 'Valletta')
    await this.setFieldAndroid(this.postCodeAndroid, 'VLT 1010')
    if (!(await this.isConfirmAddressEnabledAndroid())) throw new Error('TC3223: Confirm Address should be enabled with Address Line 2 empty')
    await this.setFieldAndroid(this.cityAndroid, '')
    if (await this.isConfirmAddressEnabledAndroid()) throw new Error('TC3223: Confirm Address should be disabled once City is cleared')
    await this.setFieldAndroid(this.cityAndroid, 'Valletta')
    if (!(await this.isConfirmAddressEnabledAndroid())) throw new Error('TC3223: Confirm Address should be enabled again after City is refilled')
    await this.confirmDeliveryAddressAndroid()
    await $('//*[contains(@text,"card PIN") or contains(@text,"Create PIN") or contains(@text,"4 digits")]').waitForDisplayed({ timeout: 20000, timeoutMsg: 'Create card PIN screen did not open' })
  }

  private readonly pinDialogAndroid = '//*[@resource-id="android:id/parentPanel" or contains(@resource-id,":id/parentPanel") or @class="android.app.Dialog"]'

  private async easyPinDialogButtonsAndroid(pin: string) {
    await this.typeOtpAndroid(pin)
    await $(this.pinDialogAndroid).waitForDisplayed({ timeout: 10000, timeoutMsg: `PIN ${pin} did not raise an easy-PIN alert` })
    const texts = await $$(`${this.pinDialogAndroid}//android.widget.TextView`).map((el) => el.getText())
    const buttons = await $$(`${this.pinDialogAndroid}//android.widget.Button`).map((el) => el.getText())
    console.log(`[PhysicalCard] PIN ${pin}: "${texts.join(' | ')}" buttons [${buttons.join(', ')}]`)
    return buttons
  }

  private async tapPinDialogButtonAndroid(pattern: RegExp) {
    // Re-find by text: elements from an earlier $$ go stale once the dialog re-renders.
    const labels = await $$(`${this.pinDialogAndroid}//android.widget.Button`).map((el) => el.getText())
    const label = labels.find((t) => pattern.test(t))
    if (!label) throw new Error(`No dialog button matching ${pattern} in [${labels.join(', ')}]`)
    const button = $(`(${this.pinDialogAndroid}//android.widget.Button[@text="${label}"])[1]`)
    await this.tapAndroidCenterPoint(button)
    await $(this.pinDialogAndroid).waitForDisplayed({ reverse: true, timeout: 10000 })
    await browser.pause(800)
  }

  /** TC3226/TC3227/TC3229: 0000 is blocked with OK only; 1234 and 2580 warn with a choice, and Change it stays on Create PIN. */
  public async verifyEasyPinRulesAndroid() {
    const blocked = await this.easyPinDialogButtonsAndroid('0000')
    if (blocked.length !== 1) throw new Error(`TC3226: 0000 should be blocked with a single OK, got [${blocked.join(', ')}]`)
    await this.tapPinDialogButtonAndroid(/.*/)
    for (const [tc, pin] of [['TC3227', '1234'], ['TC3229', '2580']]) {
      const buttons = await this.easyPinDialogButtonsAndroid(pin)
      if (buttons.length < 2) throw new Error(`${tc}: ${pin} should warn with a choice, got [${buttons.join(', ')}]`)
      await this.tapPinDialogButtonAndroid(/change/i)
      if (await $('//*[contains(@text,"Confirm your card PIN")]').isDisplayed().catch(() => false)) {
        throw new Error(`${tc}: Change it should stay on Create PIN, not move to Confirm PIN`)
      }
    }
  }

  /**
   * TC3230: on Confirm card PIN, a PIN that differs from the one just created shows an inline mismatch error
   * and goes no further (no OTP, no order). Uses two non-easy PINs that differ in the last digit.
   */
  public async verifyConfirmPinMismatchAndroid() {
    const screenTexts = async () => [...String(await browser.getPageSource()).matchAll(/text="([^"]+)"/g)].map((m) => m[1]).join(' | ')
    console.log(`[PhysicalCard] before the valid PIN: ${await screenTexts()}`)
    // After "Change it" the boxes can still hold the easy PIN; clear them so the valid PIN is typed fresh.
    const filled = await $$('//android.widget.EditText').map((el) => el.getText().catch(() => ''))
    if (filled.some((t) => /\d/.test(t))) {
      for (let i = 0; i < 4; i += 1) await browser.pressKeyCode(67)
      await browser.pause(500)
    }
    await this.typeOtpAndroid('4826')
    const confirm = $('//*[contains(@text,"Confirm your card PIN") or (contains(translate(@text,"CONFIRMPIN","confirmpin"),"confirm") and contains(@text,"PIN")) or contains(@text,"Re-enter")]')
    const opened = await confirm.waitForDisplayed({ timeout: 15000 }).then(() => true).catch(() => false)
    if (!opened) {
      const now = await screenTexts()
      // Android 2.28 was seen jumping from Create PIN straight to the SMS code screen (no Confirm PIN step).
      if (/6-digit code|resend your code/i.test(now)) throw new Error('TC3230: after a valid PIN the app went straight to the SMS code screen; there is no Confirm card PIN step to check a mismatch')
      throw new Error(`TC3230: Confirm card PIN screen did not open after a valid PIN (screen: ${now.slice(0, 400)})`)
    }
    await this.typeOtpAndroid('4827')
    const mismatch = $('//*[contains(@text,"match") or contains(@text,"Match") or contains(@text,"do not") or contains(@text,"incorrect")]')
    await mismatch.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3230: no inline mismatch error after a different confirmation PIN' })
    console.log(`[PhysicalCard] confirm mismatch: "${await mismatch.getText()}"`)
    if (await $(this.pinDialogAndroid).isDisplayed().catch(() => false)) {
      throw new Error('TC3230: the mismatch should be shown inline, not as a dialog')
    }
    const leftPin = $('//*[contains(@text,"verification code") or contains(@text,"OTP") or contains(@text,"Order Summary") or contains(@text,"successfully")]')
    if (await leftPin.isDisplayed().catch(() => false)) throw new Error('TC3230: a mismatched PIN must not move past the PIN step')
  }

  /* ---------- order-form rules on iOS (stops before the OTP; never calls cleanup, so no card is blocked) ---------- */

  private readonly createPinTitleIOS = '-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Create your card PIN"'
  private readonly confirmPinTitleIOS = '-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "confirm" AND label CONTAINS[c] "PIN"'

  private async setFieldIOS(field: ChainablePromiseElement, value: string) {
    await this.tap(field)
    await field.clearValue().catch(() => {})
    if (value) await field.setValue(value)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(600)
  }

  /** Taps Next on Card Delivery and reports whether Create card PIN opened. */
  private async nextOpensCreatePinIOS() {
    await this.tap(this.confirmAddressBtnIOS).catch(() => {})
    return $(this.createPinTitleIOS).waitForExist({ timeout: 6000 }).then(() => true).catch(() => false)
  }

  /** Opens Add New Card, picks the physical card and confirms the default design, stopping on Card Delivery. */
  public async openPhysicalCardDeliveryFormIOS() {
    await this.openCardsTabIOS()
    await this.startAddNewCardIOS()
    await this.choosePhysicalCardTypeIOS()
    await this.confirmDefaultDesignIOS()
    await this.addressLine1IOS.waitForExist({ timeout: 20000, timeoutMsg: 'Card Delivery address form did not open (iOS)' })
  }

  /**
   * TC3223 on iOS: Next stays on Card Delivery while Line 1 or City is empty and opens Create card PIN with
   * Line 2 empty. (iOS reports the Next button as disabled even when it works, so the screen it opens is checked.)
   */
  public async verifyDeliveryRequiredFieldsIOS() {
    await this.setFieldIOS(this.addressLine1IOS, '')
    await this.setFieldIOS(this.cityIOS, 'Valletta')
    await this.setFieldIOS(this.postCodeIOS, 'VLT 1010')
    if (await this.nextOpensCreatePinIOS()) throw new Error('TC3223: Next should not leave Card Delivery with Address Line 1 empty')
    await this.setFieldIOS(this.addressLine1IOS, 'Triq it-Torri 12')
    await this.setFieldIOS(this.cityIOS, '')
    if (await this.nextOpensCreatePinIOS()) throw new Error('TC3223: Next should not leave Card Delivery with City empty')
    await this.setFieldIOS(this.cityIOS, 'Valletta')
    await this.setFieldIOS(this.addressLine2IOS, '')
    if (!(await this.nextOpensCreatePinIOS())) throw new Error('TC3223: Next should open Create card PIN with Address Line 2 empty')
  }

  private async clearPinIOS() {
    const field = $('~OTP_input_field')
    await field.clearValue().catch(() => {})
    if (String(await field.getAttribute('value').catch(() => '')).replace(/\D/g, '').length) {
      await this.tap(this.otpEntryIOS).catch(() => {})
      await browser.keys(Array(4).fill('\uE003')).catch(() => {})
    }
    await browser.pause(500)
  }

  /**
   * TC3226 on iOS: PIN 0000 is refused and Create card PIN stays open. BrowserStack accepts the app's alert
   * automatically, so the 1234/2580 "choice" warnings (TC3227, TC3229) cannot be asserted here.
   */
  public async verifyBlockedPinIOS() {
    await $(this.createPinTitleIOS).waitForExist({ timeout: 15000, timeoutMsg: 'Create card PIN screen is not open (iOS)' })
    await this.typeOtpIOS('0000')
    await browser.pause(3000)
    if (await $(this.confirmPinTitleIOS).isExisting().catch(() => false)) throw new Error('TC3226: PIN 0000 should be blocked, but Confirm card PIN opened')
    await $(this.createPinTitleIOS).waitForExist({ timeout: 5000, timeoutMsg: 'TC3226: Create card PIN should stay open after 0000' })
    await this.clearPinIOS()
  }

  /** TC3230 on iOS: a different confirmation PIN shows an inline error and goes no further (no OTP, no order). */
  public async verifyConfirmPinMismatchIOS() {
    await this.typeOtpIOS('4826')
    await $(this.confirmPinTitleIOS).waitForExist({ timeout: 15000, timeoutMsg: 'TC3230: Confirm card PIN screen did not open after a valid PIN (iOS)' })
    await this.typeOtpIOS('4827')
    const mismatch = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "match" OR label CONTAINS[c] "do not" OR label CONTAINS[c] "incorrect" OR label CONTAINS[c] "try again")')
    await mismatch.waitForExist({ timeout: 10000, timeoutMsg: 'TC3230: no inline mismatch error after a different confirmation PIN (iOS)' })
    console.log(`[PhysicalCard] iOS confirm mismatch: "${await mismatch.getAttribute('label').catch(() => '')}"`)
    const leftPin = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "verification code" OR label CONTAINS[c] "Order Summary" OR label CONTAINS[c] "successfully")')
    if (await leftPin.isExisting().catch(() => false)) throw new Error('TC3230: a mismatched PIN must not move past the PIN step')
  }

  /** Leaves the order flow on iOS before any OTP (nav-bar back buttons until Add Card shows), so no card is created. */
  public async abandonCardOrderIOS() {
    for (let i = 0; i < 6 && !(await this.addNewCardBtnIOS.isDisplayed().catch(() => false)); i += 1) {
      const back = $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]')
      if (await back.isExisting().catch(() => false)) await this.tap(back).catch(() => {})
      await browser.pause(1200)
    }
  }

  /** Leaves the order flow before any OTP, so no card is created. */
  public async abandonCardOrderAndroid() {
    for (let i = 0; i < 6 && !(await this.addNewCardBtnAndroid.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
      const leave = $('//*[@resource-id="android:id/button1" or @text="Yes" or @text="YES" or @text="Leave" or @text="Discard"]')
      if (await leave.isDisplayed().catch(() => false)) await this.tap(leave)
    }
  }
}

export default new PhysicalCardCreationPage()
