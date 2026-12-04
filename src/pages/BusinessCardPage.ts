import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import OtpHelper from '../helpers/otp.helper'
import { navTab } from '../helpers/navTab'

type WdioEl = ChainablePromiseElement

const BUSINESS_CARD_ASSIGNEE_NAMES = (
  process.env.BUSINESS_CARD_ASSIGNEE_NAMES ||
  process.env.BUSINESS_CARD_ASSIGNEE_NAME ||
  'Johnny Phillips,Maria Bach,Nabi Nabizade,Ian Farrugia,Las Vegas,Marilyn Phillips,Younes Lambert,Kertys Dmytrosi,Dmytri Kerteusz,Dmytro Kertys'
).split(',').map((name) => name.trim()).filter(Boolean)

class BusinessCardPage extends BasePage {
  private selectedBusinessCardAssigneeName = BUSINESS_CARD_ASSIGNEE_NAMES[0] || 'Marilyn Phillips'

  /* =========================
   * Cards tab
   * ========================= */

  private get cardsTabAndroid() {
    return $('(//*[@content-desc="Cards" and @clickable="true"] | //*[contains(@resource-id,"navigation_button_cards")])[1]')
  }

  private get cardsTabAndroidById() {
    return $('(//*[@resource-id="com.moneybase.qa:id/navigation_button_cards"] | //*[contains(@resource-id,"navigation_button_cards")])[1]')
  }

  private get cardsTabIOS() {
    return $('-ios predicate string:name == "Cards" OR label == "Cards"')
  }

  private get cardsTabIOSA11y() {
    return navTab('Cards')
  }

  private get cardsRootIOS() {
    return $('-ios predicate string:name == "cards_screen" OR name == "cards_screen_view" OR name BEGINSWITH "CARDS_" OR name == "card_item_addCard" OR name CONTAINS "cards_"')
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

  private get homeTabIOS() {
    return navTab('Home')
  }

  private get addNewCardButtonAndroid() {
    return $('(//*[contains(@content-desc,"Add New Card") or contains(@content-desc,"Add Card")] | //android.widget.TextView[@text="Add New Card" or @text="Add Card"])[1]')
  }

  private get administrationItemAndroid() {
    return $('(//*[contains(@content-desc,"Administration")] | //android.widget.TextView[@text="Administration"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get manageCardsTitleAndroid() {
    return $('//*[@text="Manage Cards" or @content-desc="Manage Cards"]')
  }

  private get createdPhysicalPendingCardAndroid() {
    const assigneeName = this.selectedBusinessCardAssigneeName
    return $(
      `((//*[contains(@content-desc,"${assigneeName}") and contains(@content-desc,"Physical")]` +
      ` | //android.view.View[.//android.widget.TextView[contains(@text,"${assigneeName}")] and .//android.widget.TextView[contains(@text,"Physical")]])` +
      `[.//*[contains(@text,"PENDING") or contains(@content-desc,"PENDING")]])[1]`
    )
  }

  private get anyPhysicalPendingCardAndroid() {
    return $(
      '(//*[contains(@text,"Physical") or contains(@content-desc,"Physical")]' +
        '[ancestor-or-self::*[contains(@text,"Pending") or contains(@text,"PENDING") or contains(@content-desc,"Pending") or contains(@content-desc,"PENDING")]]' +
        ' | //*[contains(@text,"Pending") or contains(@text,"PENDING") or contains(@content-desc,"Pending") or contains(@content-desc,"PENDING")]' +
        '[ancestor-or-self::*[contains(@text,"Physical") or contains(@content-desc,"Physical")]])[1]'
    )
  }

  private get assignCardButtonAndroid() {
    return $('(//*[contains(@content-desc,"Assign Card")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Assign Card"]])[1]')
  }

  private get addNewCardButtonIOS() {
    return $('~card_item_addCard')
  }

  private get businessCardFormIOS() {
    return $('-ios predicate string:name == "assignBusinessCard_screen" OR name BEGINSWITH "assignBusinessCard_" OR name CONTAINS "assignBusinessCard" OR name == "Assign Card" OR label == "Assign Card"')
  }

  private get cardDesignScreenIOS() {
    return $('-ios predicate string:name == "cardDesignSelection_screen" OR name BEGINSWITH "cardDesignSelection_" OR name CONTAINS "cardDesignSelection"')
  }

  private get cardDetailsRootIOS() {
    return $('-ios predicate string:name == "cards_details_screen" OR name == "cardDetails_screen" OR name CONTAINS "cardDetails"')
  }

  private get cardDetailsPasscodeGateIOS() {
    return $('-ios predicate string:name == "Current Passcode" OR label == "Current Passcode" OR name == "Enter your passcode to view card details" OR label == "Enter your passcode to view card details"')
  }

  private get cardVerificationTitleIOS() {
    return $('-ios predicate string:name == "Verification" OR label == "Verification"')
  }

  private get cardVerificationOtpFirstSlotIOS() {
    return $('//XCUIElementTypeTextField[starts-with(@name, "OTP_entry_")][1]')
  }

  private get cardVerificationOtpLastSlotIOS() {
    return $('//XCUIElementTypeTextField[@name="OTP_entry_5"]')
  }

  private get cardVerificationOtpContainerIOS() {
    return $('-ios predicate string:name == "otp_input" OR name == "OTP_entry_0"')
  }

  private get cardVerificationContinueIOS() {
    return $('~Continue')
  }

  private iosKeypadDigit(digit: string) {
    return $(`-ios predicate string:type == "XCUIElementTypeOther" AND name == "loginKeyPad_${digit}"`)
  }

  private get activateMyCardBtnIOS() {
    return $('-ios predicate string:name == "Activate my card" OR label == "Activate my card" OR name CONTAINS[c] "activate my card" OR label CONTAINS[c] "activate my card"')
  }

  private get physicalCardItemIOS() {
    return $('-ios predicate string:name CONTAINS "Physical" OR label CONTAINS "Physical"')
  }

  private get activeCardItemIOS() {
    return $('-ios predicate string:name CONTAINS "Active" OR label CONTAINS "Active"')
  }

  private get maskedCardItemIOS() {
    return $('-ios predicate string:name CONTAINS "****" OR label CONTAINS "****" OR name CONTAINS "••" OR label CONTAINS "••"')
  }

  private get firstCardCellIOS() {
    return $('(//XCUIElementTypeCell[not(.//*[@name="card_item_addCard" or @label="Add Card" or @name="Add Card" or contains(@name,"addNewCard") or contains(@label,"Add Card")])])[1]')
  }

  private get physicalCardCellIOS() {
    return $('//XCUIElementTypeStaticText[contains(@name,"Physical") or contains(@label,"Physical") or contains(@value,"Physical")]/ancestor::XCUIElementTypeCell[1]')
  }

  private get physicalCardContainerIOS() {
    return $('//XCUIElementTypeStaticText[contains(@name,"Physical") or contains(@label,"Physical") or contains(@value,"Physical")]/ancestor::XCUIElementTypeOther[3]')
  }

  private get createdCardNameIOS() {
    return $('~cards_label_cardName')
  }

  private get createdCardNameCellIOS() {
    return $('//XCUIElementTypeStaticText[@name="cards_label_cardName" or contains(@label,"MONEYBASE CARD") or contains(@value,"MONEYBASE CARD")]/ancestor::XCUIElementTypeCell[1]')
  }

  private get cardsNavTitleIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Cards"] | //XCUIElementTypeNavigationBar//XCUIElementTypeStaticText[@name="Cards" or @label="Cards"]')
  }

  private async isIOSCardsSurfaceVisible() {
    if (!browser.isIOS) return false

    return (
      (await this.cardsRootIOS.isExisting().catch(() => false)) ||
      (await this.addNewCardButtonIOS.isExisting().catch(() => false)) ||
      (await this.cardDetailsRootIOS.isExisting().catch(() => false)) ||
      (await this.activateMyCardBtnIOS.isExisting().catch(() => false)) ||
      (await this.physicalCardItemIOS.isExisting().catch(() => false)) ||
      (await this.activeCardItemIOS.isExisting().catch(() => false)) ||
      (await this.maskedCardItemIOS.isExisting().catch(() => false)) ||
      (await this.createdCardNameIOS.isExisting().catch(() => false))
    )
  }

  public async openCardsTab() {
    if (browser.isIOS) {
      await browser.switchContext('NATIVE_APP').catch(() => {})
      if (await this.isIOSCardsSurfaceVisible()) return

      await browser.waitUntil(
        async () => {
          if (await this.cardsTabIOSA11y.isExisting().catch(() => false)) {
            await this.tap(this.cardsTabIOSA11y).catch(() => {})
          } else {
            await this.tap(this.cardsTabIOS).catch(() => {})
          }
          return this.isIOSCardsSurfaceVisible()
        },
        {
          timeout: 30000,
          interval: 1000,
          timeoutMsg: 'Cards screen did not load on iOS',
        }
      )
      return
    }
    await this.openAndroidMoreMenuWithItem(this.administrationItemAndroid, 'Administration item')
    await this.tap(this.administrationItemAndroid)
    await browser.waitUntil(
      async () => await this.manageCardsTitleAndroid.isExisting().catch(() => false),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Manage Cards screen did not load on Android',
      }
    )
  }

  private async cleanupExistingAndroidBusinessCard() {
    await browser.pause(1000)
    const existingCard = $(
      '//android.view.View[@clickable="true"]' +
      '[.//android.widget.TextView[' +
      'contains(@text,"Las Vegas") or contains(@text,"Physical") or ' +
      'contains(@text,"Virtual") or contains(@text,"Active") or ' +
      'contains(@text,"Pending")' +
      ']]'
    )
    if (!(await existingCard.isExisting().catch(() => false))) return
    await this.tap(existingCard).catch(() => {})
    await this.freezeBtnAndroid.waitForExist({ timeout: 30000 }).catch(() => {})
    await this.tapReport().catch(() => {})
    await this.verifyCardBlocked().catch(() => {})
    await this.tapViewMyCards().catch(() => {})
  }

