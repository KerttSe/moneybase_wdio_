import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import OtpHelper from '../helpers/otp.helper'
import { markBrowserStackStep, setBrowserStackNetwork } from '../helpers/browserstack.helper'
import HomeScreenPage from './HomeScreenPage'
import { loginPage } from './LoginPage'
import { AUTH } from '../data/credentials'
import { navTab } from '../helpers/navTab'
import physicalCardPage from './PhysicalCardCreationPage'

type CardSecurityControl = 'Swipe payments' | 'Contactless payments' | 'ATM withdrawals' | 'Online Transactions'

class CardManagementPage extends BasePage {
  private get cardsTab() {
    return navTab('Cards')
  }

  private get cardsNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Cards"]')
  }

  private get cardsScreenAndroid() {
    return $('(//*[@resource-id="cards_screen"] | //*[contains(@resource-id,"cards_screen")] | //*[@content-desc="cards_screen"])[1]')
  }

  private get jointAccountLabelIOS() {
    return $('~profilePicker_label_accountCode')
  }

  private get cardItemsIOS() {
    return $$('-ios predicate string:type == "XCUIElementTypeCell" AND name BEGINSWITH "card_item_"')
  }

  private get cardItemsAndroid() {
    return $$(
      '(//android.view.View[@resource-id="cards_screen"] | //*[contains(@resource-id,"cards_screen")])//*[@clickable="true" and @content-desc and @content-desc!="Search" and not(contains(@content-desc,"navigation")) and not(contains(@content-desc,"navigate"))]',
    )
  }

  private get selectedCardNameIOS() {
    return $('~cards_label_cardName')
  }

  private get primaryStarIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeImage" AND (name == "star.fill" OR label == "favourite")')
  }

  private get firstCardsPageIndicatorIOS() {
    return $('-ios predicate string:type == "XCUIElementTypePageIndicator" AND value BEGINSWITH "page 1"')
  }

  private get firstCardItemIOS() {
    return $('(//XCUIElementTypeCell[starts-with(@name, "card_item_") and @name != "card_item_addCard"])[1]')
  }

  private get firstCardItemAndroid() {
    return $(
      '((//android.view.View[@resource-id="cards_screen"] | //*[contains(@resource-id,"cards_screen")])//*[@clickable="true" and @content-desc and @content-desc!="Search" and not(contains(@content-desc,"navigation")) and not(contains(@content-desc,"navigate"))])[1]',
    )
  }

  private get viewPinButton() {
    return browser.isIOS
      ? $('~cards_button_viewPin')
      : $('(//*[@resource-id="cards_button_viewPin"] | //*[contains(@resource-id,"cards_button_viewPin")] | //*[@content-desc="View PIN" or @content-desc="View Pin"])[1]')
  }

  private get securityButton() {
    return browser.isIOS
      ? $('~cards_button_security')
      : $('(//*[@resource-id="cards_button_security"] | //*[contains(@resource-id,"cards_button_security")] | //*[@content-desc="Security" or @content-desc="Card Security"])[1]')
  }

  private get freezeButton() {
    return browser.isIOS
      ? $('~cards_button_freeze')
      : $('(//*[@resource-id="cards_button_freeze"] | //*[contains(@resource-id,"cards_button_freeze")] | //*[@content-desc="Freeze" or @text="Freeze"] | //android.widget.TextView[@text="Freeze"]/ancestor::*[@clickable="true"][1] | //*[@text="Freeze"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get freezeLabelIOS() {
    return $('//XCUIElementTypeStaticText[(@name="Freeze" or @label="Freeze" or @value="Freeze") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  private get unfreezeButtonIOS() {
    return $('~cards_button_unfreeze')
  }

  private get unfreezeLabelIOS() {
    return $('//XCUIElementTypeStaticText[(@name="Unfreeze" or @label="Unfreeze" or @value="Unfreeze") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  private get freezeTextAndroid() {
    return $('//*[@text="Freeze" or @content-desc="Freeze"]')
  }

  private get unfreezeTextAndroid() {
    return $('//*[@text="Unfreeze" or @content-desc="Unfreeze"]')
  }

  private get freezeActionAndroidByText() {
    return $('(//android.widget.TextView[@text="Freeze"]/ancestor::*[@clickable="true"][1] | //*[@text="Freeze"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get unfreezeActionAndroidByText() {
    return $('(//android.widget.TextView[@text="Unfreeze"]/ancestor::*[@clickable="true"][1] | //*[@text="Unfreeze"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get freezeActionAndroidByDesc() {
    return $('//*[@content-desc="Freeze"]/ancestor-or-self::*[@clickable="true"][1]')
  }

  private get unfreezeActionAndroidByDesc() {
    return $('//*[@content-desc="Unfreeze"]/ancestor-or-self::*[@clickable="true"][1]')
  }

  private get moreButton() {
    return browser.isIOS
      ? $('~cards_button_more')
      : $('(//*[@resource-id="cards_button_more"] | //*[contains(@resource-id,"cards_button_more")] | //*[@content-desc="More" and not(@resource-id="navigation_button_more")])[1]')
  }

  private get firstCardTransactionIOS() {
    // The new iOS build tags each row card_payments_transaction (amount may be in any currency).
    return $('(//*[@name="card_payments_transaction"] | //XCUIElementTypeCell[@visible="true" and .//XCUIElementTypeStaticText[contains(@name, "€") or contains(@label, "€")]])[1]')
  }

  private get firstCardTransactionAndroid() {
    return $('(//*[@clickable="true" and contains(@content-desc,"€")] | //android.view.View[@clickable="true"][.//android.widget.TextView[contains(@text, "€")]])[1]')
  }

  private get transactionDetailsBackButtonIOS() {
    return $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="BackButton" or @label="Cards"]')
  }

  private get transactionDetailsBackButtonAndroid() {
    return $('(//*[@resource-id="transactionDetails_button_back"] | //*[contains(@resource-id,"transactionDetails_button_back")] | //*[@content-desc="Navigate up" or @content-desc="Back"])[1]')
  }

  private get transactionDetailsIconIOS() {
    return $('//XCUIElementTypeImage[@name="card_payments_transaction" and @visible="true"]')
  }

  private get transactionDetailsAmountIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name CONTAINS "€" OR label CONTAINS "€")')
  }

  private get transactionDetailsHeaderIOS() {
    return $('~Details')
  }

  private get transactionDetailsHeaderAndroid() {
    return $('//*[@text="Processed" or @content-desc="Processed"]')
  }

  private get transactionDetailsSectionAndroid() {
    return $('//*[@text="DETAILS" or @content-desc="DETAILS"]')
  }

  private get transactionDetailsCardUsedIOS() {
    return $('~Card used')
  }

  private get transactionDetailsCardUsedAndroid() {
    return $('//*[@text="Card used" or @content-desc="Card used"]')
  }

  private get transactionDetailsDateTimeIOS() {
    return $('~Date & Time')
  }

  private get transactionDetailsDateTimeAndroid() {
    return $('//*[@text="Date & Time" or @content-desc="Date & Time"]')
  }

  private get securityNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Card Security"]')
  }

  private get moreMenuNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="More"]')
  }

  private get moreMenuCloseButtonIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="More"]//XCUIElementTypeButton[@name="close" or @label="close"]')
  }

  private moreMenuOptionIOS(label: 'Rename Card (Friendly name)' | 'Set as Primary Card' | 'Add New Card') {
    return $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND (name == "${label}" OR label == "${label}")`)
  }

  private moreMenuOptionAndroid(label: 'Rename Card (Friendly name)' | 'Add New Card') {
    return $(`(//*[@content-desc="${label}"] | //*[@text="${label}"])[1]`)
  }

  private get moreMenuRenameButtonAndroid() {
    return $('(//*[@resource-id="cards_button_renameCard"] | //*[contains(@resource-id,"cards_button_renameCard")] | //*[contains(@content-desc,"Rename Card")])[1]')
  }

  private get moreMenuAddNewCardButtonAndroid() {
    return $('(//*[@resource-id="cards_button_addNewCard"] | //*[contains(@resource-id,"cards_button_addNewCard")] | //*[contains(@content-desc,"Add New Card")])[1]')
  }

  private get verificationNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Verification"]')
  }

  private get verificationCloseButtonIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Verification"]//XCUIElementTypeButton[@name="close" or @label="close"]')
  }

  private get verificationCodeMessageIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name CONTAINS "Enter the 6-digit code" OR label CONTAINS "Enter the 6-digit code")')
  }

  private get verificationOtpInputIOS() {
    // The new iOS build types the code into one visible OTP_input_field (the OTP_entry_* slots are hidden).
    return $('(//XCUIElementTypeTextField[@name="OTP_input_field"] | //XCUIElementTypeTextView | //XCUIElementTypeTextField[starts-with(@name, "OTP_entry_")])[1]')
  }

  private get currentPasscodeNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Current Passcode"]')
  }

  private get currentPasscodeBackButtonIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Current Passcode"]//XCUIElementTypeButton[@name="BackButton" or @label="Cards"]')
  }

  private get currentPasscodeTitleAndroid() {
    return $('//*[@text="Current Passcode" or @content-desc="Current Passcode"]')
  }

  private get viewPinPasscodeMessageAndroid() {
    return $('//*[contains(@text,"Enter your passcode") or contains(@content-desc,"Enter your passcode")]')
  }

  private get viewPinPasscodeMessageIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name == "Enter your passcode to view PIN" OR label == "Enter your passcode to view PIN")')
  }

  private passcodeKeyIOS(digit: string) {
    return $(`~loginKeyPad_${digit}`)
  }

  private passcodeKeyAndroid(digit: string) {
    return $(`(//*[@content-desc="${digit}"] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="${digit}"]])[1]`)
  }

  private get pinNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="PIN"]')
  }

  private get pinTitleAndroid() {
    return $('//*[@text="PIN" or @content-desc="PIN"]')
  }

  private get pinScreenAndroid() {
    return $('(//*[@resource-id="pin_screen"] | //*[contains(@resource-id,"pin_screen")] | //*[@content-desc="pin_screen"])[1]')
  }

  private get pinBackButtonIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="PIN"]//XCUIElementTypeButton[@name="BackButton" or @label="Cards"]')
  }

  private get cardPinTitleIOS() {
    return $('~Your card PIN')
  }

  private get cardPinTitleAndroid() {
    return $('//*[@text="Your card PIN" or @content-desc="Your card PIN"]')
  }

  private get cardPinValueIOS() {
    return $('//XCUIElementTypeStaticText[@name="Your card PIN"]/following::XCUIElementTypeStaticText[string-length(translate(@name, " 0123456789", "")) = 0 and string-length(translate(@name, " ", "")) = 4][1]')
  }

  private get pinSecurityTimeoutIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name CONTAINS "For your own security" OR label CONTAINS "For your own security")')
  }

  private get pinSecurityTimeoutAndroid() {
    return $('//*[contains(@text,"For your own security") or contains(@content-desc,"For your own security")]')
  }

  private get pinDoneButtonIOS() {
    return $('~Done')
  }

  private get pinDoneButtonAndroid() {
    return $('//*[@text="Done" or @content-desc="Done"]')
  }

  private get securityTitleAndroid() {
    return $('//*[@text="Card Security" or @content-desc="Card Security"]')
  }

  private get securityBackButtonIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Card Security"]//XCUIElementTypeButton[@name="BackButton" or @label="Cards"]')
  }

  private securityControlLabel(control: CardSecurityControl) {
    return browser.isIOS
      ? $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND (name == "${control}" OR label == "${control}")`)
      : $(`//*[@text="${control}" or @content-desc="${control}"]`)
  }

  private securityControlSwitchIOS(control: CardSecurityControl) {
    return $(`//XCUIElementTypeStaticText[@name="${control}" or @label="${control}"]/following-sibling::XCUIElementTypeSwitch[1]`)
  }

  private async securityControlSwitchAndroid(control: CardSecurityControl) {
    const label = this.securityControlLabel(control)
    await label.waitForDisplayed({ timeout: 10000 })

    const labelLocation = await label.getLocation()
    const labelSize = await label.getSize()
    const labelCenterY = labelLocation.y + labelSize.height / 2
    const switches = await $$('//*[@checkable="true" and @clickable="true"]')
    let best: { element: WebdriverIO.Element; score: number } | undefined

    for (const candidate of switches) {
      if (!(await candidate.isDisplayed().catch(() => false))) continue

      const location = await candidate.getLocation().catch(() => undefined)
      const size = await candidate.getSize().catch(() => undefined)
      if (!location || !size) continue

      const centerX = location.x + size.width / 2
      const centerY = location.y + size.height / 2
      if (centerX <= labelLocation.x + labelSize.width) continue
      if (centerY < labelLocation.y - 20 || centerY > labelLocation.y + 260) continue

      const score = Math.abs(centerY - labelCenterY)
      if (!best || score < best.score) best = { element: candidate as WebdriverIO.Element, score }
    }

    if (!best) {
      await this.debugSnapshot(`card-management-android-${control.replace(/\s+/g, '-').toLowerCase()}-switch-not-found`)
      throw new Error(`Security switch was not found for ${control} on Android`)
    }

    return best.element
  }

  private async getSecuritySwitchValueIOS(control: CardSecurityControl) {
    return String(await this.securityControlSwitchIOS(control).getAttribute('value').catch(() => ''))
  }

  private async isSecuritySwitchCheckedAndroid(control: CardSecurityControl) {
    const securitySwitch = await this.securityControlSwitchAndroid(control)
    return String(await securitySwitch.getAttribute('checked').catch(() => 'false')) === 'true'
  }

  private async isAndroidPinDisplayed() {
    return (
      (await this.pinTitleAndroid.isExisting().catch(() => false)) ||
      (await this.cardPinTitleAndroid.isExisting().catch(() => false)) ||
      (await this.pinDoneButtonAndroid.isExisting().catch(() => false))
    )
  }

  private async waitForAndroidCardPinValue(timeoutMs = 10000) {
    await browser.waitUntil(async () => {
      // Try UiSelector textMatches (legacy builds)
      const values = await (async () => { try { return await $$('//*[string-length(@text) = 4 and translate(@text,"0123456789","") = ""]') } catch { return [] } })()
      for (const value of values) {
        if (await value.isDisplayed().catch(() => false) || await value.isExisting().catch(() => false)) return true
      }
      // Compose fallback: look for 4-digit content-desc
      const descValues = await (async () => { try { return await $$('//*[string-length(@content-desc) = 4 and translate(@content-desc,"0123456789","") = ""]') } catch { return [] } })()
      for (const value of descValues) {
        if (await value.isExisting().catch(() => false)) return true
      }
      return false
    }, {
      timeout: timeoutMs,
      interval: 500,
      timeoutMsg: 'Card PIN value was not displayed on Android',
    })
  }

  private async tapElementCenterIOS(el: WebdriverIO.Element) {
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: tap', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })
  }

  private async waitForCardsLoaded() {
    if (browser.isIOS) {
      await this.cardsNavBarIOS.waitForExist({ timeout: 20000 })
      if ((AUTH.individualAccountCode ?? 'VEG40002') !== 'VEG40002') return
      await this.jointAccountLabelIOS.waitForExist({ timeout: 10000 })
      const account = await this.jointAccountLabelIOS.getAttribute('label').catch(() => '')
      if (!/Joint/i.test(account)) {
        throw new Error(`Expected Joint account on Cards screen, got "${account}"`)
      }
      return
    }

    await browser.waitUntil(
      async () =>
        (await this.cardsScreenAndroid.isExisting().catch(() => false)) ||
        (await this.freezeTextAndroid.isExisting().catch(() => false)) ||
        (await this.unfreezeTextAndroid.isExisting().catch(() => false)) ||
        (await this.freezeButton.isExisting().catch(() => false)),
      { timeout: 20000, interval: 500, timeoutMsg: 'Cards screen did not load on Android' },
    )
  }

  private async ensureActiveCardControlsVisible() {
    if (browser.isIOS) {
      // After the transactions step the Cards list is scrolled down and SwiftUI drops the card actions
      // from the tree; scroll back to the top before looking for Freeze/Unfreeze.
      for (let i = 0; i < 4 && !((await this.isFreezeActionVisibleIOS()) || (await this.isUnfreezeActionVisibleIOS())); i++) {
        await browser.execute('mobile: swipe', { direction: 'down' }).catch(() => {})
        await browser.pause(600)
      }
      await browser.waitUntil(
        async () => (await this.isFreezeActionVisibleIOS()) || (await this.isUnfreezeActionVisibleIOS()),
        { timeout: 20000, interval: 500, timeoutMsg: 'Freeze/Unfreeze action was not visible on iOS' }
      )
      return
    }

    const controlsVisible = async () =>
      (await this.isFreezeActionVisibleAndroid()) || (await this.isUnfreezeActionVisibleAndroid())

    // Cards sync slowly on staging: the tab first shows only the "Add New Card" placeholder and the
    // real cards arrive later. Wait in rounds and reopen the tab between rounds to trigger a refresh.
    for (let round = 0; round < 4; round += 1) {
      if (await browser.waitUntil(controlsVisible, { timeout: round === 0 ? 20000 : 25000, interval: 500 }).then(() => true).catch(() => false)) return

      await this.tap(this.firstCardItemAndroid, 8000).catch(() => {})
      if (await browser.waitUntil(controlsVisible, { timeout: 8000, interval: 500 }).then(() => true).catch(() => false)) return

      await markBrowserStackStep(`Cards not synced yet (round ${round + 1}), reopening Cards tab`)
      await this.reopenCardsTabAndroid()
    }
    throw new Error('Freeze/Unfreeze action was not visible on Android (cards did not sync within ~2.5 min)')
  }

  private async reopenCardsTabAndroid() {
    await this.tap(navTab('Home'), 8000).catch(() => {})
    await browser.pause(2000)
    await this.tap(this.cardsTab, 10000).catch(() => {})
    await this.waitForCardsLoaded().catch(() => {})
  }

  private async waitForAndroidSelectedCardLoaded(timeoutMs = 15000) {
    await browser.waitUntil(
      async () =>
        (await this.cardsScreenAndroid.isDisplayed().catch(() => false)) &&
        (
          (await this.viewPinButton.isExisting().catch(() => false)) ||
          (await this.securityButton.isExisting().catch(() => false)) ||
          (await this.moreButton.isExisting().catch(() => false)) ||
          (await this.isFreezeActionVisibleAndroid()) ||
          (await this.isUnfreezeActionVisibleAndroid())
        ),
      {
        timeout: timeoutMs,
        interval: 500,
        timeoutMsg: 'Selected card details were not visible on Android Cards screen',
      }
    )
  }

  private async isFreezeActionVisibleAndroid() {
    return (
      (await this.freezeButton.isExisting().catch(() => false)) ||
      (await this.freezeActionAndroidByText.isExisting().catch(() => false)) ||
      (await this.freezeActionAndroidByDesc.isExisting().catch(() => false)) ||
      (await this.freezeTextAndroid.isExisting().catch(() => false))
    )
  }

  private async isUnfreezeActionVisibleAndroid() {
    return (
      (await this.unfreezeActionAndroidByText.isExisting().catch(() => false)) ||
      (await this.unfreezeActionAndroidByDesc.isExisting().catch(() => false)) ||
      (await this.unfreezeTextAndroid.isExisting().catch(() => false))
    )
  }

  private async tapAndroidCardAction(label: 'Freeze' | 'Unfreeze', waitFor: () => Promise<boolean>, timeoutMsg: string) {
    const candidates = label === 'Freeze'
      ? [this.freezeButton, this.freezeActionAndroidByText, this.freezeActionAndroidByDesc, this.freezeTextAndroid]
      : [this.unfreezeActionAndroidByText, this.unfreezeActionAndroidByDesc, this.unfreezeTextAndroid]

    for (const candidate of candidates) {
      const displayed = await candidate.isDisplayed().catch(() => false) || await candidate.isExisting().catch(() => false)
      if (!displayed) continue

      await this.tap(candidate).catch(async () => {
        const location = await candidate.getLocation().catch(() => null)
        const size = await candidate.getSize().catch(() => null)
        if (location && size) {
          await browser.execute('mobile: clickGesture', {
            x: Math.round(location.x + size.width / 2),
            y: Math.round(location.y + size.height / 2),
          })
        }
      })

      const completed = await browser.waitUntil(waitFor, { timeout: 30000, interval: 500 }).catch(() => false)
      if (completed) return
    }

    await this.debugSnapshot(`card-management-android-${label.toLowerCase()}-not-completed`)
    throw new Error(timeoutMsg)
  }

  private async ensureSecurityActionVisible() {
    if (browser.isIOS) {
      // A frozen card shows Unfreeze and no Security (VEG's joint ** 0158 was frozen on 2026-12-15): move along the
      // carousel to a card that is not frozen instead of changing the card's state. Read-only.
      for (let i = 0; i < 3; i += 1) {
        if (await this.securityButton.waitForExist({ timeout: i === 0 ? 8000 : 5000 }).then(() => true).catch(() => false)) return
        if (!(await this.isUnfreezeActionVisibleIOS())) break
        const card = $('-ios predicate string:name BEGINSWITH "card_item_"')
        const r = await card.getElementRect(await card.elementId).catch(() => null)
        const { width } = await browser.getWindowRect()
        const y = r ? Math.round(r.y + r.height / 2) : 300
        console.log(`[Cards] iOS selected card is frozen; swiping to the next card (${i + 1})`)
        await browser.execute('mobile: dragFromToForDuration', { duration: 0.3, fromX: Math.round(width * 0.85), fromY: y, toX: Math.round(width * 0.15), toY: y }).catch(() => {})
        await browser.pause(1500)
      }
      await this.securityButton.waitForExist({ timeout: 12000 })
      return
    }

    await this.securityButton.waitForDisplayed({ timeout: 20000 })
  }

  private async iosCardActionContainer(label: 'Freeze' | 'Unfreeze', depth: number) {
    return $(`//XCUIElementTypeStaticText[(@name="${label}" or @label="${label}" or @value="${label}") and not(ancestor::XCUIElementTypeNavigationBar)]/ancestor::XCUIElementTypeOther[${depth}]`)
  }

  private async isFreezeActionVisibleIOS() {
    return (
      (await this.freezeButton.isExisting().catch(() => false)) ||
      (await this.freezeLabelIOS.isExisting().catch(() => false))
    )
  }

  private async isUnfreezeActionVisibleIOS() {
    return (
      (await this.unfreezeButtonIOS.isExisting().catch(() => false)) ||
      (await this.unfreezeLabelIOS.isExisting().catch(() => false))
    )
  }

  private async tapIOSCardAction(label: 'Freeze' | 'Unfreeze', waitFor: () => Promise<boolean>, timeoutMsg: string) {
    const directButton = label === 'Freeze' ? this.freezeButton : this.unfreezeButtonIOS
    const directLabel = label === 'Freeze' ? this.freezeLabelIOS : this.unfreezeLabelIOS
    const candidates = [
      directButton,
      await this.iosCardActionContainer(label, 1),
      await this.iosCardActionContainer(label, 2),
      await this.iosCardActionContainer(label, 3),
      directLabel,
    ]

    for (const candidate of candidates) {
      const exists = await candidate.isExisting().catch(() => false)
      if (!exists) continue

      await this.tapElementCenterIOS(candidate as unknown as WebdriverIO.Element).catch(async () => {
        await this.tap(candidate).catch(() => {})
      })

      const completed = await browser.waitUntil(waitFor, { timeout: 30000, interval: 500 }).catch(() => false)
      if (completed) return
    }

    await this.debugSnapshot(`card-management-ios-${label.toLowerCase()}-not-completed`)
    throw new Error(timeoutMsg)
  }

  private async scrollToFirstCardTransactionAndroid(timeoutMs = 15000) {
    const deadline = Date.now() + timeoutMs
    let attempts = 0

    while (Date.now() < deadline) {
      if (await this.firstCardTransactionAndroid.isDisplayed().catch(() => false)) return

      await browser.execute('mobile: scrollGesture', {
        left: 40,
        top: 900,
        width: 1000,
        height: 1050,
        direction: 'down',
        percent: 0.7,
      }).catch(async () => {
        await browser.performActions([{
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x: 540, y: 1800 },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 120 },
            { type: 'pointerMove', duration: 550, x: 540, y: 900 },
            { type: 'pointerUp', button: 0 },
          ],
        }]).catch(() => {})
        await browser.releaseActions().catch(() => {})
      })

      attempts += 1
      if (attempts >= 6) break
      await browser.pause(350)
    }

    await this.debugSnapshot('card-management-android-transaction-not-found')
    throw new Error('No card transactions found on Android Cards screen')
  }

  /**
   * Lead TC5926 (iOS): an active card with no transactions shows "No transactions yet" under its actions.
   * Read-only: only the Cards tab is opened. Fails if the shown card has transactions (fixture changed).
   */
  public async verifyActiveCardWithoutTransactionsShowsEmptyState(cardLast4: string) {
    await this.openCardsTab()
    const card = $(`-ios predicate string:type == "XCUIElementTypeCell" AND name ENDSWITH "${cardLast4}"`)
    await card.waitForExist({ timeout: 20000, timeoutMsg: `TC5926: card ·· ${cardLast4} is not on the Cards tab` })
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Freeze"').waitForExist({ timeout: 10000, timeoutMsg: 'TC5926: the shown card is not active (no Freeze action)' })
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "No transactions yet"')
      .waitForExist({ timeout: 15000, timeoutMsg: 'TC5926: an active card with no transactions should show "No transactions yet"' })
  }

  public async openCardsTab() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const alreadyOpen = browser.isIOS
      ? await this.cardsNavBarIOS.isExisting().catch(() => false)
      : (await this.cardsScreenAndroid.isDisplayed().catch(() => false)) || (await this.cardsScreenAndroid.isExisting().catch(() => false))
    if (!alreadyOpen) {
      if (browser.isAndroid) await this.stabilizeAndroidHomeSurface(10000).catch(() => false)
      await this.cardsTab.waitForExist({ timeout: 20000 })
      await this.tap(this.cardsTab)
    }

    await this.waitForCardsLoaded()
    await this.ensureActiveCardControlsVisible()
    await markBrowserStackStep('Opened Cards')
  }

  /* ========================
   * RENAME CARD (Android 2.28): the friendly name under the card (e.g. "PETER'S STARTER CARD ★", ★ = primary) is an
   * inline EditText. Cards > More > "Rename Card (Friendly name)" (cards_button_renameCard) focuses it; Enter saves.
   * There is no Cancel: leaving the field also keeps what was typed, so every check puts the original name back.
   * ====================== */

  /** Set after a name was saved: a second save in the same app run does not stick, so the app is restarted first. */
  private cardNameSavedThisRunAndroid = false

  /** Force-stops and reopens the app, enters the passcode and waits for Home. */
  private async relaunchAndUnlockAndroid() {
    const caps = browser.capabilities as Record<string, unknown>
    const pkg = String(caps['appium:appPackage'] || caps.appPackage || 'com.moneybase.qa')
    await browser.terminateApp(pkg)
    await browser.pause(1500)
    await browser.activateApp(pkg)
    await $('//*[contains(@resource-id,"keypad_text_1")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: the reopened app did not ask for the passcode (Android)' })
    await (loginPage as unknown as { enterAndroidPinWithRetryIfStillOnPasscode(pin: string): Promise<void> }).enterAndroidPinWithRetryIfStillOnPasscode(AUTH.pin)
    await HomeScreenPage.waitForHomeLoaded()
    this.cardNameSavedThisRunAndroid = false
  }

  private get cardNameFieldAndroid() {
    return $('//android.widget.EditText[not(contains(@resource-id,"accountSelection"))]')
  }

  public async readSelectedCardNameAndroid() {
    const raw = String(await this.cardNameFieldAndroid.getText().catch(() => ''))
    return raw.replace(/\s*★\s*$/, '').trim()
  }

  /** Opens Cards > More > Rename Card and waits for the name field to take focus. Returns the name shown before. */
  public async openRenameCardAndroid(tc: string) {
    if (this.cardNameSavedThisRunAndroid) await this.relaunchAndUnlockAndroid()
    await this.openCardsTab()
    await this.cardNameFieldAndroid.waitForExist({ timeout: 15000, timeoutMsg: `TEST_PRECONDITION: ${tc}: the card shows no name field (Android)` })
    await browser.waitUntil(async () => (await this.readSelectedCardNameAndroid()) !== '', { timeout: 10000, interval: 1000 }).catch(() => {})
    const before = await this.readSelectedCardNameAndroid()
    await this.tap($('//*[contains(@resource-id,"cards_button_more")]'))
    const item = $('//*[contains(@resource-id,"cards_button_renameCard")] | //*[contains(@text,"Rename Card")]/ancestor-or-self::*[@clickable="true"][1]')
    await item.waitForExist({ timeout: 10000, timeoutMsg: `${tc}: Cards > More has no Rename Card (Android)` })
    await this.tap(item)
    const focused = await browser.waitUntil(async () => String(await this.cardNameFieldAndroid.getAttribute('focused').catch(() => '')) === 'true', { timeout: 10000, interval: 500 }).then(() => true).catch(() => false)
    console.log(`[Cards] ${tc} Rename Card: name "${before}", field focused=${focused}`)
    if (!focused) throw new Error(`${tc}: Rename Card did not put the card name into editing (Android)`)
    return before
  }

  /** Types `value` into the focused name field and returns what the field holds (without the primary star). */
  private async typeCardNameAndroid(value: string) {
    const field = this.cardNameFieldAndroid
    // A second edit in one session takes no input until the field is tapped again.
    await field.click().catch(() => {})
    await browser.pause(800)
    await field.clearValue().catch(() => {})
    const read = async () => String(await field.getText().catch(() => '')).replace(/\s*★\s*$/, '').trim()
    if (value) {
      // After one save in a session addValue can land nowhere; fall back to setValue, then to raw key input.
      const ways: Array<[string, () => Promise<unknown>]> = [
        ['addValue', () => field.addValue(value)],
        ['setValue', () => field.setValue(value)],
        ['keys', async () => { await field.click(); await browser.keys(value.split('')) }],
      ]
      for (const [name, type] of ways) {
        await type().catch(() => {})
        await browser.pause(800)
        const got = await read()
        if (got) {
          if (name !== 'addValue') console.log(`[Cards] the card name was typed with ${name}`)
          break
        }
      }
    }
    await browser.pause(400)
    return read()
  }

  /**
   * Presses Enter and returns the name the card shows after an app restart: until the app is restarted the card keeps
   * showing the old name, and a second edit in the same run is not saved.
   */
  private async commitAndReadCardNameAndroid() {
    await browser.pressKeyCode(66)
    this.cardNameSavedThisRunAndroid = true
    await browser.pause(3000)
    await browser.hideKeyboard().catch(() => {})
    await this.relaunchAndUnlockAndroid()
    await this.openCardsTab()
    await this.cardNameFieldAndroid.waitForExist({ timeout: 15000 })
    await browser.waitUntil(async () => (await this.readSelectedCardNameAndroid()) !== '', { timeout: 10000, interval: 1000 }).catch(() => {})
    return this.readSelectedCardNameAndroid()
  }

  /** Puts `name` back on the selected card if it shows something else. */
  private async restoreCardNameAndroid(tc: string, name: string) {
    if (!name) return
    const now = await this.readSelectedCardNameAndroid().catch(() => '')
    if (now.toUpperCase() === name.toUpperCase()) return
    await this.openRenameCardAndroid(`${tc} restore`)
    await this.typeCardNameAndroid(name)
    const restored = await this.commitAndReadCardNameAndroid()
    console.log(`[Cards] ${tc} restored the name: "${restored}"`)
    if (restored.toUpperCase() !== name.toUpperCase()) throw new Error(`${tc}: could not put the card name back to "${name}"; it shows "${restored}" (Android)`)
  }

  /** Lead TC5912 (Android 2.28): Rename Card saves a new friendly name and the card shows it. The old name is put back. */
  public async verifyRenameCardAndroid(newName = 'QA AUTOMATION CARD') {
    const before = await this.openRenameCardAndroid('TC5912')
    if (!before) throw new Error('TEST_PRECONDITION: TC5912: could not read the current card name (Android)')
    try {
      await this.typeCardNameAndroid(newName)
      const shown = await this.commitAndReadCardNameAndroid()
      console.log(`[Cards] TC5912 "${before}" -> saved "${newName}", card shows "${shown}"`)
      if (shown.toUpperCase() !== newName.toUpperCase()) throw new Error(`TC5912: after saving, the card shows "${shown}", expected "${newName}" (Android)`)
    } finally {
      await this.restoreCardNameAndroid('TC5912', before)
    }
  }

  /** Lead TC5913 (Android 2.28): the card name keeps at most `limit` characters. The old name is put back. */
  public async verifyCardNameLimitAndroid(limit = 60) {
    const before = await this.openRenameCardAndroid('TC5913')
    if (!before) throw new Error('TEST_PRECONDITION: TC5913: could not read the current card name (Android)')
    const long = 'QA AUTOMATION CARD NAME '.repeat(4).slice(0, limit + 10).trim()
    try {
      const kept = await this.typeCardNameAndroid(long)
      const saved = await this.commitAndReadCardNameAndroid()
      console.log(`[Cards] TC5913 typed ${long.length} characters; the field kept ${kept.length}; the card shows ${saved.length}: "${saved}"`)
      if (saved.length > limit) throw new Error(`TC5913: the card name was saved with ${saved.length} characters (limit ${limit}) (Android)`)
      if (saved.length < limit) throw new Error(`TC5913: only ${saved.length} of the typed characters were kept; ${limit} should fit (Android)`)
    } finally {
      await this.restoreCardNameAndroid('TC5913', before)
    }
  }

  /** Lead TC5914 (Android 2.28): an empty name is not saved; the card keeps its name. The old name is put back. */
  public async verifyEmptyNameOrCancelKeepsNameAndroid() {
    const before = await this.openRenameCardAndroid('TC5914')
    if (!before) throw new Error('TEST_PRECONDITION: TC5914: could not read the current card name (Android)')
    try {
      await this.typeCardNameAndroid('')
      const after = await this.commitAndReadCardNameAndroid()
      console.log(`[Cards] TC5914 empty name saved with Enter: the card shows "${after}" (before "${before}")`)
      if (after.toUpperCase() !== before.toUpperCase()) throw new Error(`TC5914: an empty name replaced the card name "${before}" (card shows "${after}") (Android)`)
    } finally {
      await this.restoreCardNameAndroid('TC5914', before)
    }
  }

  public async verifyExistingCardDisplayed() {
    await this.openCardsTab()

    if (browser.isIOS) {
      const cards = await this.cardItemsIOS
      if ((await cards.length) === 0) throw new Error('No existing card items were found on iOS Cards screen')
      await this.selectedCardNameIOS.waitForExist({ timeout: 10000 })
      return
    }

    await this.waitForAndroidSelectedCardLoaded()
  }

  public async ensureIndividualAccount() {
    if (browser.isAndroid) {
      await this.ensureAndroidIndividualAccount()
      return
    }
    // iOS: a login can resume on the business identity (e.g. ROG on XER00249, which has no card); switch back.
    if (browser.isIOS) await HomeScreenPage.ensureIndividualAccount()
  }

  /**
   * Finds any card that can show its PIN instead of a fixed card: swipes the Cards carousel to a card
   * with View PIN, unfreezing a frozen card on the way. Card fixtures change between runs (cards get
   * created, frozen or terminated), so the PIN specs no longer depend on one card number.
   */
  private async selectPinCapableCardAndroid() {
    await this.openCardsTab()
    for (let swipe = 0; swipe < 8; swipe += 1) {
      const settled = await browser.waitUntil(async () =>
        await this.viewPinButton.isDisplayed().catch(() => false) ||
        await this.isUnfreezeActionVisibleAndroid() ||
        await this.isFreezeActionVisibleAndroid(), { timeout: swipe === 0 ? 10000 : 3000, interval: 500 },
      ).then(() => true).catch(() => false)
      if (await this.viewPinButton.isDisplayed().catch(() => false)) return
      if (settled && await this.isUnfreezeActionVisibleAndroid()) {
        await this.unfreezeSmokeCard()
        if (await this.viewPinButton.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)) return
      }
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: swipeGesture', {
        left: Math.round(width * 0.1), top: Math.round(height * 0.15),
        width: Math.round(width * 0.8), height: Math.round(height * 0.2),
        direction: 'left', percent: 0.75,
      }).catch(() => {})
      await browser.pause(600)
    }
    throw new Error('No card with View PIN was found on the Cards tab (Android)')
  }

  public async selectCardByLastFour(lastFour: string) {
    if (browser.isAndroid && !lastFour) return this.selectPinCapableCardAndroid()
    await this.openCardsTab()

    if (browser.isIOS) {
      throw new Error('selectCardByLastFour: iOS locator not yet verified against a live device')
    }

    const cardItem = $(`//android.widget.TextView[contains(@text,"${lastFour}")]/ancestor::android.view.View[@clickable="true"][1]`)
    // Accounts collect cards over time (physical card creation adds one per run), so the wanted card
    // can sit further along the Cards carousel; swipe through it until the card shows.
    for (let swipe = 0; swipe < 8; swipe += 1) {
      if (await cardItem.waitForExist({ timeout: swipe === 0 ? 8000 : 2000 }).then(() => true).catch(() => false)) break
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: swipeGesture', {
        left: Math.round(width * 0.1), top: Math.round(height * 0.15),
        width: Math.round(width * 0.8), height: Math.round(height * 0.2),
        direction: 'left', percent: 0.75,
      }).catch(() => {})
      await browser.pause(600)
    }
    await cardItem.waitForExist({ timeout: 5000, timeoutMsg: `Card ··${lastFour} was not found in the Cards carousel (Android)` })
    await this.tap(cardItem)
  }

  private get viewPinButtonOnCardSummaryAndroid() {
    return $('android=new UiSelector().text("View PIN")')
  }

  public async viewCardPinForCard(lastFour: string, passcode: string) {
    if (browser.isIOS) {
      // Same reveal as the PIN timeout spec (OTP from the API, then the View PIN passcode), then Done.
      if ((AUTH.individualAccountCode ?? 'VEG40002') === 'VEG40002') await HomeScreenPage.ensureJointAccount()
      await this.verifyCardPinDisplayed(passcode)
      await this.tap(this.pinDoneButtonIOS)
      await this.pinNavBarIOS.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'Done did not close the PIN screen (iOS)' })
      return
    }
    await this.revealCardPinForCardAndroid(lastFour, passcode)
    await this.pinDoneButtonAndroid.waitForDisplayed({ timeout: 10000 })
    await this.tap(this.pinDoneButtonAndroid)
  }

  private async revealCardPinForCardAndroid(lastFour: string, passcode: string) {
    await this.selectCardByLastFour(lastFour)

    if (!browser.isAndroid) {
      throw new Error('viewCardPinForCard: iOS flow not yet verified against a live device')
    }

    const detailsGateShown = await this.viewPinPasscodeMessageAndroid.isDisplayed().catch(() => false)
    if (detailsGateShown) {
      await this.enterAndroidPasscodeDigits(passcode)

      const otpInput = $('android=new UiSelector().resourceId("com.moneybase.qa:id/otp_input")')
      const otpShown = await otpInput.isDisplayed().catch(() => false)
      if (otpShown) {
        await this.type(otpInput, await this.getCardManagementOtp())
      }
    }

    await this.viewPinButtonOnCardSummaryAndroid.waitForDisplayed({ timeout: 15000 })
    await this.tap(this.viewPinButtonOnCardSummaryAndroid)

    await this.verifyViewPinPasscodeGateDisplayed()
    await this.enterAndroidPasscodeDigits(this.viewPinPasscode(passcode))

    const pinShown = await this.waitForAndroidPinAfterPasscode(30000)
    if (!pinShown) {
      await this.debugSnapshot('view-card-pin-not-opened')
      throw new Error('Card PIN screen did not open after passcode on Android')
    }

    await this.cardPinTitleAndroid.waitForDisplayed({ timeout: 10000 })
    await this.waitForAndroidCardPinValue(10000)
  }

  /**
   * TC3183 (Android): the correct passcode reveals the card's own PIN. Checks the exact PIN of a card whose PIN
   * the fixture knows, shown either as one 4-digit value or as four single digits under "Your card PIN".
   */
  public async verifyRevealedPinEquals(lastFour: string, passcode: string, expectedPin: string) {
    if (!/^\d{4}$/.test(expectedPin)) throw new Error('CONFIGURATION_ERROR: expected card PIN must be 4 digits')
    // Tapping a card opens View Card Details behind an OTP; swipe the carousel to it and use View PIN instead.
    await this.openCardsTab()
    const selected = $(`//android.widget.TextView[contains(@text,"${lastFour}")]`)
    const { width, height } = await browser.getWindowRect()
    for (let i = 0; i < 6; i += 1) {
      const summary = await $$('//android.widget.TextView[@text!=""]').map((el) => el.getText().catch(() => ''))
      // The selected card's number is the one shown above View PIN; stop once it is ours.
      const idx = summary.findIndex((t) => t === 'View PIN')
      if (idx > 0 && summary.slice(0, idx).some((t) => t.includes(lastFour)) && await selected.isExisting()) {
        const viewPinBefore = summary.slice(0, idx).filter((t) => /··\s*\d{4}/.test(t))
        if (viewPinBefore.length && viewPinBefore[viewPinBefore.length - 1].includes(lastFour)) break
      }
      await browser.execute('mobile: swipeGesture', {
        left: Math.round(width * 0.1), top: Math.round(height * 0.15),
        width: Math.round(width * 0.8), height: Math.round(height * 0.2),
        direction: 'left', percent: 0.75,
      }).catch(() => {})
      await browser.pause(1200)
    }
    await this.viewPinButtonOnCardSummaryAndroid.waitForDisplayed({ timeout: 15000 })
    await this.tap(this.viewPinButtonOnCardSummaryAndroid)
    await this.verifyViewPinPasscodeGateDisplayed()
    await this.enterAndroidPasscodeDigits(this.viewPinPasscode(passcode))
    if (!(await this.waitForAndroidPinAfterPasscode(30000))) throw new Error('Card PIN screen did not open after passcode on Android')
    await this.cardPinTitleAndroid.waitForDisplayed({ timeout: 10000 })
    const whole = $(`//*[@text="${expectedPin}" or @content-desc="${expectedPin}"]`)
    let shown = await whole.isExisting().catch(() => false)
    if (!shown) {
      const digits = await $$('//*[string-length(@text)=1 and translate(@text,"0123456789","")=""]').map((el) => el.getText().catch(() => ''))
      shown = digits.join('').includes(expectedPin)
      console.log(`[CardManagement] PIN digits on screen: ${digits.length}`)
    }
    if (!shown) throw new Error(`TC3183: the revealed PIN for card ··${lastFour} is not the card's own PIN`)
    await this.pinDoneButtonAndroid.waitForDisplayed({ timeout: 10000 })
    await this.tap(this.pinDoneButtonAndroid)
  }

  public async verifyCardPinClosesAutomatically(lastFour: string, passcode: string) {
    if (browser.isIOS) {
      // The Joint account (VEG40003) only exists on the primary login; other slots use their own card.
      if ((AUTH.individualAccountCode ?? 'VEG40002') === 'VEG40002') await HomeScreenPage.ensureJointAccount()
      await this.verifyCardPinDisplayed(passcode)
    } else {
      await this.revealCardPinForCardAndroid(lastFour, passcode)
    }

    const timeout = browser.isIOS ? this.pinSecurityTimeoutIOS : this.pinSecurityTimeoutAndroid
    const pin = browser.isIOS ? this.cardPinTitleIOS : this.cardPinTitleAndroid
    const viewPin = browser.isIOS ? this.viewPinButton : this.viewPinButtonOnCardSummaryAndroid
    await timeout.waitForDisplayed({ timeout: 5000 })
    await pin.waitForDisplayed({ reverse: true, timeout: 12000 })
    await viewPin.waitForDisplayed({ timeout: 10000 })
  }

  public async verifyCardManagementActionsDisplayed() {
    await this.openCardsTab()
    await this.ensureActiveCardControlsVisible()
  }

  public async openMoreMenu() {
    await this.openCardsTab()
    // A frozen card shows Unfreeze/Block instead of More; a failed earlier run can leave it frozen.
    // Unfreeze to restore the baseline (never tap Block).
    if (browser.isIOS && !await this.moreButton.isExisting().catch(() => false)
      && await this.unfreezeButtonIOS.isExisting().catch(() => false)) {
      console.warn('[CardManagement] Card is frozen; unfreezing before opening More')
      // A plain tap on the Unfreeze element does nothing on iOS; use the card-action tap the freeze spec uses.
      await this.tapIOSCardAction('Unfreeze', async () => this.moreButton.isExisting().catch(() => false),
        'More did not appear after unfreezing the card on iOS')
    }
    await this.tap(this.moreButton)

    if (browser.isIOS) {
      await this.moreMenuNavBarIOS.waitForExist({ timeout: 15000 })
      await markBrowserStackStep('Opened Cards More menu')
      return
    }

    await this.moreMenuOptionAndroid('Rename Card (Friendly name)').waitForDisplayed({ timeout: 15000 })
    await markBrowserStackStep('Opened Cards More menu')
  }

  public async verifyMoreMenuOptionsDisplayed() {
    await this.openMoreMenu()
    if (browser.isIOS) {
      await this.moreMenuOptionIOS('Rename Card (Friendly name)').waitForExist({ timeout: 10000 })
      await this.moreMenuOptionIOS('Add New Card').waitForExist({ timeout: 10000 })
      return
    }

    await this.moreMenuRenameButtonAndroid.waitForDisplayed({ timeout: 10000 })
    await this.moreMenuOptionAndroid('Rename Card (Friendly name)').waitForDisplayed({ timeout: 10000 })
    await this.moreMenuAddNewCardButtonAndroid.waitForDisplayed({ timeout: 10000 })
    await this.moreMenuOptionAndroid('Add New Card').waitForDisplayed({ timeout: 10000 })
  }

  public async openFirstCardTransaction() {
    await this.openCardsTab()

    if (browser.isIOS) {
      await this.firstCardTransactionIOS.waitForExist({ timeout: 15000 })
      // In the new build the transactions sit below the delivery tracker, off-screen; scroll them into view.
      const { width, height } = await browser.getWindowRect()
      for (let i = 0; i < 5 && !(await this.firstCardTransactionIOS.isDisplayed().catch(() => false)); i++) {
        await browser.performActions([{
          type: 'pointer', id: 'finger-card-tx', parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x: Math.round(width / 2), y: Math.round(height * 0.75) },
            { type: 'pointerDown', button: 0 },
            { type: 'pointerMove', duration: 400, x: Math.round(width / 2), y: Math.round(height * 0.4) },
            { type: 'pointerUp', button: 0 },
          ],
        }]).catch(() => {})
        await browser.releaseActions().catch(() => {})
        await browser.pause(600)
      }
      // A row that ends up behind the tab bar sends the tap to the Pay tab, which opens "Enable Contacts"
      // (iOS 2.26 joint run); scroll once more if the row sits in the bottom fifth, and recover from Pay once.
      const rowRect = await this.firstCardTransactionIOS.getElementRect(await this.firstCardTransactionIOS.elementId).catch(() => null)
      if (rowRect && rowRect.y + rowRect.height / 2 > height * 0.8) {
        await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
        await browser.pause(600)
      }
      for (let attempt = 1; attempt <= 2; attempt++) {
        await this.tapElementCenterIOS(this.firstCardTransactionIOS as unknown as WebdriverIO.Element)
        if (await this.transactionDetailsHeaderIOS.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false)) break
        const onContacts = await $('-ios predicate string:name == "Enable Contacts" OR label == "Enable Contacts"').isExisting().catch(() => false)
        if (attempt === 2 || !onContacts) throw new Error('Card transaction details did not open (iOS)')
        console.warn('[CardManagement] Tap reached the Pay tab ("Enable Contacts"); returning to Cards and retrying')
        await this.dismissContactsPermissionIOS()
        await this.openCardsTab()
        await this.firstCardTransactionIOS.waitForExist({ timeout: 15000 })
        await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
        await browser.pause(600)
      }
      await markBrowserStackStep('Opened first card transaction')
      return
    }

    await this.scrollToFirstCardTransactionAndroid(15000)
    await this.tap(this.firstCardTransactionAndroid)
    await browser.waitUntil(
      async () =>
        (await this.transactionDetailsCardUsedAndroid.isDisplayed().catch(() => false)) ||
        (await this.transactionDetailsSectionAndroid.isDisplayed().catch(() => false)) ||
        (await this.transactionDetailsBackButtonAndroid.isDisplayed().catch(() => false)),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Card transaction details did not open on Android',
      }
    )
    await markBrowserStackStep('Opened first card transaction')
  }

  public async verifyFirstCardTransactionDetails() {
    await this.openFirstCardTransaction()
    if (browser.isAndroid) {
      await this.transactionDetailsHeaderAndroid.waitForDisplayed({ timeout: 3000 }).catch(() => {})
      await this.transactionDetailsSectionAndroid.waitForDisplayed({ timeout: 10000 })
      await this.transactionDetailsCardUsedAndroid.waitForDisplayed({ timeout: 10000 })
      await this.transactionDetailsDateTimeAndroid.waitForDisplayed({ timeout: 10000 })
      return
    }

    await this.transactionDetailsIconIOS.waitForExist({ timeout: 3000 }).catch(() => {})
    await this.transactionDetailsAmountIOS.waitForExist({ timeout: 10000 })
    await this.transactionDetailsHeaderIOS.waitForExist({ timeout: 10000 })
    await this.transactionDetailsCardUsedIOS.waitForExist({ timeout: 10000 })
    await this.transactionDetailsDateTimeIOS.waitForExist({ timeout: 10000 })
  }

  public async openViewPinVerification() {
    await this.openCardsTab()
    await this.tap(this.viewPinButton)

    if (browser.isIOS) {
      await browser.waitUntil(
        async () =>
          (await this.verificationNavBarIOS.isExisting().catch(() => false)) ||
          (await this.currentPasscodeNavBarIOS.isExisting().catch(() => false)),
        {
          timeout: 15000,
          interval: 500,
          timeoutMsg: 'View Pin did not open Verification or Current Passcode screen on iOS',
        }
      )

      if (await this.verificationNavBarIOS.isExisting().catch(() => false)) {
        await this.verificationCodeMessageIOS.waitForExist({ timeout: 10000 })
        await this.verificationOtpInputIOS.waitForExist({ timeout: 10000 })
        return
      }

      await this.verifyViewPinPasscodeGateDisplayed()
      return
    }

    await browser.waitUntil(
      async () =>
        (await this.currentPasscodeTitleAndroid.isDisplayed().catch(() => false)) ||
        (await this.pinTitleAndroid.isDisplayed().catch(() => false)),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'View Pin did not open Current Passcode or PIN screen on Android',
      }
    )
  }

  private async getCardManagementOtp() {
    const explicitOtp = process.env.CARD_MANAGEMENT_OTP || process.env.CARD_OTP
    if (explicitOtp) return explicitOtp.replace(/\D/g, '').slice(0, 6)

    // The 000000 placeholder is rejected ("Entered code is incorrect"); the code comes from the OTP API on both platforms.
    // CARD_MANAGEMENT_OTP_USE_API=false keeps the old placeholder for environments without the API.
    if (process.env.CARD_MANAGEMENT_OTP_USE_API === 'false') {
      return '000000'
    }

    // The logged-in slot's OTP phone (e.g. MB_ROG_OTP_PHONE), not the global OTP_PHONE of the primary login.
    const phone = process.env.CARD_MANAGEMENT_OTP_PHONE || AUTH.otpPhone || process.env.OTP_PHONE || process.env.MB_PHONE || ''
    if (!phone) throw new Error('Card PIN OTP phone is not configured. Set CARD_MANAGEMENT_OTP_PHONE, OTP_PHONE, or MB_PHONE')

    const fetchDelayMs = Number(process.env.CARD_MANAGEMENT_OTP_FETCH_DELAY_MS || process.env.OTP_FETCH_DELAY_MS || 0)
    if (Number.isFinite(fetchDelayMs) && fetchDelayMs > 0) {
      await browser.pause(Math.floor(fetchDelayMs))
    }

    return OtpHelper.getLatestOtp({
      phone,
      timeoutMs: Number(process.env.CARD_MANAGEMENT_OTP_TIMEOUT_MS || process.env.OTP_TIMEOUT_MS || 90000),
      intervalMs: Number(process.env.CARD_MANAGEMENT_OTP_POLL_INTERVAL_MS || process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Number(process.env.CARD_MANAGEMENT_OTP_MAX_REQUESTS || 1),
    })
  }

  private async getCardManagementPasscodeFromApi(excludeTokens: string[] = []) {
    const apiEnabled = process.env.CARD_MANAGEMENT_PASSCODE_USE_API !== 'false'
    const endpointConfigured = Boolean(
      String(process.env.OTP_GET_LATEST_URL || process.env.OTP_API_BASE_URL || '').trim()
    )
    if (!apiEnabled || !endpointConfigured) return null

    const phone = process.env.CARD_MANAGEMENT_PASSCODE_PHONE || process.env.CARD_MANAGEMENT_OTP_PHONE || process.env.OTP_PHONE || process.env.MB_PHONE || ''
    if (!phone) throw new Error('Card PIN passcode API phone is not configured. Set CARD_MANAGEMENT_PASSCODE_PHONE, OTP_PHONE, or MB_PHONE')

    const fetchDelayMs = Number(process.env.CARD_MANAGEMENT_PASSCODE_FETCH_DELAY_MS || process.env.OTP_FETCH_DELAY_MS || 0)
    if (Number.isFinite(fetchDelayMs) && fetchDelayMs > 0) {
      await browser.pause(Math.floor(fetchDelayMs))
    }

    return OtpHelper.getLatestOtp({
      phone,
      timeoutMs: Number(process.env.CARD_MANAGEMENT_PASSCODE_TIMEOUT_MS || process.env.OTP_TIMEOUT_MS || 90000),
      intervalMs: Number(process.env.CARD_MANAGEMENT_PASSCODE_POLL_INTERVAL_MS || process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Number(process.env.CARD_MANAGEMENT_PASSCODE_MAX_REQUESTS || process.env.OTP_MAX_REQUESTS || 10),
      excludeTokens,
      urlTemplate: process.env.CARD_MANAGEMENT_PASSCODE_GET_LATEST_URL || process.env.CARD_MANAGEMENT_OTP_GET_LATEST_URL,
      baseUrl: process.env.CARD_MANAGEMENT_PASSCODE_API_BASE_URL || process.env.CARD_MANAGEMENT_OTP_API_BASE_URL,
      authToken: process.env.CARD_MANAGEMENT_PASSCODE_API_AUTH_TOKEN || process.env.CARD_MANAGEMENT_OTP_API_AUTH_TOKEN,
      cookie: process.env.CARD_MANAGEMENT_PASSCODE_API_COOKIE || process.env.CARD_MANAGEMENT_OTP_API_COOKIE,
      headersJson: process.env.CARD_MANAGEMENT_PASSCODE_API_HEADERS_JSON || process.env.CARD_MANAGEMENT_OTP_API_HEADERS_JSON,
    })
  }

  /** The View PIN passcode can differ from the login passcode; CARD_MANAGEMENT_PASSCODE overrides it on both platforms. */
  private viewPinPasscode(passcode: string) {
    return process.env.CARD_MANAGEMENT_PASSCODE || passcode
  }

  private async enterAndroidPasscodeDigits(passcode: string) {
    const digits = passcode.replace(/\D/g, '')
    if (digits.length === 0) throw new Error('Card PIN passcode is empty')

    for (const digit of digits) {
      await this.tap(this.passcodeKeyAndroid(digit))
      await browser.pause(150)
    }

    return digits
  }

  private async waitForAndroidPinAfterPasscode(timeoutMs = 30000) {
    return browser.waitUntil(async () => await this.isAndroidPinDisplayed(), {
      timeout: timeoutMs,
      interval: 500,
    }).catch(() => false)
  }

  private async completeViewPinVerificationIfNeeded() {
    if (!browser.isIOS || !(await this.verificationNavBarIOS.isExisting().catch(() => false))) return

    const otp = (await this.getCardManagementOtp()).replace(/\D/g, '').slice(0, 6)
    if (otp.length !== 6) throw new Error(`Invalid Card PIN OTP length: ${otp.length}`)

    await this.verificationOtpInputIOS.waitForExist({ timeout: 15000 })
    await this.verificationOtpInputIOS.click().catch(() => {})
    // The new iOS build drops digits typed with addValue (only "0" arrived and an attempt was lost),
    // so press the on-screen number keys one by one when the keyboard is up.
    const firstKey = $(`//XCUIElementTypeKey[@name="${otp[0]}"]`)
    if (await firstKey.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) {
      for (const digit of otp) {
        await $(`//XCUIElementTypeKey[@name="${digit}"]`).click()
        await browser.pause(250)
      }
    } else {
      await this.verificationOtpInputIOS.addValue(otp).catch(async () => {
        for (const digit of otp) {
          await this.verificationOtpInputIOS.addValue(digit).catch(() => {})
        }
      })
    }

    await browser.waitUntil(
      async () =>
        (await this.currentPasscodeNavBarIOS.isExisting().catch(() => false)) ||
        (await this.pinNavBarIOS.isExisting().catch(() => false)),
      {
        timeout: 30000,
        interval: 500,
        timeoutMsg: 'Card PIN verification did not advance to passcode or PIN screen on iOS',
      }
    )
  }

  private async enterViewPinPasscodeIfNeeded(passcode: string) {
    if (browser.isAndroid) {
      if (!(await this.currentPasscodeTitleAndroid.isDisplayed().catch(() => false))) return

      await this.verifyViewPinPasscodeGateDisplayed()
      const apiPasscode = await this.getCardManagementPasscodeFromApi()
      const selectedPasscode = apiPasscode ?? this.viewPinPasscode(passcode)
      console.log(`[CardManagement] Entering View PIN passcode from ${apiPasscode ? 'API' : 'env'} token`)
      await this.enterAndroidPasscodeDigits(selectedPasscode)

      const pinShown = await this.waitForAndroidPinAfterPasscode(30000)

      if (!pinShown) {
        const stillOnPasscode = await this.currentPasscodeTitleAndroid.isDisplayed().catch(() => false)
        await this.debugSnapshot('card-management-android-pin-not-opened')
        throw new Error(
          stillOnPasscode
            ? 'Card PIN screen did not open after passcode on Android; check CARD_MANAGEMENT_PASSCODE/CARD_MANAGEMENT_PIN'
            : 'Card PIN screen did not open after passcode on Android'
        )
      }
      await markBrowserStackStep('Entered PIN')
      return
    }

    if (!browser.isIOS || !(await this.currentPasscodeNavBarIOS.isExisting().catch(() => false))) return

    await this.verifyViewPinPasscodeGateDisplayed()
    // The View PIN passcode can differ from the login passcode; CARD_MANAGEMENT_PASSCODE overrides it.
    const digits = this.viewPinPasscode(passcode).replace(/\D/g, '')
    if (digits.length === 0) throw new Error('Card PIN passcode is empty')

    for (const digit of digits) {
      await this.tapElementCenterIOS(this.passcodeKeyIOS(digit) as unknown as WebdriverIO.Element)
      await browser.pause(150)
    }

    await this.pinNavBarIOS.waitForExist({ timeout: 30000 })
    await markBrowserStackStep('Entered PIN')
  }

  public async verifyViewPinPasscodeGateDisplayed() {
    if (browser.isAndroid) {
      await this.currentPasscodeTitleAndroid.waitForDisplayed({ timeout: 15000 })
      await this.viewPinPasscodeMessageAndroid.waitForDisplayed({ timeout: 10000 })
      for (const digit of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) {
        await this.passcodeKeyAndroid(digit).waitForDisplayed({ timeout: 10000 })
      }
      return
    }

    if (!browser.isIOS) throw new Error('verifyViewPinPasscodeGateDisplayed: iOS only')

    await this.currentPasscodeNavBarIOS.waitForExist({ timeout: 15000 })
    await this.viewPinPasscodeMessageIOS.waitForExist({ timeout: 10000 })
    for (const digit of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) {
      await this.passcodeKeyIOS(digit).waitForExist({ timeout: 10000 })
    }
  }

  public async verifyCardPinDisplayed(passcode: string) {
    await this.openViewPinVerification()
    await this.completeViewPinVerificationIfNeeded()
    await this.enterViewPinPasscodeIfNeeded(passcode)

    if (browser.isAndroid) {
      await browser.waitUntil(async () => await this.isAndroidPinDisplayed(), {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Card PIN screen was not displayed on Android',
      })
      await this.cardPinTitleAndroid.waitForDisplayed({ timeout: 10000 })
      await this.waitForAndroidCardPinValue(10000)
      await this.pinSecurityTimeoutAndroid.waitForDisplayed({ timeout: 10000 })
      await this.pinDoneButtonAndroid.waitForDisplayed({ timeout: 10000 })
      return
    }

    await this.pinNavBarIOS.waitForExist({ timeout: 15000 })
    await this.cardPinTitleIOS.waitForExist({ timeout: 10000 })
    await this.cardPinValueIOS.waitForExist({ timeout: 10000 })
    await this.pinSecurityTimeoutIOS.waitForExist({ timeout: 10000 })
    await this.pinDoneButtonIOS.waitForExist({ timeout: 10000 })
  }

  public async verifyViewPinGateDisplayed() {
    if (!browser.isIOS) throw new Error('verifyViewPinGateDisplayed: iOS only')

    await this.openViewPinVerification()
  }

  public async openSecuritySettings() {
    await this.openCardsTab()
    await this.ensureSecurityActionVisible()
    await this.tap(this.securityButton)

    if (browser.isIOS) {
      await this.securityNavBarIOS.waitForExist({ timeout: 15000 })
      await markBrowserStackStep('Opened Card Security')
      return
    }

    await this.securityTitleAndroid.waitForDisplayed({ timeout: 15000 })
    await markBrowserStackStep('Opened Card Security')
  }

  public async verifyReselectCardsReturnsToRoot() {
    await this.openSecuritySettings()
    const security = browser.isIOS ? this.securityNavBarIOS : this.securityTitleAndroid
    const cardsTab = browser.isIOS ? this.cardsTab : $('id=com.moneybase.qa:id/navigation_button_cards')
    await cardsTab.waitForDisplayed({ timeout: 10000 })
    if (browser.isIOS) await this.tap(cardsTab)
    else await this.tapAndroidCenterPoint(cardsTab)
    if (browser.isIOS) {
      // The new build keeps the popped "Card Security" bar in the tree as displayed, so check that the
      // Cards root is back (card name and card actions visible) and the security toggles are gone.
      await browser.waitUntil(async () =>
        (await $('~cards_label_cardName').isDisplayed().catch(() => false)) &&
        !(await $('-ios predicate string:label == "Swipe payments" OR label == "Contactless payments"').isDisplayed().catch(() => false)),
      { timeout: 10000, interval: 500, timeoutMsg: 'Reselecting Cards did not return from Card Security to the Cards root' })
    } else {
      await security.waitForDisplayed({ reverse: true, timeout: 10000 })
    }
    await this.waitForCardsLoaded()
  }

  public async verifySecurityControlsDisplayed() {
    await this.openSecuritySettings()

    const controls: CardSecurityControl[] = [
      'Swipe payments',
      'Contactless payments',
      'ATM withdrawals',
      'Online Transactions',
    ]

    for (const control of controls) {
      if (browser.isIOS) {
        await this.securityControlLabel(control).waitForExist({ timeout: 10000 })
        await this.securityControlSwitchIOS(control).waitForExist({ timeout: 10000 })
      } else {
        await this.securityControlLabel(control).waitForDisplayed({ timeout: 10000 })
        const securitySwitch = await this.securityControlSwitchAndroid(control)
        await securitySwitch.waitForDisplayed({ timeout: 10000 })
      }
    }
  }

  public async reEnableSecurityControl(control: CardSecurityControl = 'Swipe payments') {
    await this.openSecuritySettings()

    if (browser.isAndroid) {
      const securitySwitch = await this.securityControlSwitchAndroid(control)
      await securitySwitch.waitForDisplayed({ timeout: 10000 })
      const alreadyEnabled = await this.isSecuritySwitchCheckedAndroid(control)
      if (alreadyEnabled) {
        console.log(`[CardManagement] ${control} is already enabled`)
        return
      }

      await this.tap(securitySwitch)
      await browser.waitUntil(
        async () => await this.isSecuritySwitchCheckedAndroid(control),
        {
          timeout: 15000,
          interval: 500,
          timeoutMsg: `${control} did not become enabled after tapping its switch on Android`,
        }
      )
      return
    }

    await this.securityControlSwitchIOS(control).waitForExist({ timeout: 10000 })

    const before = await this.getSecuritySwitchValueIOS(control)
    if (before === '1') {
      console.log(`[CardManagement] ${control} is already enabled`)
      return
    }

    await this.tapElementCenterIOS(this.securityControlSwitchIOS(control) as unknown as WebdriverIO.Element)
    await browser.waitUntil(
      async () => (await this.getSecuritySwitchValueIOS(control)) === '1',
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: `${control} did not become enabled after tapping its switch`,
      }
    )
  }

  public async freezeAndUnfreezeActiveCard() {
    const alreadyFrozen = await this.prepareSmokeCardFreeze()
    await this.freezeSmokeCard()
    await this.unfreezeSmokeCard()
    await this.finishSmokeCardFreeze(alreadyFrozen)
  }

  public async prepareSmokeCardFreeze() {
    await this.openCardsTab()

    if (browser.isIOS) {
      const alreadyFrozen = await this.isUnfreezeActionVisibleIOS()
      if (alreadyFrozen) {
        await this.tapIOSCardAction(
          'Unfreeze',
          async () => await this.isFreezeActionVisibleIOS(),
          'Freeze action did not appear after unfreezing card on iOS'
        )
      }

      await browser.waitUntil(async () => await this.isFreezeActionVisibleIOS(), {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'Freeze action was not visible on iOS',
      })
      return alreadyFrozen
    }

    await this.ensureActiveCardControlsVisible().catch(() => {})

    const alreadyFrozen = await this.isUnfreezeActionVisibleAndroid()
    if (alreadyFrozen) {
      await this.tapAndroidCardAction(
        'Unfreeze',
        async () => await this.isFreezeActionVisibleAndroid(),
        'Freeze action did not appear after unfreezing card on Android'
      )
    }

    await browser.waitUntil(async () => await this.isFreezeActionVisibleAndroid(), {
      timeout: 20000,
      interval: 500,
      timeoutMsg: 'Freeze action was not visible on Android',
    })
    return alreadyFrozen
  }

  public async freezeSmokeCard() {
    if (browser.isIOS) {
      await this.tapIOSCardAction(
        'Freeze',
        async () => await this.isUnfreezeActionVisibleIOS(),
        'Unfreeze action did not appear after freezing card on iOS'
      )
      return
    }
    await this.tapAndroidCardAction(
      'Freeze',
      async () => await this.isUnfreezeActionVisibleAndroid(),
      'Unfreeze action did not appear after freezing card on Android'
    )
  }

  public async unfreezeSmokeCard() {
    if (browser.isIOS) {
      await this.tapIOSCardAction(
        'Unfreeze',
        async () => await this.isFreezeActionVisibleIOS(),
        'Freeze action did not appear after unfreezing card on iOS'
      )
      return
    }
    await this.tapAndroidCardAction(
      'Unfreeze',
      async () => await this.isFreezeActionVisibleAndroid(),
      'Freeze action did not appear after unfreezing card on Android'
    )
  }

  public async finishSmokeCardFreeze(alreadyFrozen: boolean) {
    if (browser.isIOS && !alreadyFrozen) {
      await this.tapIOSCardAction(
        'Freeze',
        async () => await this.isUnfreezeActionVisibleIOS(),
        'Unfreeze action did not appear after freezing card on iOS'
      )
    }
  }

  /**
   * Lead TC5904 (iOS 2.26): freezing the card keeps its transactions on the Cards screen. Counts the card's
   * transaction rows, freezes, counts again, then unfreezes (and re-freezes only if the card started frozen).
   */
  public async verifyFrozenCardKeepsTransactionsIOS() {
    const alreadyFrozen = await this.prepareSmokeCardFreeze()
    const rows = async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      return (src.match(/name="card_payments_transaction"/g) || []).length
    }
    await this.firstCardTransactionIOS.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: TC5904 needs a card with transactions (iOS)' })
    const before = await rows()
    await this.freezeSmokeCard()
    await browser.pause(2000)
    let after = 0
    await browser.waitUntil(async () => { after = await rows(); return after > 0 }, { timeout: 20000, interval: 1000 }).catch(() => {})
    const frozen = await this.isUnfreezeActionVisibleIOS()
    console.log(`[CardManagement] TC5904 iOS transactions before freeze=${before}, while frozen=${after} (frozen=${frozen}); started frozen=${alreadyFrozen}`)
    await this.unfreezeSmokeCard()
    if (alreadyFrozen) await this.freezeSmokeCard()
    if (!frozen) throw new Error('TC5904: the card did not show as frozen (iOS)')
    if (after === 0 || after < Math.min(before, 1)) throw new Error(`TC5904: the frozen card shows no transactions (before ${before}, frozen ${after}) (iOS)`)
  }

  /**
   * Lead TC5949 (iOS 2.26): the Cards screen offers "Add to Apple Wallet" for the card while it is active and not while
   * it is frozen. A card unfrozen on this screen does not get the button at once, so each state is also read after Cards
   * is opened again and, if needed, after a restart. The button is never tapped; the card ends in the state it started in.
   */
  public async verifyAppleWalletOnlyForActiveCardIOS(pin: string) {
    const addToWallet = $('-ios predicate string:label == "Add to Apple Wallet"')
    const tab = (label: string) => $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${label}"`)
    const shown = () => addToWallet.waitForExist({ timeout: 8000 }).then(() => true).catch(() => false)
    const reopenCards = async () => {
      await tab('Home').click()
      await browser.pause(2000)
      await tab('Cards').click()
      await browser.pause(4000)
    }
    const restart = async () => {
      const caps = browser.capabilities as Record<string, unknown>
      const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
      await browser.terminateApp(app)
      await browser.pause(2000)
      await browser.activateApp(app)
      await $('~loginKeyPad_1').waitForExist({ timeout: 40000, timeoutMsg: 'TC5949: no passcode keypad after a restart (iOS)' })
      await browser.pause(1000)
      for (const d of pin) {
        await $(`~loginKeyPad_${d}`).click()
        await browser.pause(500)
      }
      const promo = $('~applePayProposal_button_close')
      await browser.waitUntil(async () => {
        if (await promo.isExisting().catch(() => false)) await promo.click().catch(() => {})
        return $('~home_screen_view').isExisting().catch(() => false)
      }, { timeout: 45000, interval: 1000, timeoutMsg: 'TC5949: the passcode did not open Home after a restart (iOS)' })
      await tab('Cards').click()
      await browser.pause(4000)
    }
    const frozen = () => this.isUnfreezeActionVisibleIOS()
    /** When the button shows in the current state: at once, after opening Cards again, after a restart, or never. */
    const offered = async () => {
      if (await shown()) return 'at once'
      await reopenCards()
      if (await shown()) return 'after opening Cards again'
      await restart()
      return (await shown()) ? 'after a restart' : 'never'
    }

    const alreadyFrozen = await this.prepareSmokeCardFreeze()
    let active = ''
    let whileFrozen = ''
    let wasFrozen = false
    try {
      active = await offered()
      if (await frozen()) throw new Error('TEST_PRECONDITION: TC5949: the card is frozen although it was unfrozen (iOS)')
      await this.freezeSmokeCard()
      whileFrozen = await offered()
      wasFrozen = await frozen()
    } finally {
      const nowFrozen = await frozen().catch(() => false)
      if (nowFrozen && !alreadyFrozen) await this.unfreezeSmokeCard()
      if (!nowFrozen && alreadyFrozen) await this.freezeSmokeCard()
    }
    console.log(`[CardManagement] TC5949 iOS Add to Apple Wallet: active card ${active} (it ${alreadyFrozen ? 'was unfrozen just before' : 'was active from the start'}), frozen card ${whileFrozen} (frozen=${wasFrozen})`)
    if (active === 'never') throw new Error('TC5949: an active card does not offer Add to Apple Wallet (iOS)')
    if (!wasFrozen) throw new Error('TEST_PRECONDITION: TC5949: the card did not show as frozen (iOS)')
    if (whileFrozen !== 'never') throw new Error(`TC5949: a frozen card offers Add to Apple Wallet ${whileFrozen} (iOS)`)
  }

  public async verifyPrimaryIndicatorDisplayed() {
    await this.openCardsTab()

    if (browser.isIOS) {
      await this.primaryStarIOS.waitForExist({ timeout: 10000 })
      return
    }

    await this.waitForAndroidSelectedCardLoaded()
  }

  public async verifyPhysicalCardIsPrimary() {
    await this.openCardsTab()

    if (browser.isIOS) {
      await this.firstCardItemIOS.waitForExist({ timeout: 10000 })
      const firstCardName = await this.firstCardItemIOS.getAttribute('name').catch(() => '')
      if (!/^card_item_/.test(firstCardName)) {
        throw new Error(`First Cards carousel item is not a card: "${firstCardName}"`)
      }

      await this.firstCardsPageIndicatorIOS.waitForExist({ timeout: 10000 })
      await this.primaryStarIOS.waitForExist({ timeout: 10000 })
      return
    }

    await this.waitForAndroidSelectedCardLoaded()
  }

  public async closeSecurityIfOpen() {
    if (browser.isIOS) {
      const onTransactionDetails = await this.transactionDetailsHeaderIOS.isExisting().catch(() => false)
      if (onTransactionDetails) {
        if (await this.transactionDetailsBackButtonIOS.isExisting().catch(() => false)) {
          await this.tapElementCenterIOS(this.transactionDetailsBackButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
            await this.tap(this.transactionDetailsBackButtonIOS).catch(() => {})
          })
        } else {
          await browser.back().catch(() => {})
        }
        await this.transactionDetailsHeaderIOS.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
        return
      }

      const onMoreMenu = await this.moreMenuNavBarIOS.isExisting().catch(() => false)
      if (onMoreMenu) {
        if (await this.moreMenuCloseButtonIOS.isExisting().catch(() => false)) {
          await this.tapElementCenterIOS(this.moreMenuCloseButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
            await this.tap(this.moreMenuCloseButtonIOS).catch(() => {})
          })
        } else {
          await browser.back().catch(() => {})
        }
        await this.moreMenuNavBarIOS.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
        return
      }

      const onPin = await this.pinNavBarIOS.isExisting().catch(() => false)
      if (onPin) {
        if (await this.pinDoneButtonIOS.isExisting().catch(() => false)) {
          await this.tapElementCenterIOS(this.pinDoneButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
            await this.tap(this.pinDoneButtonIOS).catch(() => {})
          })
        } else if (await this.pinBackButtonIOS.isExisting().catch(() => false)) {
          await this.tapElementCenterIOS(this.pinBackButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
            await this.tap(this.pinBackButtonIOS).catch(() => {})
          })
        } else {
          await browser.back().catch(() => {})
        }
        await this.pinNavBarIOS.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
        return
      }

      const onPasscode = await this.currentPasscodeNavBarIOS.isExisting().catch(() => false)
      if (onPasscode) {
        if (await this.currentPasscodeBackButtonIOS.isExisting().catch(() => false)) {
          await this.tapElementCenterIOS(this.currentPasscodeBackButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
            await this.tap(this.currentPasscodeBackButtonIOS).catch(() => {})
          })
        } else {
          await browser.back().catch(() => {})
        }
        await this.currentPasscodeNavBarIOS.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
        return
      }

      const onVerification = await this.verificationNavBarIOS.isExisting().catch(() => false)
      if (onVerification) {
        if (await this.verificationCloseButtonIOS.isExisting().catch(() => false)) {
          await this.tapElementCenterIOS(this.verificationCloseButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
            await this.tap(this.verificationCloseButtonIOS).catch(() => {})
          })
        } else {
          await browser.back().catch(() => {})
        }
        await this.verificationNavBarIOS.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
        return
      }
    }

    const onTransactionDetailsAndroid =
      (await this.transactionDetailsBackButtonAndroid.isDisplayed().catch(() => false)) ||
      (await this.transactionDetailsCardUsedAndroid.isDisplayed().catch(() => false))
    if (onTransactionDetailsAndroid) {
      if (await this.transactionDetailsBackButtonAndroid.isDisplayed().catch(() => false)) {
        await this.tap(this.transactionDetailsBackButtonAndroid).catch(() => {})
      } else {
        await browser.back().catch(() => {})
      }
      await this.transactionDetailsCardUsedAndroid.waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
      return
    }

    if (browser.isIOS) {
      const onSecurity = await this.securityNavBarIOS.isExisting().catch(() => false)
      if (!onSecurity) return

      if (await this.securityBackButtonIOS.isExisting().catch(() => false)) {
        await this.tapElementCenterIOS(this.securityBackButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
          await this.tap(this.securityBackButtonIOS).catch(() => {})
        })
      } else {
        await browser.back().catch(() => {})
      }

      await this.securityNavBarIOS.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
      return
    }

    const onPinAndroid = await this.pinTitleAndroid.isDisplayed().catch(() => false)
    if (onPinAndroid) {
      if (await this.pinDoneButtonAndroid.isDisplayed().catch(() => false)) {
        await this.tap(this.pinDoneButtonAndroid).catch(() => {})
      } else {
        await browser.back().catch(() => {})
      }
      await this.pinTitleAndroid.waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
      return
    }

    const onPasscodeAndroid = await this.currentPasscodeTitleAndroid.isDisplayed().catch(() => false)
    if (onPasscodeAndroid) {
      await browser.back().catch(() => {})
      await this.currentPasscodeTitleAndroid.waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
      return
    }

    const onMoreMenuAndroid =
      (await this.moreMenuRenameButtonAndroid.isDisplayed().catch(() => false)) ||
      (await this.moreMenuOptionAndroid('Rename Card (Friendly name)').isDisplayed().catch(() => false))
    if (onMoreMenuAndroid) {
      await browser.back().catch(() => {})
      await this.moreMenuOptionAndroid('Rename Card (Friendly name)').waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
      return
    }

    const onSecurity = await this.securityTitleAndroid.isDisplayed().catch(() => false)
    if (onSecurity) await browser.back().catch(() => {})
  }
  /** Lead TC5937 (Android): Add New Card opens 'Select a Card' with physical, virtual and link options; Back returns to Cards. */
  /** Lead TC5937 (iOS 2.26): Add Card opens the card type choice with Physical, Virtual and Link options; nothing is created. */
  public async verifySelectACardOptionsIOS() {
    // Same entry as the iOS physical card flow: tapping the Add Card tile (its text cell) opens the card type choice.
    await physicalCardPage.startAddNewCardIOS()
    const physical = $('~addCard_button_physical')
    await physical.waitForExist({ timeout: 15000, timeoutMsg: 'The card type choice did not open after Add Card (iOS)' })
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1])
    console.log(`[TC5937] iOS card type choice: ${texts.slice(0, 20).join(' | ')}`)
    for (const [word, label] of [['physical', 'Physical'], ['virtual', 'Virtual'], ['link', 'Link Existing Card']] as const) {
      if (!texts.some((t) => t.toLowerCase().includes(word))) throw new Error(`TC5937: the card type choice has no ${label} option (iOS)`)
    }
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "close", "Close", "Cancel"} OR name IN {"Back", "close", "Close", "Cancel"})')
    if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
  }

  public async verifySelectACardOptionsAndroid() {
    // openCardsTab() waits for an existing card's Freeze action; this check only needs the Cards tab itself.
    await $('//*[@resource-id="navigation_button_cards" or @resource-id="com.moneybase.qa:id/navigation_button_cards"]').click()
    await $('//*[@resource-id="cards_screen" or @resource-id="com.moneybase.qa:id/cards_screen"]').waitForDisplayed({ timeout: 20000 })
    const add = $('//*[@resource-id="cards_card_addNewCard" or @resource-id="com.moneybase.qa:id/cards_card_addNewCard"]')
    // The add tile is the last page of the card carousel.
    for (let i = 0; i < 5 && !(await add.isDisplayed().catch(() => false)); i++) {
      const { width, height } = await browser.getWindowSize()
      await browser.action('pointer', { parameters: { pointerType: 'touch' } })
        .move({ x: Math.round(width * 0.85), y: Math.round(height * 0.3) }).down()
        .move({ duration: 400, x: Math.round(width * 0.15), y: Math.round(height * 0.3) }).up().perform()
      await browser.pause(800)
    }
    await add.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Add New Card tile is not on the Cards tab' })
    await add.click()
    await $('//*[@text="Select a Card"]').waitForDisplayed({ timeout: 15000, timeoutMsg: "'Select a Card' did not open" })
    const options: Array<[string, string]> = [
      ['cardTypeSelection_card_physicalCard', 'Physical Card'],
      ['cardTypeSelection_card_virtualCard', 'Virtual Card'],
      ['cardTypeSelection_card_linkExistingCard', 'Link Existing Card'],
    ]
    for (const [id, label] of options) {
      const option = $(`//*[@resource-id="${id}" or @resource-id="com.moneybase.qa:id/${id}"]`)
      await option.waitForDisplayed({ timeout: 10000, timeoutMsg: `'Select a Card' is missing ${label}` })
      if (!(await option.$(`.//*[@text="${label}"]`).isExisting())) throw new Error(`${id} is not labelled ${label}`)
    }
    const back = $('//*[@text="Back" or @content-desc="Back"]')
    if (await back.isExisting()) await back.click()
    else await browser.back()
    await add.waitForDisplayed({ timeout: 10000, timeoutMsg: "Back from 'Select a Card' did not return to the Cards tab" })
  }
  /**
   * TC3397 (Android): the Card Security screen of a virtual card shows only Online Transactions;
   * Swipe payments, ATM withdrawals and Contactless are physical-card controls and must be hidden.
   * Only opens the screen and leaves with Back; no switch is touched.
   */
  public async verifyVirtualCardSecurityShowsOnlyOnlineAndroid() {
    await this.openCardsTab()
    const selected = $('//*[contains(@resource-id,"cards_pager_cards")]//*[starts-with(@content-desc,"Selected ") and contains(@content-desc,"Virtual card")]')
    const virtual = $('//*[contains(@resource-id,"cards_pager_cards")]//*[contains(@content-desc,"Virtual card")]')
    for (let swipe = 0; swipe < 6 && !(await selected.isExisting().catch(() => false)); swipe += 1) {
      if (await virtual.isExisting().catch(() => false)) {
        await this.tap(virtual)
        await browser.pause(1500)
        continue
      }
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: swipeGesture', {
        left: Math.round(width * 0.1), top: Math.round(height * 0.15),
        width: Math.round(width * 0.8), height: Math.round(height * 0.2),
        direction: 'left', percent: 0.75,
      }).catch(() => {})
      await browser.pause(800)
    }
    await selected.waitForExist({ timeout: 5000, timeoutMsg: 'TEST_PRECONDITION: this account has no virtual card to select on Cards' })
    await this.tap($('//*[contains(@resource-id,"cards_button_security")]'))
    const screen = $('//*[contains(@resource-id,"cardSecurity_screen")]')
    await screen.waitForExist({ timeout: 15000, timeoutMsg: 'TC3397: Security did not open Card Security for the virtual card' })
    await $('//*[contains(@resource-id,"cardSecurity_button_onlineTransactionsEnabled")]').waitForExist({ timeout: 10000, timeoutMsg: 'TC3397: Online Transactions is missing on the virtual card' })
    const physicalOnly: Array<[string, string]> = [
      ['cardSecurity_button_atmWithdrawEnabled', 'ATM withdrawals'],
      ['cardSecurity_button_contactlessEnabled', 'Contactless payments'],
      ['cardSecurity_button_swipePaymentEnabled', 'Swipe payments'],
    ]
    const shown: string[] = []
    for (const [id, label] of physicalOnly) {
      if (await $(`//*[contains(@resource-id,"${id}")]`).isExisting().catch(() => false)) shown.push(label)
    }
    await browser.back()
    await screen.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    if (shown.length) throw new Error(`TC3397: the virtual card's Card Security shows physical-card controls: ${shown.join(', ')}`)
  }

  /* ---------- Frozen unused virtual card (KER business, ·· 7711), iOS 2.26 — read-only ---------- */

  private async cardTextsIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|Cell|Other|Alert) [^>]*?(?:name|label)="([^"]{2,90})"/g)].map((m) => m[1]))]
      .filter((t) => !/scroll bar|moneybase stg|Application/.test(t))
  }

  /** Opens Cards, selects the card ending last4 (it must be frozen) and opens its More sheet. Returns the sheet's texts. */
  private async openFrozenCardMoreIOS(last4: string) {
    const cardsTab = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cards"')
    await this.tap(cardsTab, 15000)
    const card = $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label ENDSWITH "${last4}"`)
    await card.waitForExist({ timeout: 20000, timeoutMsg: `TEST_PRECONDITION: no card ·· ${last4} on Cards (iOS)` })
    // A tap on the card asks for the passcode (card details), so the carousel is swiped instead: the frozen card is the
    // one whose actions show Unfreeze.
    const unfreeze = $('~cards_button_unfreeze')
    const r = await card.getElementRect(await card.elementId).catch(() => null)
    for (let i = 0; i < 3 && !(await unfreeze.isExisting().catch(() => false)); i += 1) {
      const y = r ? Math.round(r.y) : 300
      await browser.execute('mobile: dragFromToForDuration', { fromX: 80, fromY: y, toX: 330, toY: y, duration: 0.3 }).catch(() => {})
      await browser.pause(1500)
    }
    if (!(await unfreeze.isExisting().catch(() => false))) throw new Error(`TEST_PRECONDITION: card ·· ${last4} is not frozen (no Unfreeze) (iOS)`)
    const before = await this.cardTextsIOS()
    await this.tap(this.moreButton, 10000)
    await browser.pause(2500)
    const sheet = (await this.cardTextsIOS()).filter((t) => !before.includes(t))
    console.log(`[Cards] ·· ${last4} More sheet: ${sheet.slice(0, 25).join(' | ')}`)
    return sheet
  }

  private async closeCardMoreIOS() {
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"close", "Close", "xmark"} OR label IN {"Close", "Cancel"})')
    if (await close.isExisting().catch(() => false)) await close.click().catch(() => {})
    else {
      const { width, height } = await browser.getWindowSize()
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.45), toX: Math.round(width / 2), toY: Math.round(height * 0.95), duration: 0.3 }).catch(() => {})
    }
    await browser.pause(1500)
  }

  /**
   * Lead TC5916 (iOS 2.26), read-only: the More sheet of a frozen card offers no Rename, no Set as primary and no Replace
   * (seen 2026-12-15: only "Delete card"). Nothing in the sheet is tapped. Also returns whether the card shows "No
   * transactions yet" and any delete action, for TC5918 (an unused virtual card cannot be deleted; not judged here).
   */
  async verifyFrozenUnusedVirtualMoreIOS(last4 = '7711') {
    const unused = await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "No transactions yet"').isExisting().catch(() => false)
    const sheet = await this.openFrozenCardMoreIOS(last4)
    if (!sheet.length) throw new Error(`the More sheet of the frozen card ·· ${last4} did not open (iOS)`)
    const actions = sheet.filter((t) => /rename|friendly name|primary|replace/i.test(t))
    const deletes = sheet.filter((t) => /delete|terminate|remove card/i.test(t))
    await this.closeCardMoreIOS()
    return { unused, actions, deletes, sheet }
  }

  /* ---------- Link existing card (iOS 2.26) ---------- */
  // Only numbers that are not real moneybase cards are typed: a short one, a 16-digit one failing the card checksum and
  // the public Visa test number 4111 1111 1111 1111.

  private linkTextsIOS = async () => {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(\w+) [^>]*?(?:name|label|value)="([^"]{1,140})"/g)].map((m) => `${m[1]}:${m[2]}`))]
      .filter((t) => !/scroll bar|moneybase stg|Application|^Key:|UIKeyboard|dictation/.test(t))
  }

  /** From Home: Cards > "Link existing card?" opens the Link existing card screen. */
  async openLinkExistingCardIOS() {
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cards"').click()
    const entry = $('-ios predicate string:label == "Link existing card?"')
    await entry.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: Cards shows no "Link existing card?" (iOS)' })
    await entry.click()
    await $('~linkCard_textInput_cardNumber').waitForExist({ timeout: 15000, timeoutMsg: 'Link existing card did not open (iOS)' })
  }

  /** Types a number and taps Link card; returns what showed within the wait (a spinner, offline text, an alert). */
  private async tryLinkNumberIOS(digits: string, waitMs: number) {
    const field = $('~linkCard_textInput_cardNumber')
    await field.click().catch(() => {})
    await field.clearValue().catch(() => {})
    await browser.pause(500)
    await field.setValue(digits)
    await browser.pause(1000)
    const typed = String(await field.getAttribute('value').catch(() => ''))
    await $('~linkCard_button_linkCard').click()
    const reaction = $('-ios predicate string:type == "XCUIElementTypeActivityIndicator" OR type == "XCUIElementTypeAlert" OR label BEGINSWITH "You\'re currently offline" OR ((label CONTAINS[c] "not " OR label CONTAINS[c] "invalid" OR label CONTAINS[c] "error") AND NOT (label CONTAINS[c] "not yet showing"))')
    const reacted = await reaction.waitForExist({ timeout: waitMs }).then(() => true).catch(() => false)
    const texts = await this.linkTextsIOS()
    const alert = await browser.getAlertText().catch(() => '')
    const onScreen = await field.isExisting().catch(() => false)
    console.log(`[Cards] link "${typed}": reacted=${reacted}, still on screen=${onScreen}${alert ? `, alert "${alert}"` : ''}; ${texts.filter((t) => /Indicator|offline|Alert|not|invalid|error|sorry|already/i.test(t)).join(' | ')}`)
    if (alert) await browser.acceptAlert().catch(() => {})
    const hide = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Close", "Try again", "Hide"}')
    if (await hide.isExisting().catch(() => false)) { await hide.click().catch(() => {}); await browser.pause(1000) }
    return { typed, reacted, onScreen, alert, texts }
  }

  /**
   * Lead TC5945 / TC5947 (iOS 2.26), offline: a short number and a 16-digit number failing the card checksum are not
   * sent (Link card shows no spinner and no offline message), while a well-formed number is sent and stopped by the
   * offline message, staying on Link existing card (TC5947). The network is reset afterwards.
   */
  async verifyLinkCardValidationOfflineIOS() {
    await setBrowserStackNetwork('no-network')
    await browser.pause(4000)
    try {
      const short = await this.tryLinkNumberIOS('411111', 6000)
      const badChecksum = await this.tryLinkNumberIOS('4111111111111112', 6000)
      const wellFormed = await this.tryLinkNumberIOS('4111111111111111', 10000)
      const offlineShown = wellFormed.texts.some((t) => /currently offline/i.test(t))
      if (!wellFormed.reacted || !offlineShown) throw new Error('TEST_PRECONDITION: Link card with a well-formed number showed no offline message, so the check cannot tell validation from no reaction (iOS)')
      if (!wellFormed.onScreen) throw new Error('TC5947: offline, Link card left the Link existing card screen (iOS)')
      if (short.reacted) throw new Error(`TC5945: a short number ("${short.typed}") was sent for linking (iOS)`)
      if (badChecksum.reacted) throw new Error(`TC5945: a number failing the card checksum ("${badChecksum.typed}") was sent for linking (iOS)`)
      return { short, badChecksum, wellFormed }
    } finally {
      await setBrowserStackNetwork('reset').catch(() => {})
      await browser.pause(5000)
    }
  }

  /** Lead TC5946 (iOS 2.26): a number that is not a moneybase card (Visa test number) is rejected; no card is linked. */
  async verifyLinkNonMoneybaseCardRejectedIOS() {
    const result = await this.tryLinkNumberIOS('4111111111111111', 20000)
    await browser.pause(3000)
    const texts = await this.linkTextsIOS()
    console.log(`[Cards] TC5946 after Link card online: ${texts.slice(0, 30).join(' | ')}`)
    const rejection = result.alert || texts.find((t) => /not|invalid|error|sorry|unable|could|already|wrong/i.test(t) && !/not yet showing/i.test(t)) || ''
    if (!rejection) throw new Error('TC5946: Link card with a number that is not a moneybase card showed no rejection (iOS)')
    if (await $('~linkCard_textInput_cardNumber').isExisting().catch(() => false) === false && !result.alert) {
      throw new Error('TC5946: Link card with a number that is not a moneybase card left the screen without a rejection (iOS)')
    }
    return rejection
  }
}

export default new CardManagementPage()