  public async tapAddNewCard() {
    if (browser.isIOS) {
      const hasAddTile = await this.addNewCardButtonIOS.waitForExist({ timeout: 8000 }).then(() => true).catch(() => false)
      if (!hasAddTile) {
        // The new iOS build dropped the "Add Card" tile: assigning starts from More → Administration →
        // Manage Cards → Assign Card (the route the business wallet specs already use).
        const { default: homeScreenPage } = await import('./HomeScreenPage')
        // More opens from Home's profile header, not from Cards; close any popover and go Home first.
        const popover = $('~PopoverDismissRegion')
        if (await popover.isExisting().catch(() => false)) await popover.click().catch(() => {})
        await this.tap(navTab('Home')).catch(() => {})
        await homeScreenPage.openIOSMoreMenu()
        const admin = $('-ios predicate string:name == "Administration" OR label == "Administration"')
        await admin.waitForExist({ timeout: 15000, timeoutMsg: 'Administration item not found in More (iOS)' })
        await this.tap(admin)
        await $('//XCUIElementTypeNavigationBar[@name="Manage Cards"]').waitForExist({ timeout: 15000, timeoutMsg: 'Manage Cards did not open (iOS)' })
        // 2.26: Manage Cards can sit on "Loading…" for 20 s+; Assign Card does nothing until the list has loaded.
        await $('-ios predicate string:type == "XCUIElementTypeActivityIndicator" OR label == "Loading…"')
          .waitForExist({ reverse: true, timeout: 45000 }).catch(() => {})
        // Manage Cards itself shows "Assign Card" and holder names (e.g. Las Vegas), which the loose form
        // check matches; wait for elements only the form has, and tap Assign Card again if it did not open.
        const assignBtn = $('-ios predicate string:name == "Assign Card" OR label == "Assign Card"')
        const formOnly = async () =>
          (await this.cardTypeHeaderIOS.isExisting().catch(() => false)) ||
          (await this.cardTypeRowIOS.isExisting().catch(() => false)) ||
          (await this.continueBtnIOS.isExisting().catch(() => false))
        for (let attempt = 0; attempt < 3 && !(await formOnly()); attempt++) {
          await this.tap(assignBtn).catch(() => {})
          await browser.waitUntil(formOnly, { timeout: 6000, interval: 500 }).catch(() => {})
        }
        if (!(await formOnly())) throw new Error('Assign Business Card form did not open on iOS')
        return
      }
      await this.tap(this.addNewCardButtonIOS)
      await browser.waitUntil(
        async () => await this.isIOSAssignBusinessCardFormVisible(),
        { timeout: 15000, interval: 500, timeoutMsg: 'Assign Business Card form did not open on iOS' }
      )
      return
    }
    await this.assignCardButtonAndroid.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Assign Card button not found on Manage Cards',
    })
    await this.tap(this.assignCardButtonAndroid)
  }

  /* =========================
   * Assign Card screen
   * ========================= */

  private get cardTypeRowAndroid() {
    return $('(//*[@resource-id="assignBusinessCard_button_selectCardType"] | //*[contains(@content-desc,"Card Type") or contains(@content-desc,"Physical Card") or contains(@content-desc,"Virtual Card")])[1]')
  }

  private get cardTypeRowIOS() {
    return $('//XCUIElementTypeStaticText[@name="Physical Card" or @label="Physical Card" or @value="Physical Card"]/ancestor::XCUIElementTypeCell[1]')
  }

  private get cardTypeHeaderIOS() {
    return $('-ios predicate string:name == "Card Type" OR label == "Card Type" OR name == "CARD TYPE" OR label == "CARD TYPE"')
  }

  private get cardAssigneeRowAndroid() {
    return $('(//*[@resource-id="assignBusinessCard_button_selectUser"] | //*[contains(@resource-id,"assignBusinessCard_button_selectUser")] | //*[contains(@content-desc,"Assign Card To") or contains(@content-desc,"Card Assignee") or contains(@content-desc,"Select User")])[1]')
  }

  private get cardAssigneeSelectedAndroid() {
    return this.cardAssigneeSelectedAndroidByName(this.selectedBusinessCardAssigneeName)
  }

  private cardAssigneeSelectedAndroidByName(name: string) {
    return $(`(//*[@resource-id="assignBusinessCard_button_selectUser" and .//android.widget.TextView[contains(@text,"${name}")]] | //*[contains(@resource-id,"assignBusinessCard_button_selectUser") and .//*[contains(@text,"${name}")]] | //*[contains(@content-desc,"${name}")])[1]`)
  }

  private get cardAssigneeRowIOS() {
    return $('//XCUIElementTypeStaticText[@name="Las Vegas" or @label="Las Vegas" or @value="Las Vegas"]/ancestor::XCUIElementTypeCell[1]')
  }

  private get cardAssigneeSelectedRowIOS() {
    return $('//XCUIElementTypeCell[@name="Card Assignee" or @label="Card Assignee"]/following-sibling::XCUIElementTypeCell[1]')
  }

  private get cardAssigneeLasVegasSelectedIOS() {
    return $('//XCUIElementTypeCell[@name="Card Assignee" or @label="Card Assignee"]/following-sibling::XCUIElementTypeCell[1]//XCUIElementTypeStaticText[@name="Las Vegas" or @label="Las Vegas" or @value="Las Vegas"]')
  }

  private get userSelectionTitleIOS() {
    return $('-ios predicate string:name == "Select User" OR label == "Select User" OR name == "Select user" OR label == "Select user"')
  }

  private get lasVegasUserOptionIOS() {
    return $('//XCUIElementTypeStaticText[@name="Las Vegas" or @label="Las Vegas" or @value="Las Vegas"]/ancestor::XCUIElementTypeCell[1]')
  }

  private get lasVegasUserTextIOS() {
    return $('-ios predicate string:name == "Las Vegas" OR label == "Las Vegas" OR value == "Las Vegas"')
  }

  private get userSelectionSheetAndroid() {
    return $('(//*[@resource-id="assignBusinessCardUserSelection_screen"] | //*[contains(@content-desc,"Select User")])[1]')
  }

  private get lasVegasUserOptionAndroid() {
    return this.userOptionAndroidByName(this.selectedBusinessCardAssigneeName)
  }

  private userOptionAndroidByName(name: string) {
    return $(`(//android.view.View[@clickable="true" and (.//*[contains(@content-desc,"${name}")] or .//android.widget.TextView[contains(@text,"${name}")])])[1]`)
  }

  private get selectUserBtnAndroid() {
    return $('(//*[@resource-id="assignBusinessCardUserSelection_button_select"] | //*[contains(@content-desc,"Select") and not(contains(@content-desc,"Select User"))])[1]')
  }

  private get userCardLimitReachedAndroid() {
    return $('(//*[contains(@text,"User card limit reached") or contains(@content-desc,"User card limit reached") or contains(@text,"limit reached") or contains(@content-desc,"limit reached")])[1]')
  }

  private get userCardLimitReachedOkAndroid() {
    return $('//*[@text="OK" or @content-desc="OK"]')
  }

  private get androidAlertThirdButton() {
    return $('(//*[@resource-id="android:id/button3"] | //*[contains(@resource-id,"button3")])[1]')
  }

  private async tapAndroidElementCenter(el: WdioEl) {
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: clickGesture', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })
  }

  private async visibleAndroidAssigneeNames() {
    const source = await browser.getPageSource().catch(() => '')
    const names = new Set<string>()
    const ignored = new Set(['Drag handle', 'Search', 'Select User', 'Select user', 'Select'])
    for (const match of source.matchAll(/content-desc="([^"]+)"/g)) {
      const name = match[1].trim()
      if (!name || ignored.has(name) || !/\s/.test(name)) continue
      names.add(name)
    }
    return [...names]
  }

  private async dismissAndroidCardLimitIfPresent() {
    const limitShown =
      (await this.userCardLimitReachedAndroid.isExisting().catch(() => false)) ||
      (await this.androidAlertThirdButton.isExisting().catch(() => false))
    if (!limitShown) return false

    const okBtn = (await this.androidAlertThirdButton.isExisting().catch(() => false))
      ? this.androidAlertThirdButton
      : this.userCardLimitReachedOkAndroid
    await this.tap(okBtn).catch(() => {})
    await browser.pause(500)
    await this.userSelectionSheetAndroid.waitForExist({ timeout: 5000 }).catch(() => {})
    return true
  }

  private get continueBtnAndroid() {
    return $('(//*[@resource-id="assignBusinessCard_button_continue"] | //*[contains(@content-desc,"Continue")])[1]')
  }

  private get continueBtnIOS() {
    return $('//XCUIElementTypeButton[@name="addCardDesign_button_order" and @label="Continue"] | //XCUIElementTypeStaticText[@name="Continue" and @label="Continue" and @y>700]')
  }

  private get continueBtnA11yIOS() {
    return $('~addCardDesign_button_order')
  }

  private get cardDesignOrderBtnAndroid() {
    return $('(//*[@resource-id="cardDesignSelection_button_confirm"] | //*[contains(@content-desc,"Continue") or contains(@content-desc,"Order") or contains(@content-desc,"Confirm")])[1]')
  }

  private get cardDesignOrderBtnIOS() {
    return $('//XCUIElementTypeButton[@name="addCardDesign_button_order" and @label="Continue"] | //XCUIElementTypeStaticText[@name="Continue" and @label="Continue" and @y>700]')
  }

  private get assignCardSubmitBtnAndroid() {
    return $('(//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Assign Card"]] | //*[contains(@content-desc,"Assign Card")])[1]')
  }

  private get assignCardSubmitBtnIOS() {
    return $('//XCUIElementTypeButton[(@name="Confirm" or @label="Confirm" or @name="Get Physical Card" or @label="Get Physical Card") and @y>600] | //XCUIElementTypeStaticText[(@name="Confirm" or @label="Confirm" or @value="Confirm" or @name="Get Physical Card" or @label="Get Physical Card" or @value="Get Physical Card") and @y>700]')
  }

  private get assignCardPostSubmitAnchorIOS() {
    return $('-ios predicate string:(name CONTAINS[c] "card" OR label CONTAINS[c] "card") AND (name CONTAINS[c] "success" OR label CONTAINS[c] "success" OR name CONTAINS[c] "assigned" OR label CONTAINS[c] "assigned" OR name CONTAINS[c] "added" OR label CONTAINS[c] "added")')
  }

  private get changeCardTypeTitleAndroid() {
    return $('//*[@text="Change card type?" or @content-desc="Change card type?"]')
  }

  private get changeCardTypeTitleIOS() {
    return $('-ios predicate string:name == "Change card type?" OR label == "Change card type?"')
  }

  private get changeCardTypeConfirmBtnAndroid() {
    return $('(//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Confirm"]] | //*[contains(@content-desc,"Confirm")])[1]')
  }

  private get changeCardTypeConfirmBtnIOS() {
    return $('-ios predicate string:name == "Confirm" OR label == "Confirm"')
  }

  private get changeCardTypeConfirmSheetBtnIOS() {
    return $('//XCUIElementTypeStaticText[@name="Confirm" or @label="Confirm" or @value="Confirm"]/ancestor::XCUIElementTypeOther[2]')
  }

  private get cardTypeSelectionTitleAndroid() {
    return $('//*[@text="Select Card Type" or @content-desc="Select Card Type"]')
  }

  private get cardTypeSelectionTitleIOS() {
    return $('-ios predicate string:name == "Select Card Type" OR label == "Select Card Type"')
  }

  private get physicalCardOptionAndroid() {
    return $('(//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Physical Card"]] | //*[contains(@content-desc,"Physical Card")])[1]')
  }

  private get physicalCardOptionIOS() {
    return $('//XCUIElementTypeStaticText[@name="Physical Card" or @label="Physical Card" or @value="Physical Card"]/ancestor::XCUIElementTypeCell[1]')
  }

  private get physicalCardOptionContainerIOS() {
    return $('//XCUIElementTypeStaticText[contains(@name,"Physical") or contains(@label,"Physical") or contains(@value,"Physical")]/ancestor::XCUIElementTypeOther[2]')
  }

  private get cardTypeSelectionCloseBtnIOS() {
    return $('//XCUIElementTypeButton[@name="Close" or @label="Close" or contains(@name,"close") or contains(@label,"close") or contains(@name,"Close") or contains(@label,"Close")]')
  }

  private get assigneeAddressTitleAndroid() {
    return $('//*[contains(@text,"address") or contains(@text,"Address") or contains(@content-desc,"address") or contains(@content-desc,"Address")]')
  }

  private get assigneeAddressTitleIOS() {
    return $('-ios predicate string:name CONTAINS "address" OR label CONTAINS "address" OR name CONTAINS "Address" OR label CONTAINS "Address"')
  }

  private get cardAssignedSuccessTitleAndroid() {
    return $('//*[contains(@text,"assigned successfully") or contains(@text,"added successfully") or contains(@content-desc,"assigned successfully") or contains(@content-desc,"added successfully")]')
  }

  private get cardAssignedSuccessTitleIOS() {
    return $('-ios predicate string:name == "Card assigned successfully" OR label == "Card assigned successfully" OR name == "Card added successfully" OR label == "Card added successfully" OR name CONTAINS[c] "assigned successfully" OR label CONTAINS[c] "assigned successfully" OR name CONTAINS[c] "added successfully" OR label CONTAINS[c] "added successfully"')
  }

  private get successCloseBtnAndroid() {
    return $('(//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Close"]] | //*[contains(@content-desc,"Close")])[1]')
  }

  private get successCloseBtnIOS() {
    return $('-ios predicate string:name == "Close" OR label == "Close" OR name == "Done" OR label == "Done"')
  }

  private get assignCardSheetCloseBtnIOS() {
    return $('//XCUIElementTypeButton[@name="close" or @label="close" or @name="Close" or @label="Close" or contains(@name,"close") or contains(@label,"close")]')
  }

  private async isIOSAssignBusinessCardFormVisible() {
    if (!browser.isIOS) return false

    return (
      (await this.businessCardFormIOS.isExisting().catch(() => false)) ||
      (await this.cardTypeHeaderIOS.isExisting().catch(() => false)) ||
      (await this.cardTypeRowIOS.isExisting().catch(() => false)) ||
      (await this.cardAssigneeRowIOS.isExisting().catch(() => false)) ||
      (await this.continueBtnIOS.isExisting().catch(() => false))
    )
  }

  private async isIOSCardTypeSelectionVisible() {
    if (!browser.isIOS) return false

    return (
      (await this.cardTypeSelectionTitleIOS.isExisting().catch(() => false))
    )
  }

  private async isAndroidAfterContinueStateVisible() {
    if (!browser.isAndroid) return false

    return (
      (await this.cardDesignOrderBtnAndroid.isExisting().catch(() => false)) ||
      (await this.assigneeAddressTitleAndroid.isExisting().catch(() => false)) ||
      (await this.assignCardSubmitBtnAndroid.isExisting().catch(() => false))
    )
  }

  private async isIOSPhysicalCardTypeOptionAvailable() {
    if (!browser.isIOS) return false

    return (
      (await this.cardTypeSelectionTitleIOS.isExisting().catch(() => false)) ||
      (await this.physicalCardOptionIOS.isExisting().catch(() => false))
    )
  }

  private async isIOSPhysicalCardTypeSelected() {
    if (!browser.isIOS) return false

    return (
      (await this.isIOSAssignBusinessCardFormVisible()) &&
      (await this.continueBtnIOS.isExisting().catch(() => false))
    )
  }

  private async tapIOSCenter(el: any, timeoutMs = 10000) {
    await el.waitForExist({ timeout: timeoutMs })
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: tap', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })
  }

  private async closeIOSCardTypeSelection() {
    if (!browser.isIOS || !(await this.isIOSCardTypeSelectionVisible())) return

    const screen = await browser.getWindowSize()
    const closeButtons = await $$(
      '//XCUIElementTypeButton[@name="Close" or @label="Close" or contains(@name,"close") or contains(@label,"close") or contains(@name,"Close") or contains(@label,"Close")]'
    )

    for (const button of closeButtons) {
      const exists = await button.isExisting().catch(() => false)
      if (!exists) continue

      const location = await button.getLocation().catch(() => undefined)
      const size = await button.getSize().catch(() => undefined)
      if (!location || !size) continue

      const isTopRightClose = location.x >= screen.width * 0.55 && location.y <= screen.height * 0.25
      if (!isTopRightClose) continue

      await this.tapIOSCenter(button, 3000).catch(async () => {
        await button.click().catch(() => {})
      })
      await browser.pause(800)
      if ((await this.isIOSAssignBusinessCardFormVisible()) || !(await this.isIOSCardTypeSelectionVisible())) return
    }

    if (await this.cardTypeSelectionCloseBtnIOS.isExisting().catch(() => false)) {
      await this.tapIOSCenter(this.cardTypeSelectionCloseBtnIOS, 3000).catch(async () => {
        await this.tap(this.cardTypeSelectionCloseBtnIOS, 3000).catch(() => {})
      })
      await browser.pause(800)
    }

    if (await this.isIOSCardTypeSelectionVisible()) {
      await this.tapScreenPointIOS(0.92, 0.11, 'business-card-type-close-ios').catch(() => {})
      await browser.pause(800)
      if (await this.isIOSAssignBusinessCardFormVisible()) return
    }

    if (await this.isIOSCardTypeSelectionVisible()) {
      await this.tapScreenPointIOS(0.92, 0.18, 'business-card-type-close-ios-fallback').catch(() => {})
      await browser.pause(800)
    }
  }

  private async closeIOSAssignCardSheetIfPresent() {
    if (!browser.isIOS) return

    const assignSheetOpen =
      (await this.businessCardFormIOS.isExisting().catch(() => false)) ||
      (await this.assignCardSubmitBtnIOS.isExisting().catch(() => false))
    if (!assignSheetOpen) return

    const cardsBehind =
      (await this.cardsRootIOS.isExisting().catch(() => false)) ||
      (await this.createdCardNameIOS.isExisting().catch(() => false)) ||
      (await this.addNewCardButtonIOS.isExisting().catch(() => false))
    if (!cardsBehind) return

    const screen = await browser.getWindowSize()
    const closeButtons = await $$(
      '//XCUIElementTypeButton[@name="close" or @label="close" or @name="Close" or @label="Close" or contains(@name,"close") or contains(@label,"close")]'
    )

    for (const button of closeButtons) {
      const exists = await button.isExisting().catch(() => false)
      if (!exists) continue

      const location = await button.getLocation().catch(() => undefined)
      const size = await button.getSize().catch(() => undefined)
      if (!location || !size) continue

      const isTopRightClose = location.x >= screen.width * 0.55 && location.y <= screen.height * 0.25
      if (!isTopRightClose) continue

      await this.tapIOSCenter(button, 3000).catch(async () => {
        await button.click().catch(() => {})
      })
      await browser.pause(1000)
      break
    }

    if (await this.businessCardFormIOS.isExisting().catch(() => false)) {
      await this.tapIOSCenter(this.assignCardSheetCloseBtnIOS, 3000).catch(async () => {
        await this.tapScreenPointIOS(0.92, 0.11, 'assign-card-sheet-close-ios').catch(() => {})
      })
      await browser.pause(1000)
    }

    await browser.waitUntil(
      async () => !(await this.businessCardFormIOS.isExisting().catch(() => false)),
      { timeout: 7000, interval: 500 }
    ).catch(() => {})
  }

  private async isIOSCardDetailsReady() {
    if (!browser.isIOS) return false

    return await this.cardDetailsRootIOS.isExisting().catch(() => false)
  }

  private async isIOSCardDetailsActionsReady() {
    if (!browser.isIOS) return false

    return (
      (await this.freezeBtnIOS.isExisting().catch(() => false)) ||
      (await this.freezeLabelIOS.isExisting().catch(() => false)) ||
      (await this.unfreezeBtnIOS.isExisting().catch(() => false)) ||
      (await this.unfreezeLabelIOS.isExisting().catch(() => false)) ||
      (await this.moreBtnIOS.isExisting().catch(() => false)) ||
      (await this.blockBtnIOS.isExisting().catch(() => false)) ||
      (await this.reportBtnIOS.isExisting().catch(() => false)) ||
      (await this.reportLabelIOS.isExisting().catch(() => false))
    )
  }

  private async isIOSCardVerificationOtpVisible() {
    if (!browser.isIOS) return false

    return (
      (await this.cardVerificationOtpContainerIOS.isExisting().catch(() => false)) ||
      ((await this.cardVerificationTitleIOS.isExisting().catch(() => false)) &&
        (await this.cardVerificationOtpFirstSlotIOS.isExisting().catch(() => false)))
    )
  }

  private async getIOSCardVerificationOtp() {
    const explicitOtp = process.env.BUSINESS_CARD_OTP || process.env.CARD_CREATION_OTP || process.env.CARD_OTP
    if (explicitOtp) return explicitOtp.replace(/\D/g, '').slice(0, 6)

    const phone =
      process.env.BUSINESS_CARD_OTP_PHONE ||
      process.env.CARD_CREATION_OTP_PHONE ||
      process.env.OTP_PHONE ||
      process.env.MB_PHONE ||
      ''
    if (!phone) return '000000'

    const fetchDelayMs = Number(process.env.BUSINESS_CARD_OTP_FETCH_DELAY_MS || process.env.OTP_FETCH_DELAY_MS || 0)
    if (Number.isFinite(fetchDelayMs) && fetchDelayMs > 0) {
      await browser.pause(Math.floor(fetchDelayMs))
    }

    return OtpHelper.getLatestOtp({
      phone,
      timeoutMs: Number(process.env.BUSINESS_CARD_OTP_TIMEOUT_MS || process.env.OTP_TIMEOUT_MS || 90000),
      intervalMs: Number(process.env.BUSINESS_CARD_OTP_POLL_INTERVAL_MS || process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Number(process.env.BUSINESS_CARD_OTP_MAX_REQUESTS || 1),
    })
  }

  private async completeIOSCardVerificationIfNeeded(waitForAfterOtp?: () => Promise<boolean>) {
    if (!browser.isIOS || !(await this.isIOSCardVerificationOtpVisible())) return false

    const otp = (await this.getIOSCardVerificationOtp()).replace(/\D/g, '').slice(0, 6)
    if (otp.length !== 6) throw new Error(`Invalid iOS card verification OTP: ${otp}`)

    const firstSlot = this.cardVerificationOtpFirstSlotIOS
    await firstSlot.waitForExist({ timeout: 15000 })
    await firstSlot.click()
    await firstSlot.clearValue().catch(() => {})
    await firstSlot.addValue(otp).catch(async () => {
      for (const digit of otp) {
        await firstSlot.addValue(digit)
      }
    })

    const filled = await browser
      .waitUntil(
        async () => /\d/.test(String(await this.cardVerificationOtpLastSlotIOS.getAttribute('value').catch(() => ''))),
        { timeout: 3000, interval: 200 }
      )
      .catch(() => false)

    if (!filled) {
      await firstSlot.click().catch(() => {})
      await firstSlot.clearValue().catch(() => {})
      for (const digit of otp) {
        await firstSlot.addValue(digit).catch(() => {})
      }
    }

    const continueExists = await this.cardVerificationContinueIOS.isExisting().catch(() => false)
    if (continueExists) {
      await this.tapIOSCenter(this.cardVerificationContinueIOS, 3000).catch(async () => {
        await this.cardVerificationContinueIOS.click().catch(() => {})
      })
    }

    await browser.waitUntil(
      async () => {
        if (waitForAfterOtp && (await waitForAfterOtp())) return true
        if (await this.isIOSCardDetailsActionsReady()) return true
        if (await this.isIOSCreatedCardListVisible()) return true
        if (await this.cardAssignedSuccessTitleIOS.isExisting().catch(() => false)) return true
        return waitForAfterOtp ? false : !(await this.isIOSCardVerificationOtpVisible())
      },
      { timeout: 30000, interval: 500, timeoutMsg: 'Card verification OTP did not complete on iOS' }
    )
    return true
  }

  private async unlockIOSCardDetailsIfNeeded() {
    if (!browser.isIOS) return false

    const gateShown = await this.cardDetailsPasscodeGateIOS.isExisting().catch(() => false)
    if (!gateShown) return false

    const pin = process.env.MB_PIN || '2468'
    for (const digit of pin) {
      const keypadDigit = this.iosKeypadDigit(digit)
      await keypadDigit.waitForExist({ timeout: 5000 })
      await keypadDigit.click()
    }

    await browser.waitUntil(
      async () => {
        if (await this.completeIOSCardVerificationIfNeeded(async () => await this.isIOSCardDetailsActionsReady())) {
          return await this.isIOSCardDetailsActionsReady()
        }
        return await this.isIOSCardDetailsActionsReady()
      },
      { timeout: 20000, interval: 500, timeoutMsg: 'Card details actions did not appear after entering passcode on iOS' }
    )
    return true
  }

  private async openCreatedCardDetailsFromIOSList() {
    if (!browser.isIOS || (await this.isIOSCardDetailsActionsReady())) return

    if (await this.cardDetailsPasscodeGateIOS.isExisting().catch(() => false)) {
      await this.unlockIOSCardDetailsIfNeeded()
      return
    }

    if (await this.isIOSCardTypeSelectionVisible()) {
      await this.closeIOSCardTypeSelection()
    }

    if (await this.isIOSAssignBusinessCardFormVisible()) {
      await this.closeIOSAssignCardSheetIfPresent()
    }

    if (await this.tapIOSCreatedCardArtworkFromName()) return

    const cardAnchors = [
      this.activateMyCardBtnIOS,
      this.createdCardNameCellIOS,
      this.createdCardNameIOS,
      this.firstCardCellIOS,
      this.maskedCardItemIOS,
      this.activeCardItemIOS,
    ]

    for (const anchor of cardAnchors) {
      const exists = await anchor.isExisting().catch(() => false)
      if (!exists) continue

      await this.tapIOSCardListAnchor(anchor).catch(async () => {
        await this.tap(anchor, 3000).catch(() => {})
      })
      await browser.pause(1000)

      if (await this.unlockIOSCardDetailsIfNeeded()) return
      if (await this.completeIOSCardVerificationIfNeeded(async () => await this.isIOSCardDetailsActionsReady())) return
      if (await this.isIOSCardDetailsActionsReady()) return
    }
  }

  private async tapIOSCreatedCardArtworkFromName() {
    if (!(await this.createdCardNameIOS.isExisting().catch(() => false))) return false

    const location = await this.createdCardNameIOS.getLocation().catch(() => undefined)
    const size = await this.createdCardNameIOS.getSize().catch(() => undefined)
    const screen = await browser.getWindowSize()
    if (!location || !size) return false

    const centerX = Math.round(screen.width * 0.5)
    const cardMidY = Math.max(120, Math.round(location.y - 80))
    const points = [
      { x: centerX, y: cardMidY },
      { x: Math.round(screen.width * 0.35), y: cardMidY },
      { x: Math.round(screen.width * 0.65), y: cardMidY },
      { x: centerX, y: Math.max(120, Math.round(location.y - 120)) },
      { x: centerX, y: Math.max(120, Math.round(location.y - 45)) },
      { x: Math.round(location.x + size.width / 2), y: Math.round(location.y + size.height / 2) },
    ]

    for (const point of points) {
      await browser.execute('mobile: tap', point)
      await browser.pause(900)
      if (await this.unlockIOSCardDetailsIfNeeded()) return true
      if (await this.completeIOSCardVerificationIfNeeded(async () => await this.isIOSCardDetailsActionsReady())) return true
      if (await this.isIOSCardDetailsActionsReady()) return true
    }

    return false
  }

  private async tapIOSCardListAnchor(anchor: any) {
    const location = await anchor.getLocation()
    const size = await anchor.getSize()
    const screen = await browser.getWindowSize()
    const y = Math.round(location.y + Math.max(8, Math.min(size.height / 2, 44)))

    const points = [
      { x: Math.round(location.x + size.width / 2), y },
      { x: Math.round(screen.width * 0.5), y },
      { x: Math.round(screen.width * 0.82), y },
    ]

    for (const point of points) {
      await browser.execute('mobile: tap', point)
      await browser.pause(700)
      if (await this.unlockIOSCardDetailsIfNeeded()) return
      if (await this.completeIOSCardVerificationIfNeeded(async () => await this.isIOSCardDetailsActionsReady())) return
      if (await this.isIOSCardDetailsActionsReady()) return
    }
  }

  private async isIOSAssignmentCompleted() {
    if (!browser.isIOS) return false

    return (
      (await this.cardAssignedSuccessTitleIOS.isExisting().catch(() => false)) ||
      (await this.assignCardPostSubmitAnchorIOS.isExisting().catch(() => false)) ||
      (await this.successCloseBtnIOS.isExisting().catch(() => false)) ||
      (await this.viewMyCardsBtnIOS.isExisting().catch(() => false)) ||
      (await this.isIOSCardDetailsActionsReady()) ||
      (await this.isIOSCreatedCardListVisible())
    )
  }

  private async isIOSAssignCardSubmitCompleted() {
    if (!browser.isIOS) return false

    return (
      (await this.cardAssignedSuccessTitleIOS.isExisting().catch(() => false)) ||
      (await this.assignCardPostSubmitAnchorIOS.isExisting().catch(() => false)) ||
      (await this.successCloseBtnIOS.isExisting().catch(() => false)) ||
      (await this.viewMyCardsBtnIOS.isExisting().catch(() => false)) ||
      (await this.isIOSCardDetailsReady()) ||
      (await this.isIOSCreatedCardListVisible())
    )
  }

  private async isIOSCardDesignScreenVisible() {
    if (!browser.isIOS) return false

    return (
      (await this.cardDesignScreenIOS.isExisting().catch(() => false)) ||
      (await this.cardDesignOrderBtnIOS.isExisting().catch(() => false))
    )
  }

  private async isIOSCreatedCardListVisible() {
    if (!browser.isIOS) return false

    if (
      (await this.isIOSAssignBusinessCardFormVisible()) ||
      (await this.isIOSCardDesignScreenVisible())
    ) {
      return false
    }

    if (await this.activateMyCardBtnIOS.isExisting().catch(() => false)) return true
    if (await this.createdCardNameIOS.isExisting().catch(() => false)) return true
    if (await this.isIOSCardDetailsActionsReady()) return true

    return (
      (await this.isIOSCardsSurfaceVisible()) &&
      !(await this.isIOSAssignBusinessCardFormVisible()) &&
      !(await this.isIOSCardDesignScreenVisible())
    )
  }

  private async isIOSCreatedCardRemovalConfirmed() {
    if (!browser.isIOS) return false

    return (
      (await this.isIOSCardsListSurfaceVisible()) &&
      !(await this.isIOSCardDetailsActionsReady()) &&
      !(await this.activateMyCardBtnIOS.isExisting().catch(() => false)) &&
      !(await this.cardBlockedTitleIOS.isExisting().catch(() => false))
    )
  }

  private async isIOSCardsListSurfaceVisible() {
    if (!browser.isIOS) return false

    return (
      (await this.addNewCardButtonIOS.isExisting().catch(() => false)) ||
      ((await this.cardsNavTitleIOS.isExisting().catch(() => false)) &&
        (await this.createdCardNameIOS.isExisting().catch(() => false)))
    )
  }

  private async ensureIOSCardDetailsActionsReady(timeout = 20000) {
    if (!browser.isIOS) return

    await browser.waitUntil(
      async () => {
        if (await this.isIOSCardDetailsActionsReady()) return true
        await this.openCreatedCardDetailsFromIOSList()
        return await this.isIOSCardDetailsActionsReady()
      },
      { timeout, interval: 1000, timeoutMsg: 'Created card details actions were not available on iOS' }
    )
  }

  private async isIOSAfterContinueStateVisible() {
    if (!browser.isIOS) return false

    if (await this.isIOSCardDesignScreenVisible()) return true
    if (await this.assigneeAddressTitleIOS.isExisting().catch(() => false)) return true
    if (await this.isIOSAssignCardSubmitReady()) return true

    return this.isIOSCreatedCardListVisible()
  }

  private async isIOSAssignCardSubmitReady() {
    if (!browser.isIOS) return false

    return (
      (await this.assignCardSubmitBtnIOS.isExisting().catch(() => false))
    )
  }

  private async tapIOSAssignCardSubmit() {
    await this.assignCardSubmitBtnIOS.waitForExist({ timeout: 15000 })
    await this.tapIOSCenter(this.assignCardSubmitBtnIOS, 3000).catch(async () => {
      await this.tap(this.assignCardSubmitBtnIOS, 3000)
    })
    await browser.waitUntil(
      async () => await this.isIOSAssignCardSubmitCompleted(),
      // Staging can take ~30s before "Card assigned successfully" shows.
      { timeout: 90000, interval: 500, timeoutMsg: 'Assign Card submit did not advance on iOS' }
    )
  }

  private async tapIOSContinueAndWaitForNextStep() {
    const candidates = [
      this.continueBtnA11yIOS,
      this.continueBtnIOS,
    ]

    for (const candidate of candidates) {
      const exists = await candidate.isExisting().catch(() => false)
      if (!exists) continue

      await this.tapIOSCenter(candidate, 3000).catch(async () => {
        await this.tap(candidate, 3000).catch(() => {})
      })

      const opened = await browser.waitUntil(
        async () => await this.isIOSAfterContinueStateVisible(),
        { timeout: 3000, interval: 500 }
      ).catch(() => false)
      if (opened) return true
    }

    return false
  }

  public async openCardTypeSelection() {
    if (browser.isIOS) {
      await this.cardTypeRowIOS.waitForExist({ timeout: 15000 })
      await this.tap(this.cardTypeRowIOS)
      const confirmShown = await this.changeCardTypeTitleIOS.waitForExist({ timeout: 5000 }).catch(() => false)
      if (confirmShown) {
        if (await this.changeCardTypeConfirmSheetBtnIOS.isExisting().catch(() => false)) {
          await this.tapIOSCenter(this.changeCardTypeConfirmSheetBtnIOS, 3000).catch(async () => {
            await this.tap(this.changeCardTypeConfirmBtnIOS, 3000).catch(() => {})
          })
        } else {
          await this.tap(this.changeCardTypeConfirmBtnIOS)
        }
        await this.changeCardTypeTitleIOS.waitForExist({ timeout: 7000, reverse: true }).catch(() => {})
      }
      await browser.waitUntil(
        async () => await this.isIOSPhysicalCardTypeOptionAvailable(),
        { timeout: 10000, interval: 500, timeoutMsg: 'Card Type selection did not open on iOS' }
      )
      return
    }

    await this.tap(this.cardTypeRowAndroid)
    const confirmShown = await this.changeCardTypeTitleAndroid.waitForExist({ timeout: 5000 }).catch(() => false)
    if (confirmShown) {
      await this.tap(this.changeCardTypeConfirmBtnAndroid)
    }
    await this.cardTypeSelectionTitleAndroid.waitForExist({ timeout: 10000 })
  }

  public async selectPhysicalCardType() {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () => await this.isIOSPhysicalCardTypeOptionAvailable(),
        { timeout: 10000, interval: 500, timeoutMsg: 'Physical card type selection was not available on iOS' }
      )
      const candidates = [
        this.physicalCardOptionIOS,
      ]
      let tapped = false
      for (const candidate of candidates) {
        const exists = await candidate.isExisting().catch(() => false)
        if (!exists) continue
        await this.tapIOSCenter(candidate, 3000).catch(async () => {
          await this.tap(candidate, 3000).catch(() => {})
        })
        tapped = true
        break
      }
      if (!tapped) {
        throw new Error('Physical card type option did not exist on iOS')
      }
      await browser.pause(1000)
      if (!(await this.isIOSAssignBusinessCardFormVisible())) {
        await this.closeIOSCardTypeSelection()
      }
      await browser.waitUntil(
        async () => await this.isIOSPhysicalCardTypeSelected(),
        { timeout: 10000, interval: 500, timeoutMsg: 'Physical card type selector was not closed on iOS' }
      )
      await this.continueBtnIOS.waitForExist({ timeout: 10000 })
      return
    }
    await this.physicalCardOptionAndroid.waitForExist({ timeout: 10000 })
    await this.tap(this.physicalCardOptionAndroid)
    await this.cardAssigneeRowAndroid.waitForExist({ timeout: 10000 })
    await this.continueBtnAndroid.waitForExist({ timeout: 10000 })
  }

  private selectedCardTypeAndroid(type: 'Physical Card' | 'Virtual Card') {
    return this.cardTypeRowAndroid.$(
      `(./self::*[@content-desc="${type}"] | .//*[@text="${type}" or @content-desc="${type}"])[1]`,
    )
  }

  public async verifyChangingCardTypeClearsAssignee() {
    await this.openCardTypeSelection()
    await this.selectPhysicalCardType()
    await this.selectAvailableAssignee()
    if (browser.isIOS) {
      await this.verifyChangingCardTypeClearsAssigneeIOS()
      return
    }

    const selected = this.cardAssigneeSelectedAndroid
    await selected.waitForDisplayed({ timeout: 10000 })

    await this.tap(this.cardTypeRowAndroid)
    await this.changeCardTypeTitleAndroid.waitForDisplayed({ timeout: 10000 })
    await this.tap(this.changeCardTypeConfirmBtnAndroid)
    await this.cardTypeSelectionTitleAndroid.waitForDisplayed({ timeout: 10000 })
    const virtualOption = $('(//*[@content-desc="Virtual Card"] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Virtual Card"]])[1]')
    await this.tap(virtualOption)
    await this.selectedCardTypeAndroid('Virtual Card').waitForDisplayed({ timeout: 10000 })
    await this.cardAssigneeRowAndroid.waitForDisplayed({ timeout: 10000 })
    await selected.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  private async verifyChangingCardTypeClearsAssigneeIOS() {
    // The assignee step picks Las Vegas when listed, otherwise the first selectable user (e.g. Andrew Miller);
    // check whichever name is actually on the form.
    const assigneeName = $('(//XCUIElementTypeCell[@name="Card Assignee" or @label="Card Assignee"]/following-sibling::XCUIElementTypeCell[1]//XCUIElementTypeStaticText | //XCUIElementTypeStaticText[@label="CARD ASSIGNEE"]/following::XCUIElementTypeStaticText[1])[1]')
    await assigneeName.waitForExist({ timeout: 10000 })
    const name = String(await assigneeName.getAttribute('label').catch(() => '') || '')
    if (!name || name === 'Select User') throw new Error('No assignee was selected before changing the card type')
    const selected = $(`//XCUIElementTypeStaticText[@name="${name}" or @label="${name}"]`)
    await this.tap(this.cardTypeRowIOS)
    await this.changeCardTypeTitleIOS.waitForExist({ timeout: 10000 })
    await this.tap(this.changeCardTypeConfirmBtnIOS)
    const virtual = $('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="Virtual Card" or @name="Virtual Card"]]')
    await this.tap(virtual, 10000)
    const selectedType = $('//XCUIElementTypeStaticText[@name="Virtual Card" or @label="Virtual Card"]')
    await browser.waitUntil(async () => {
      return await this.isIOSAssignBusinessCardFormVisible()
        && !await this.isIOSCardTypeSelectionVisible()
        && await selectedType.isDisplayed()
    }, { timeout: 10000, timeoutMsg: 'Expected Virtual Card on the assignment form' })
    await selected.waitForExist({ reverse: true, timeout: 10000 })
  }

  public async verifyDismissingCardTypePreservesSelection() {
    await this.openCardTypeSelection()
    await this.selectPhysicalCardType()
    if (browser.isIOS) {
      await this.openCardTypeSelection()
      await this.closeIOSCardTypeSelection()
      await browser.waitUntil(async () => {
        return !await this.isIOSCardTypeSelectionVisible() && await this.isIOSPhysicalCardTypeSelected()
      }, { timeout: 10000, timeoutMsg: 'Expected Physical Card to remain selected' })
      return
    }

    await this.selectedCardTypeAndroid('Physical Card').waitForDisplayed({ timeout: 10000 })
    await this.openCardTypeSelection()
    await browser.back()
    await this.cardTypeSelectionTitleAndroid.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.selectedCardTypeAndroid('Physical Card').waitForDisplayed({ timeout: 10000 })
  }

  public async selectAvailableAssignee() {
    if (browser.isAndroid) {
      await this.cardAssigneeRowAndroid.waitForExist({
        timeout: 15000,
        timeoutMsg: 'Assign Card To row not found before selecting a business card assignee',
      })

      if (await this.cardAssigneeSelectedAndroid.isExisting().catch(() => false)) return

      await this.tap(this.cardAssigneeRowAndroid)
      await this.userSelectionSheetAndroid.waitForExist({
        timeout: 15000,
        timeoutMsg: 'Select User sheet did not open on Android',
      })

      const blockedAssignees: string[] = []
      const attemptedAssignees: string[] = []
      const assigneeNames = [...new Set([...BUSINESS_CARD_ASSIGNEE_NAMES, ...(await this.visibleAndroidAssigneeNames())])]
      for (const assigneeName of assigneeNames) {
        const userOption = this.userOptionAndroidByName(assigneeName)
        if (!(await userOption.isExisting().catch(() => false))) continue

        attemptedAssignees.push(assigneeName)
        this.selectedBusinessCardAssigneeName = assigneeName
        await this.tap(userOption)
        await browser.pause(600)
        if (
          (await this.userSelectionSheetAndroid.isExisting().catch(() => false)) &&
          !(await this.selectUserBtnAndroid.isEnabled().catch(() => false))
        ) {
          await this.tapAndroidElementCenter(userOption).catch(() => {})
          await browser.pause(600)
        }

        if (await this.dismissAndroidCardLimitIfPresent()) {
          blockedAssignees.push(assigneeName)
          continue
        }

        if (await this.userSelectionSheetAndroid.isExisting().catch(() => false)) {
          const selectEnabled = await browser.waitUntil(
            async () =>
              (await this.selectUserBtnAndroid.isExisting().catch(() => false)) &&
              (await this.selectUserBtnAndroid.isEnabled().catch(() => false)),
            { timeout: 5000, interval: 300, timeoutMsg: `Select button did not become enabled after choosing ${assigneeName}` },
          ).then(() => true).catch(() => false)
          if (!selectEnabled) continue
          await this.tap(this.selectUserBtnAndroid)
        }

        const selected = await browser.waitUntil(
          async () =>
            !(await this.userSelectionSheetAndroid.isExisting().catch(() => false)) &&
            (
              (await this.cardAssigneeSelectedAndroidByName(assigneeName).isExisting().catch(() => false)) ||
              (await this.continueBtnAndroid.isEnabled().catch(() => false))
            ),
          { timeout: 15000, interval: 500, timeoutMsg: `${assigneeName} assignee was not selected on Android` },
        ).then(() => true).catch(() => false)
        if (selected) return

        if (!(await this.userSelectionSheetAndroid.isExisting().catch(() => false))) {
          await this.tap(this.cardAssigneeRowAndroid).catch(() => {})
          await this.userSelectionSheetAndroid.waitForExist({ timeout: 5000 }).catch(() => {})
        }
      }

      throw new Error(
        `No available assignee found for physical business card. ` +
        `Attempted: ${attemptedAssignees.join(', ') || 'none'}. ` +
        `Blocked by card limit: ${blockedAssignees.join(', ') || 'none'}`
      )
    }

    if (!browser.isIOS) return

    await browser.waitUntil(
      async () => await this.isIOSAssignBusinessCardFormVisible(),
      { timeout: 10000, interval: 500, timeoutMsg: 'Assign Card form was not visible before selecting business card assignee on iOS' }
    )

    if (await this.cardAssigneeLasVegasSelectedIOS.isExisting().catch(() => false)) return

    // New build: the Assign Card form opens over Manage Cards (whose list also shows card holders), and
    // the users live in an assignBusinessCardUserSelection_screen sheet, one
    // assignBusinessCardUserSelection_button_select cell each. Open it via "Select User", pick Las Vegas
    // there if listed, otherwise the first selectable user, and confirm the name replaced "Select User".
    const selectUser = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label == "Select User" OR name == "person_placeholder")')
    const sheet = $('~assignBusinessCardUserSelection_screen')
    // The user cells are not descendants of the element named assignBusinessCardUserSelection_screen; match them by
    // their own id prefix (only the sheet uses it).
    const sheetRows = '//XCUIElementTypeCell[starts-with(@name,"assignBusinessCardUserSelection_button_select")]'
    await this.tap((await selectUser.isExisting().catch(() => false)) ? selectUser : this.cardAssigneeRowIOS, 3000)
    const hasSheet = await sheet.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
    if (!hasSheet) {
      // Older builds: the picker has no sheet id; keep the original Las Vegas selection.
      await this.tap(this.lasVegasUserOptionIOS, 3000)
    } else {
      const lasVegasRow = $(`${sheetRows}[.//XCUIElementTypeStaticText[@name="Las Vegas" or @label="Las Vegas"]]`)
      // Las Vegas first; if Las Vegas is at its card limit, try every other user in the sheet, scrolling the list
      // for users below the fold (Android also walks the whole list until one is under the limit).
      const tried = new Set<string>()
      const blocked: string[] = []
      const nextRow = async (): Promise<WebdriverIO.Element | undefined> => {
        for (let scroll = 0; scroll < 4; scroll++) {
          const rows = await $$(sheetRows).getElements().catch(() => [] as WebdriverIO.Element[])
          for (const row of rows) {
            const name = String(await row.getAttribute('name').catch(() => ''))
            if (name && !tried.has(name)) { tried.add(name); return row }
          }
          const last = rows[rows.length - 1]
          if (!last) return undefined
          const { x, y } = await last.getLocation()
          await browser.execute('mobile: dragFromToForDuration', { duration: 0.4, fromX: Math.round(x + 150), fromY: Math.round(y), toX: Math.round(x + 150), toY: Math.max(220, Math.round(y - 380)) }).catch(() => {})
          await browser.pause(700)
        }
        return undefined
      }
      // The sheet opens with a progress indicator; the user rows arrive a moment later.
      await $(`(${sheetRows})[1]`).waitForExist({ timeout: 20000 }).catch(() => {})
      const firstChoice = (await lasVegasRow.isExisting().catch(() => false)) ? await lasVegasRow.getElement() : undefined
      if (firstChoice) tried.add(String(await firstChoice.getAttribute('name').catch(() => '')))
      for (let attempt = 0; attempt < 25; attempt++) {
        const row = attempt === 0 && firstChoice ? firstChoice : await nextRow()
        if (!row) break
        // A user who already holds the maximum cards of this type raises "User card limit reached" a few seconds
        // after the tap; an alert left open swallows every later tap, so close it before and after each try.
        const limit = $('-ios predicate string:type IN {"XCUIElementTypeNavigationBar", "XCUIElementTypeStaticText"} AND label == "User card limit reached"')
        const closeLimit = async () => {
          if (!(await limit.isExisting().catch(() => false))) return
          const ok = $('(//*[@name="alert_button_OK"] | //XCUIElementTypeButton[@name="alert_button_close"])[1]')
          await ok.click().catch(() => {})
          await limit.waitForExist({ reverse: true, timeout: 5000 }).catch(() => {})
        }
        await closeLimit()
        const name = String(await row.getAttribute('name').catch(() => '')).replace('assignBusinessCardUserSelection_button_select_', '')
        await this.tap(row as unknown as WdioEl, 3000).catch(() => {})
        await browser.pause(800)
        const confirm = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Select" OR name == "Select")')
        if (await confirm.isExisting().catch(() => false)) await this.tap(confirm).catch(() => {})
        let outcome = 'none' as 'limit' | 'chosen' | 'none'
        await browser.waitUntil(async () => {
          if (await limit.isExisting().catch(() => false)) { outcome = 'limit'; return true }
          if (!(await sheet.isExisting().catch(() => false)) && !(await selectUser.isExisting().catch(() => false))) {
            outcome = 'chosen'
            return true
          }
          return false
        }, { timeout: 8000, interval: 400 }).catch(() => {})
        if (outcome === 'limit') {
          blocked.push(name)
          await closeLimit()
          continue
        }
        if (outcome === 'chosen') {
          console.log(`[BusinessCard] assignee chosen (iOS): ${name}`)
          break
        }
      }
      if (blocked.length) console.log(`[BusinessCard] users at their card limit (iOS): ${blocked.join(', ')}; tried ${tried.size}`)
    }

    await browser.waitUntil(
      async () =>
        (await this.isIOSAssignBusinessCardFormVisible()) &&
        !(await sheet.isExisting().catch(() => false)) &&
        !(await selectUser.isExisting().catch(() => false)),
      { timeout: 15000, interval: 500, timeoutMsg: 'No business card assignee was selected on iOS' }
    ).catch(async (error) => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label)="([^"]{1,50})"/g)].map((m) => m[1]))]
      console.log(`[BusinessCard] assignee not selected; screen shows: ${texts.slice(-60).join(' | ').slice(0, 1500)}`)
      throw error
    })
  }

  public async continueWithDefaultAssignee() {
    if (browser.isIOS) {
      await this.continueBtnIOS.waitForExist({
        timeout: 10000,
        interval: 500,
        timeoutMsg: 'Continue button did not exist on iOS',
      })
      if (!(await this.tapIOSContinueAndWaitForNextStep())) {
        throw new Error('Next card creation step did not appear after tapping Continue on iOS')
      }
      await browser.waitUntil(
        async () => await this.isIOSAfterContinueStateVisible(),
        { timeout: 15000, interval: 500, timeoutMsg: 'Next card creation step did not appear after Continue on iOS' }
      )
      return
    }
    await this.continueBtnAndroid.waitForExist({
      timeout: 10000,
      timeoutMsg: 'Continue button did not exist on Android',
    })
    await browser.waitUntil(
      async () => await this.continueBtnAndroid.isEnabled().catch(() => false),
      { timeout: 10000, interval: 500, timeoutMsg: 'Continue button did not become enabled on Android' },
    )
    await this.tap(this.continueBtnAndroid)
    await browser.waitUntil(
      async () => await this.isAndroidAfterContinueStateVisible(),
      { timeout: 15000, interval: 500, timeoutMsg: 'Next card creation step did not appear after Continue on Android' },
    )
  }

  public async orderDefaultCardDesign() {
    if (browser.isIOS) {
      if (await this.isIOSCreatedCardListVisible()) return

      await browser.waitUntil(
        async () =>
          (await this.isIOSCardDesignScreenVisible()) ||
          (await this.isIOSCreatedCardListVisible()) ||
          (await this.assigneeAddressTitleIOS.isExisting().catch(() => false)) ||
          (await this.isIOSAssignCardSubmitReady()),
        { timeout: 15000, interval: 500, timeoutMsg: 'Card design or created card state did not appear on iOS' }
      )
      if (await this.isIOSCreatedCardListVisible()) return
      if (
        (await this.assigneeAddressTitleIOS.isExisting().catch(() => false)) ||
        (await this.isIOSAssignCardSubmitReady())
      ) {
        return
      }
      await this.tap(this.cardDesignOrderBtnIOS)
      return
    }
    await this.tap(this.cardDesignOrderBtnAndroid)
  }

  public async confirmAssigneeAddressAndSubmit() {
    if (browser.isIOS) {
      if (await this.isIOSCreatedCardListVisible()) return

      await browser.waitUntil(
        async () =>
          (await this.assigneeAddressTitleIOS.isExisting().catch(() => false)) ||
          (await this.isIOSAssignCardSubmitReady()) ||
          (await this.isIOSCreatedCardListVisible()),
        { timeout: 15000, interval: 500, timeoutMsg: 'Assignee address confirmation screen did not appear on iOS' }
      )
      if (await this.isIOSCreatedCardListVisible()) return
      await browser.waitUntil(
        async () => await this.isIOSAssignCardSubmitReady(),
        { timeout: 15000, interval: 500, timeoutMsg: 'Assign Card submit CTA did not exist on iOS' }
      )
      await this.tapIOSAssignCardSubmit()
      return
    }
    await this.assigneeAddressTitleAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.assignCardSubmitBtnAndroid)
  }

  public async verifySuccessAndClose() {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () => await this.isIOSAssignmentCompleted(),
        { timeout: 120000, interval: 1000, timeoutMsg: 'Card assignment did not complete on iOS' }
      )

      const closeShown = await this.successCloseBtnIOS.isExisting().catch(() => false)
      if (closeShown) {
        await this.tap(this.successCloseBtnIOS)
        await this.cardAssignedSuccessTitleIOS.waitForExist({ timeout: 5000, reverse: true }).catch(() => {})
      }
      await this.closeIOSAssignCardSheetIfPresent()
      return
    }

    await this.cardAssignedSuccessTitleAndroid.waitForExist({ timeout: 15000 })
    await this.tap(this.successCloseBtnAndroid)

    const closed = await this.cardAssignedSuccessTitleAndroid.waitForExist({ timeout: 3000, reverse: true }).catch(() => false)
    if (closed) return

    const location = await this.successCloseBtnAndroid.getLocation()
    const size = await this.successCloseBtnAndroid.getSize()
    await browser.execute('mobile: clickGesture', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })

    await this.cardAssignedSuccessTitleAndroid.waitForExist({ timeout: 5000, reverse: true })
  }

  public async waitForCreatedCardReady() {
    if (browser.isIOS) {
      await this.closeIOSAssignCardSheetIfPresent()
      let openAttempts = 0
      let homeFallbackAttempts = 0
      await browser.waitUntil(
        async () => {
          if (await this.isIOSCardDetailsActionsReady()) return true
          if (await this.unlockIOSCardDetailsIfNeeded()) return true

          if (openAttempts < 12) {
            openAttempts += 1
            if (openAttempts > 3 && openAttempts % 4 === 0 && homeFallbackAttempts < 2) {
              homeFallbackAttempts += 1
              await this.reopenCardsFromHome().catch(() => {})
            }
            await this.openCreatedCardDetailsFromIOSList()
          }

          return (
            (await this.isIOSCardDetailsActionsReady()) ||
            (await this.unlockIOSCardDetailsIfNeeded())
          )
        },
        {
          timeout: 120000,
          interval: 1000,
          timeoutMsg: 'Created card details did not become ready on iOS',
        }
      )
      return
    }

    const ready = await this.freezeBtnAndroid.waitForExist({ timeout: 30000, interval: 1000 }).catch(() => false)
    if (ready) return

    await this.reopenCardsFromHome()
    await this.freezeBtnAndroid.waitForExist({
      timeout: 90000,
      interval: 1000,
      timeoutMsg: 'Created card details did not become ready after Home -> Cards fallback: Freeze button was not displayed',
    })
  }

  public async verifyCreatedPhysicalCardPending() {
    if (browser.isIOS) {
      // Android parity: Manage Cards lists a Physical card as PENDING (a pending card has no details actions yet).
      const pendingRow = $('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[starts-with(@label,"Physical")] and .//XCUIElementTypeStaticText[@label="PENDING" or @label="Pending"]]')
      await browser.waitUntil(
        async () => {
          if (await pendingRow.isExisting().catch(() => false)) return true
          const source = String(await browser.getPageSource().catch(() => ''))
          return /label="Manage Cards"/.test(source) && /label="Physical/.test(source) && /label="PENDING"/i.test(source)
        },
        { timeout: 30000, interval: 1000, timeoutMsg: 'Pending physical card was not visible on Manage Cards (iOS)' },
      )
      return
    }

    await browser.waitUntil(
      async () => {
        const manageShown = await this.manageCardsTitleAndroid.isExisting().catch(() => false)
        if (!manageShown) return false

        if (await this.createdPhysicalPendingCardAndroid.isExisting().catch(() => false)) return true
        if (await this.anyPhysicalPendingCardAndroid.isExisting().catch(() => false)) return true

        const source = await browser.getPageSource().catch(() => '')
        return /Physical/i.test(source) && /Pending/i.test(source)
      },
      {
        timeout: 30000,
        interval: 1000,
        timeoutMsg: `Pending physical card for "${this.selectedBusinessCardAssigneeName}" was not visible on Manage Cards`,
      }
    )
  }

  private async reopenCardsFromHome() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (browser.isIOS) {
      await this.homeTabIOS.waitForExist({ timeout: 10000 })
      await this.tap(this.homeTabIOS)
      await browser.pause(1000)
      await browser.waitUntil(
        async () => {
          if (await this.cardsTabIOSA11y.isExisting().catch(() => false)) {
            await this.tap(this.cardsTabIOSA11y).catch(() => {})
          } else {
            await this.tap(this.cardsTabIOS).catch(() => {})
          }
          return this.isIOSCreatedCardListVisible()
        },
        { timeout: 25000, interval: 1500 }
      )
      return
    }

    if (await this.homeTabAndroid.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroid).catch(() => {})
    } else if (await this.homeTabAndroidA11y.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroidA11y).catch(() => {})
    } else if (await this.homeTabAndroidXpath.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroidXpath).catch(() => {})
    }

    await browser.pause(1000)

    if (await this.cardsTabAndroidById.isDisplayed().catch(() => false)) {
      await this.tap(this.cardsTabAndroidById)
    } else {
      await this.tap(this.cardsTabAndroid)
    }
  }

  /* =========================
   * Card details screen
   * ========================= */

  private get cardNumberMaskedAndroid() {
    return $('//android.widget.TextView[starts-with(@text,"****")]')
  }

  private get cardNameInputAndroid() {
    return $('android.widget.EditText')
  }

  private get freezeBtnAndroid() {
    return $('(//*[@content-desc="Freeze"] | //*[contains(@content-desc,"Freeze") and not(contains(@content-desc,"Unfreeze"))])[1]')
  }

  private get freezeBtnAndroidUiSelector() {
    return $('//*[contains(@content-desc,"Freeze") and not(contains(@content-desc,"Unfreeze"))]')
  }

  private get freezeBtnIOS() {
    return $('~cards_button_freeze')
  }

  private get freezeLabelIOS() {
    return $('//XCUIElementTypeStaticText[(@name="Freeze" or @label="Freeze" or @value="Freeze") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  private get unfreezeBtnAndroid() {
    return $('(//*[@content-desc="Unfreeze"] | //*[contains(@content-desc,"Unfreeze")])[1]')
  }

  private get unfreezeBtnAndroidUiSelector() {
    return $('//*[contains(@content-desc,"Unfreeze")]')
  }

  private get unfreezeBtnIOS() {
    return $('~cards_button_unfreeze')
  }

  private get unfreezeLabelIOS() {
    return $('//XCUIElementTypeStaticText[(@name="Unfreeze" or @label="Unfreeze" or @value="Unfreeze") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  private get reportBtnAndroid() {
    return $('(//*[@content-desc="Report"] | //*[contains(@content-desc,"Report")])[1]')
  }

  private get reportBtnIOS() {
    return $('//XCUIElementTypeButton[(@name="Report" or @label="Report") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  private get reportLabelIOS() {
    return $('//XCUIElementTypeStaticText[(@name="Report" or @label="Report" or @value="Report") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  private get moreBtnIOS() {
    return $('~cards_button_more')
  }

  private get blockBtnIOS() {
    return $('~cards_button_block')
  }

  private get blockAlertTitleIOS() {
    return $('-ios predicate string:name == "Lost / Stolen / Damaged" OR label == "Lost / Stolen / Damaged"')
  }

  private get blockAlertConfirmBtnIOS() {
    return $('//XCUIElementTypeButton[(@name="Block" or @label="Block") and not(ancestor::XCUIElementTypeNavigationBar)] | //XCUIElementTypeStaticText[(@name="Block" or @label="Block" or @value="Block") and not(ancestor::XCUIElementTypeNavigationBar)]/ancestor::XCUIElementTypeOther[1]')
  }

  private get viewPinBtnAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[@text="View PIN"]]')
  }

  private get securityBtnAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Security"]]')
  }

  private get moreBtnAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[@text="More"]]')
  }

  private get addToGoogleWalletBtnAndroid() {
    return $('//android.view.View[@clickable="true"][.//*[@content-desc="Add To Google Wallet"]]')
  }

  private async iosActionContainer(label: 'Freeze' | 'Unfreeze' | 'Report', depth: number) {
    return $(`//XCUIElementTypeStaticText[(@name="${label}" or @label="${label}" or @value="${label}") and not(ancestor::XCUIElementTypeNavigationBar)]/ancestor::XCUIElementTypeOther[${depth}]`)
  }

  private async tapIOSCardDetailsAction(label: 'Freeze' | 'Report', waitFor: () => Promise<boolean>, timeoutMsg: string) {
    const directButton = label === 'Freeze' ? this.freezeBtnIOS : this.reportBtnIOS
    const directLabel = label === 'Freeze' ? this.freezeLabelIOS : this.reportLabelIOS

    const candidates = [
      directButton,
      await this.iosActionContainer(label, 1),
      await this.iosActionContainer(label, 2),
      await this.iosActionContainer(label, 3),
      directLabel,
    ]

    for (const candidate of candidates) {
      const exists = await candidate.isExisting().catch(() => false)
      if (!exists) continue

      await this.tapIOSCenter(candidate, 3000).catch(async () => {
        await this.tap(candidate, 3000).catch(() => {})
      })

      const completed = await browser.waitUntil(waitFor, { timeout: 7000, interval: 500 }).catch(() => false)
      if (completed) return
    }

    throw new Error(timeoutMsg)
  }

  private async isIOSBlockOrRemovalComplete() {
    return (
      (await this.cardBlockedTitleIOS.isExisting().catch(() => false)) ||
      (await this.isIOSCreatedCardRemovalConfirmed()) ||
      ((await this.isIOSCardsListSurfaceVisible()) &&
        !(await this.isIOSCardDetailsActionsReady()))
    )
  }

  public async tapFreeze() {
    if (browser.isIOS) {
      if (!(await this.isIOSCardDetailsActionsReady())) {
        await this.openCreatedCardDetailsFromIOSList()
      }
      await browser.waitUntil(
        async () =>
          (await this.freezeBtnIOS.isExisting().catch(() => false)) ||
          (await this.freezeLabelIOS.isExisting().catch(() => false)),
        { timeout: 15000, interval: 500, timeoutMsg: 'Freeze action was not displayed on iOS' }
      )
      await this.tapIOSCardDetailsAction(
        'Freeze',
        async () =>
          (await this.unfreezeBtnIOS.isExisting().catch(() => false)) ||
          (await this.unfreezeLabelIOS.isExisting().catch(() => false)),
        'Frozen card actions were not displayed on iOS'
      )
      return
    }
    await this.tap(this.freezeBtnAndroid)
    await browser.waitUntil(
      async () =>
        (await this.unfreezeBtnAndroid.isDisplayed().catch(() => false)) ||
        (await this.unfreezeBtnAndroid.isExisting().catch(() => false)) ||
        (await this.reportBtnAndroid.isDisplayed().catch(() => false)) ||
        (await this.reportBtnAndroid.isExisting().catch(() => false)),
      { timeout: 10000, interval: 500, timeoutMsg: 'Frozen card actions were not displayed' }
    )
  }

  public async tapReport() {
    if (browser.isIOS) {
      await this.ensureIOSCardDetailsActionsReady()

      if (!(await this.blockBtnIOS.isExisting().catch(() => false)) && await this.moreBtnIOS.isExisting().catch(() => false)) {
        await this.tapIOSCenter(this.moreBtnIOS, 3000).catch(async () => {
          await this.tap(this.moreBtnIOS, 3000).catch(() => {})
        })
        await browser.waitUntil(
          async () =>
            (await this.blockBtnIOS.isExisting().catch(() => false)) ||
            (await this.reportBtnIOS.isExisting().catch(() => false)) ||
            (await this.reportLabelIOS.isExisting().catch(() => false)),
          { timeout: 10000, interval: 500, timeoutMsg: 'More action did not expose block/report actions on iOS' }
        )
      }

      if (await this.blockBtnIOS.isExisting().catch(() => false)) {
        await this.tapIOSCenter(this.blockBtnIOS, 3000).catch(async () => {
          await this.tap(this.blockBtnIOS, 3000).catch(() => {})
        })

        await browser.waitUntil(
          async () =>
            (await this.blockAlertTitleIOS.isExisting().catch(() => false)) ||
            (await this.isIOSBlockOrRemovalComplete()),
          { timeout: 15000, interval: 500 }
        ).catch(() => {})

        if (await this.blockAlertTitleIOS.isExisting().catch(() => false)) {
          await this.tapIOSCenter(this.blockAlertConfirmBtnIOS, 3000).catch(async () => {
            await this.tap(this.blockAlertConfirmBtnIOS, 3000).catch(() => {})
          })
        }

        await browser.waitUntil(
          async () => await this.isIOSBlockOrRemovalComplete(),
          { timeout: 45000, interval: 1000, timeoutMsg: 'Block action did not complete on iOS' }
        )
        return
      }

      await browser.waitUntil(
        async () =>
          (await this.reportBtnIOS.isExisting().catch(() => false)) ||
          (await this.reportLabelIOS.isExisting().catch(() => false)),
        { timeout: 15000, interval: 500, timeoutMsg: 'Report action was not displayed on iOS' }
      )
      await this.tapIOSCardDetailsAction(
        'Report',
        async () => await this.cardBlockedTitleIOS.isExisting().catch(() => false),
        'Report action did not open block confirmation on iOS'
      )
      const alertDismissed = await this.dismissIOSPermissionAlertsIfPresent().catch(() => false)
      if (!alertDismissed) {
        await this.tapScreenPointIOS(0.5, 0.75, 'finger-ios-report-confirm').catch(() => {})
      }
      return
    }
    await this.tap(this.reportBtnAndroid)
    await this.tap(this.blockReportConfirmBtnAndroid)
  }

  public async verifyCardBlocked() {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () => await this.isIOSBlockOrRemovalComplete(),
        { timeout: 15000, interval: 500, timeoutMsg: 'Card block confirmation was not observed on iOS' }
      )
      return
    }
    await this.cardBlockedTitleAndroid.waitForExist({ timeout: 10000 })
  }

  public async tapViewMyCards() {
    if (browser.isIOS) {
      const alreadyOnCards = await this.isIOSCardsSurfaceVisible()
      if (alreadyOnCards) return
      await this.viewMyCardsBtnIOS.waitForExist({ timeout: 15000 })
      await this.tap(this.viewMyCardsBtnIOS)
      await browser.waitUntil(
        async () => await this.isIOSCardsSurfaceVisible(),
        { timeout: 15000, interval: 500, timeoutMsg: 'Cards screen did not load after View my Cards on iOS' }
      )
      return
    }

    const alreadyOnCards =
      (await this.addNewCardButtonAndroid.isDisplayed().catch(() => false)) ||
      (await this.addNewCardButtonAndroid.isExisting().catch(() => false))
    if (alreadyOnCards) return

    const shown = await this.viewMyCardsBtnAndroid.waitForExist({ timeout: 15000 }).catch(() => false)
    if (!shown) {
      const cardsShown =
        (await this.addNewCardButtonAndroid.isDisplayed().catch(() => false)) ||
        (await this.addNewCardButtonAndroid.isExisting().catch(() => false))
      if (cardsShown) return
      await this.viewMyCardsBtnAndroid.waitForExist({ timeout: 1 })
    }

    const location = await this.viewMyCardsBtnAndroid.getLocation()
    const size = await this.viewMyCardsBtnAndroid.getSize()
    await browser.execute('mobile: clickGesture', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    }).catch(async () => {
      await this.tap(this.viewMyCardsBtnAndroid)
    })

    await this.addNewCardButtonAndroid.waitForExist({ timeout: 15000 })
  }

  private async refreshIOSCardsSurfaceFromHome() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (await this.homeTabIOS.isExisting().catch(() => false)) {
      await this.tap(this.homeTabIOS).catch(() => {})
      await browser.pause(1000)
    }

    await browser.waitUntil(
      async () => {
        if (await this.cardsTabIOSA11y.isExisting().catch(() => false)) {
          await this.tap(this.cardsTabIOSA11y).catch(() => {})
        } else if (await this.cardsTabIOS.isExisting().catch(() => false)) {
          await this.tap(this.cardsTabIOS).catch(() => {})
        }

        return this.isIOSCardsSurfaceVisible()
      },
      { timeout: 15000, interval: 1000, timeoutMsg: 'Cards screen did not refresh on iOS' }
    )
  }

  public async verifyCardRemoved() {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () => {
          if (
            (await this.isIOSCardsSurfaceVisible()) &&
            (await this.isIOSCreatedCardRemovalConfirmed())
          ) return true

          await this.refreshIOSCardsSurfaceFromHome().catch(() => {})
          await browser.pause(2000)

          return (
            (await this.isIOSCardsSurfaceVisible()) &&
            (await this.isIOSCreatedCardRemovalConfirmed())
          )
        },
        { timeout: 30000, interval: 3000, timeoutMsg: 'Cards list was not stable after card removal on iOS' }
      )
      return
    }
    await this.addNewCardButtonAndroid.waitForExist({ timeout: 15000 })
  }

  /* =========================
   * Report card (permanent block)
   * ========================= */

  private get cardBlockedTitleAndroid() {
    return $('//*[@text="Your card has been blocked." or @content-desc="Your card has been blocked."]')
  }

  private get cardBlockedTitleIOS() {
    return $('-ios predicate string:name == "Your card has been blocked." OR label == "Your card has been blocked."')
  }

  private get blockReportConfirmBtnAndroid() {
    return $('(//*[@resource-id="android:id/button1"] | //*[contains(@resource-id,"button1")])[1]')
  }

  private get viewMyCardsBtnAndroid() {
    return $('(//*[contains(@content-desc,"View my Cards") or contains(@content-desc,"View my cards")] | //*[contains(@text,"View my Cards") or contains(@text,"View my cards")])[1]')
  }

  private get viewMyCardsBtnIOS() {
    return $('-ios predicate string:name == "View my Cards" OR label == "View my Cards" OR name == "View my cards" OR label == "View my cards"')
  }

  /* ---------- assignee address form rules (Android; the card is not submitted) ---------- */

  // Prefilled fields show no label, so they are found by order: Line 1, Line 2, City, Post Code (Country is a picker).
  private addressFieldAndroid(label: string) {
    const order: Record<string, number> = { 'Address Line 1': 1, 'Address Line 2': 2, City: 3, 'Post Code': 4 }
    return $(`(//android.widget.EditText)[${order[label]}]`)
  }

  private async isAssignSubmitEnabledAndroid() {
    return (await this.assignCardSubmitBtnAndroid.getAttribute('enabled').catch(() => 'false')) === 'true'
  }

  private async setAddressFieldAndroid(label: string, value: string) {
    const field = this.addressFieldAndroid(label)
    await field.waitForDisplayed({ timeout: 10000, timeoutMsg: `Assignee address field "${label}" not found` })
    await this.tap(field)
    await field.clearValue().catch(() => {})
    if (value) await field.setValue(value)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(600)
  }

  /** TC3401: the submit button needs Line 1, City and Post Code; Line 2 is optional. Leaves without submitting. */
  public async verifyAssigneeAddressRequiredFieldsAndroid() {
    await this.assigneeAddressTitleAndroid.waitForExist({ timeout: 15000 })
    await this.setAddressFieldAndroid('Address Line 2', '')
    if (!(await this.isAssignSubmitEnabledAndroid())) throw new Error('TC3401: submit should be enabled with Address Line 2 empty')
    const postCode = await this.addressFieldAndroid('Post Code').getText().catch(() => '')
    await this.setAddressFieldAndroid('Post Code', '')
    if (await this.isAssignSubmitEnabledAndroid()) throw new Error('TC3401: submit should be disabled once Post Code is cleared')
    await this.setAddressFieldAndroid('Post Code', /\d/.test(postCode) ? postCode : 'VLT 1010')
    await this.setAddressFieldAndroid('City', '')
    if (await this.isAssignSubmitEnabledAndroid()) throw new Error('TC3401: submit should be disabled once City is cleared')
    await this.setAddressFieldAndroid('City', 'Valletta')
    if (!(await this.isAssignSubmitEnabledAndroid())) throw new Error('TC3401: submit should be enabled again with all required fields')
  }

  /* ---------- assignee address rules (iOS) ---------- */

  // iOS address form: each text field is the sibling right after its label (Address Line 1/2, City, Post Code); no ids.
  // 2.26: an EMPTY field exposes only its placeholder label, no TextField; a looser following:: axis then landed on
  // the next field (Line 2 \u2192 the Country picker, Post Code \u2192 nothing), so stay within the label's own container.
  private assigneeAddressFieldIOS(label: string) {
    return $(`//XCUIElementTypeStaticText[@name="${label}"]/following-sibling::XCUIElementTypeTextField[1]`)
  }

  private async setAssigneeAddressFieldIOS(label: string, value: string) {
    const field = this.assigneeAddressFieldIOS(label)
    const labelText = $(`//XCUIElementTypeStaticText[@name="${label}"]`)
    await labelText.waitForExist({ timeout: 10000, timeoutMsg: `TC3401: ${label} field not found on the iOS address form` })
    const hasField = await field.isExisting().catch(() => false)
    // Tapping the placeholder label focuses the empty field (its TextField may only appear once focused).
    await this.tap(hasField ? field : labelText)
    if (hasField) {
      await field.clearValue().catch(() => {})
      const left = String(await field.getAttribute('value').catch(() => '') ?? '')
      if (left && left !== label) await browser.keys(Array(left.length + 2).fill('\uE003')).catch(() => {})
    }
    if (value) {
      if (await field.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) await field.setValue(value)
      else await browser.keys(value.split(''))
    }
    // iOS 2.26: WDA's default hideKeyboard cannot close this keyboard and retries for ~16 s; tap Return/Done instead.
    try {
      await browser.execute('mobile: hideKeyboard', { keys: ['Done', 'done', 'Return', 'return'] })
    } catch {
      await browser.hideKeyboard().catch(() => {})
    }
    await browser.pause(600)
  }

  private get getPhysicalCardBtnIOS() {
    return $('(//XCUIElementTypeButton[@name="Get Physical Card" or @label="Get Physical Card"] | //XCUIElementTypeStaticText[@name="Get Physical Card"])[1]')
  }

  /** Taps Get Physical Card while a required field is empty; the address form must stay and no card is created. */
  private async verifyAssigneeSubmitBlockedIOS(label: string) {
    await this.tap(this.getPhysicalCardBtnIOS).catch(() => {})
    const success = $('-ios predicate string:label CONTAINS[c] "assigned successfully" OR label CONTAINS[c] "added successfully"')
    if (await success.waitForExist({ timeout: 6000 }).then(() => true).catch(() => false)) {
      throw new Error(`TC3401: the card was assigned with ${label} empty (iOS)`)
    }
    if (!(await $('//XCUIElementTypeStaticText[@name="Address Line 1"]').isExisting().catch(() => false))) {
      throw new Error(`TC3401: Get Physical Card left the address form with ${label} empty (iOS)`)
    }
  }

  /**
   * TC3401 on iOS: Line 1, City and Post Code are required, Line 2 is optional. Get Physical Card is only tapped
   * while a required field is empty (a blocked submit); with Line 2 empty it is compared with the filled form and
   * never tapped, so no card is created. The original values are typed back.
   */
  public async verifyAssigneeAddressRequiredFieldsIOS() {
    await $('//XCUIElementTypeStaticText[@name="Address Line 1"]').waitForExist({ timeout: 20000, timeoutMsg: 'TC3401: assignee address form did not open (iOS)' })
    const read = async (label: string) => String(await this.assigneeAddressFieldIOS(label).getAttribute('value').catch(() => '') ?? '')
    const original: Record<string, string> = {}
    for (const label of ['Address Line 1', 'Address Line 2', 'City', 'Post Code']) original[label] = await read(label)
    const btnEnabled = async () => String(await this.getPhysicalCardBtnIOS.getAttribute('enabled').catch(() => '')) === 'true'
    const filledEnabled = await btnEnabled()

    await this.setAssigneeAddressFieldIOS('Address Line 2', '')
    const errorText = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "required" OR label CONTAINS[c] "enter" OR label CONTAINS[c] "invalid")')
    if (await errorText.isExisting().catch(() => false)) throw new Error('TC3401: clearing Address Line 2 showed a field error (iOS)')
    if ((await btnEnabled()) !== filledEnabled) throw new Error('TC3401: Get Physical Card changed state with only Address Line 2 empty (iOS)')

    for (const [label, fallback] of [['Post Code', 'VLT 1010'], ['City', 'Valletta'], ['Address Line 1', 'Triq il-Kbira 1']] as const) {
      await this.setAssigneeAddressFieldIOS(label, '')
      await this.verifyAssigneeSubmitBlockedIOS(label)
      await this.setAssigneeAddressFieldIOS(label, original[label] || fallback)
    }
    console.log(`[BusinessCard] TC3401 iOS: Line 2 optional (button state ${filledEnabled}), Line 1/City/Post Code block submit`)
  }

  /** Leaves the iOS Assign Card flow without submitting (back to Select a Card, then close the sheet). */
  public async leaveAssignCardIOS() {
    for (let i = 0; i < 3; i++) {
      const back = $('(//XCUIElementTypeNavigationBar[@name="Assign Card"]//XCUIElementTypeButton)[1]')
      if (await back.isExisting().catch(() => false)) await back.click().catch(() => {})
      const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "close" OR name CONTAINS "button_close")')
      if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
      await browser.pause(1000)
    }
  }

  /* ---------- report sheet on a frozen card (Android; Block is never tapped) ---------- */

  private cardsId(name: string) {
    return $(`(//*[@resource-id="${name}"] | //*[contains(@resource-id,"${name}")])[1]`)
  }

  private async waitForCardActionsAndroid() {
    await browser.waitUntil(async () =>
      (await this.cardsId('cards_button_freeze').isDisplayed().catch(() => false)) ||
      (await this.cardsId('cards_button_report').isDisplayed().catch(() => false)),
    { timeout: 60000, interval: 1000, timeoutMsg: 'Card actions did not load on the Cards tab' })
  }

  private async isCardFrozenAndroid() {
    return this.cardsId('cards_button_report').isDisplayed().catch(() => false)
  }

  /** Opens the Cards tab of the current business account and waits for the selected card's actions. */
  public async openBusinessCardActionsAndroid() {
    await this.tap(this.cardsId('navigation_button_cards'))
    await this.cardsId('cards_screen').waitForDisplayed({ timeout: 20000 })
    await this.waitForCardActionsAndroid()
  }

  /** Freezes the card if needed and returns whether it was active before, so the caller can restore it. */
  public async ensureCardFrozenAndroid() {
    if (await this.isCardFrozenAndroid()) return false
    await this.tap(this.cardsId('cards_button_freeze'))
    await this.cardsId('cards_button_report').waitForDisplayed({ timeout: 30000, timeoutMsg: 'Freezing did not offer Report' })
    return true
  }

  public async unfreezeCardAndroid() {
    if (!(await this.isCardFrozenAndroid())) return
    await this.tap(this.cardsId('cards_button_freeze'))
    await this.cardsId('cards_button_security').waitForDisplayed({ timeout: 30000, timeoutMsg: 'Unfreezing did not bring Security back' })
  }

  /**
   * TC3254 (Android counterpart): Report on a frozen card opens one "Lost / Stolen / Damaged" sheet with the
   * warning text and Block / Cancel. Cancel closes it and the card stays frozen (not blocked).
   */
  public async verifyReportSheetAndCancelAndroid() {
    await this.tap(this.cardsId('cards_button_report'))
    await $('//*[@text="Lost / Stolen / Damaged"]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC3254: Report did not open the Lost / Stolen / Damaged sheet' })
    await $('//*[contains(@text,"Are you sure you want to report this card?") and contains(@text,"You will not be able to use this card again")]').waitForDisplayed({
      timeout: 5000, timeoutMsg: 'TC3254: the report sheet does not show the warning text',
    })
    await $('//*[@text="Block"]').waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3254: the report sheet has no Block action' })
    const cancel = $('//*[@text="Cancel"]')
    await cancel.waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3254: the report sheet has no Cancel action' })
    await this.tapAndroidCenterPoint(cancel)
    await $('//*[@text="Lost / Stolen / Damaged"]').waitForDisplayed({ reverse: true, timeout: 10000, timeoutMsg: 'TC3254: Cancel did not close the report sheet' })
    if (!(await this.isCardFrozenAndroid())) throw new Error('TC3254: after Cancel the card should still be frozen with Report available')
  }
}

export default new BusinessCardPage()
