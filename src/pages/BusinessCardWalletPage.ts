import BasePage from './BasePage'
import HomeScreenPage from './HomeScreenPage'
import BusinessCardTerminatePage from './BusinessCardTerminatePage'
import { waitForControlEnabled } from '../helpers/controlState.helper'
import { $, $$, browser } from '@wdio/globals'
import allure from '@wdio/allure-reporter'
import type { ChainablePromiseElement } from 'webdriverio'

const BH_ACCOUNT_CODE = process.env.BH_ACCOUNT_CODE || 'SED00004'
const BH_SELF_NAME = process.env.BH_SELF_NAME || 'Dmytro Kertys'

class BusinessCardWalletPage extends BasePage {
  private async tapElementCenterAndroid(el: ChainablePromiseElement) {
    await el.waitForExist({ timeout: 5000 })
    const loc = await el.getLocation().catch(() => null)
    const size = await el.getSize().catch(() => null)
    if (loc && size) {
      await browser.execute('mobile: clickGesture', {
        x: Math.round(loc.x + size.width / 2),
        y: Math.round(loc.y + size.height / 2),
      })
    } else {
      await el.click().catch(() => {})
    }
  }

  // ── Administration item ──────────────────────────────────────────────────

  private get administrationItemIOS() {
    return $('-ios predicate string:name == "Administration" OR label == "Administration"')
  }

  private get administrationItemAndroid() {
    return $('(//*[contains(@content-desc,"Administration")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Administration"]])[1]')
  }

  // ── Manage Cards screen ──────────────────────────────────────────────────

  private get manageCardsNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Manage Cards"]')
  }

  private get manageCardsTitleAndroid() {
    return $('//*[@text="Manage Cards" or @content-desc="Manage Cards"]')
  }

  // ── Manage Cards: Assign Card button ─────────────────────────────────────

  private get assignCardBtnAndroid() {
    return $('(//*[contains(@content-desc,"Assign Card")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Assign Card"]])[1]')
  }

  private get assignCardBtnIOS() {
    return $('-ios predicate string:name == "Assign Card" OR label == "Assign Card"')
  }

  // ── Wallet creation context selectors ────────────────────────────────────

  private get cardTypeRowAndroid() {
    return $('(//*[@resource-id="assignBusinessCard_button_selectCardType"] | //*[contains(@content-desc,"Card Type") or contains(@content-desc,"Physical Card") or contains(@content-desc,"Virtual Card")])[1]')
  }

  private get cardTypeRowIOS() {
    return $(
      '//XCUIElementTypeCell' +
      '[.//XCUIElementTypeStaticText[@name="Physical Card" or @label="Physical Card" or @name="Virtual Card" or @label="Virtual Card"]][1]',
    )
  }

  private get virtualCardOptionAndroid() {
    return $('(//*[@content-desc="Virtual Card"] | //*[contains(@content-desc,"Virtual Card")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Virtual Card"]])[1]')
  }

  private get virtualCardOptionIOS() {
    return $('//XCUIElementTypeStaticText[@name="Virtual Card" or @label="Virtual Card" or @value="Virtual Card"]/ancestor::XCUIElementTypeCell[1]')
  }

  private get assigneeRowAndroid() {
    return $('(//*[contains(@content-desc,"Assign Card To")] | //*[@resource-id="assignBusinessCard_button_selectUser"] | //android.view.View[@clickable="true"][.//android.view.View[@content-desc="Assign Card To"]])[1]')
  }

  private get assigneeRowIOS() {
    return $(
      `//XCUIElementTypeCell` +
      `[.//XCUIElementTypeStaticText[@name="Select User" or @label="Select User" or contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]][1]`,
    )
  }

  private get selfUserOptionAndroid() {
    return $(`(//*[@content-desc="${BH_SELF_NAME}"] | //*[contains(@content-desc,"${BH_SELF_NAME}")])[1]`)
  }

  private get selfUserOptionIOS() {
    return $(`//XCUIElementTypeStaticText[@name="${BH_SELF_NAME}" or @label="${BH_SELF_NAME}"]/ancestor::XCUIElementTypeCell[1]`)
  }

  private get selectUserBtnAndroid() {
    return $('(//*[@resource-id="assignBusinessCardUserSelection_button_select"] | //*[@content-desc="Select"])[1]')
  }

  private get selectUserBtnIOS() {
    return $('-ios predicate string:name == "Select" OR label == "Select"')
  }

  private get userSelectionSheetAndroid() {
    return $('(//*[@resource-id="assignBusinessCardUserSelection_screen"] | //*[contains(@content-desc,"Select User")])[1]')
  }

  private get userSelectionScreenIOS() {
    return $('~assignBusinessCardUserSelection_screen')
  }

  private get spendFromRowAndroid() {
    return $(
      '(//*[@resource-id="assignBusinessCard_button_selectWallet"] | ' +
        '//*[contains(@resource-id,"selectWallet")] | ' +
        '//*[@content-desc="Spend From"]/ancestor::*[@clickable="true"][1] | ' +
        '//android.widget.TextView[@text="Spend From"]/ancestor::*[@clickable="true"][1] | ' +
        '//android.widget.TextView[@text="Spend From"]/following-sibling::android.view.View[@clickable="true"][1] | ' +
        '//android.view.View[@clickable="true"][.//*[contains(@content-desc,"Spend From") or @text="Spend From"]])[1]',
    )
  }

  private get spendFromRowIOS() {
    // New build: "Spend From" is a header cell; the tappable wallet value is the next cell.
    return $('(//XCUIElementTypeCell[@name="Spend From"]/following-sibling::XCUIElementTypeCell[1] | //XCUIElementTypeCell[.//XCUIElementTypeStaticText[@name="Spend From" or @label="Spend From"]])[1]')
  }

  // ── Select Wallet sheet ──────────────────────────────────────────────────

  private get selectWalletTitleAndroid() {
    return $('//*[@text="Select Wallet" or @content-desc="Select Wallet"]')
  }

  private get selectWalletTitleIOS() {
    return $('-ios predicate string:name == "Select Wallet" OR label == "Select Wallet" OR name == "businessWalletSelection_screen"')
  }

  // ── Add New Wallet button ─────────────────────────────────────────────────

  private get addNewWalletBtnAndroid() {
    return $('(//*[@resource-id="businessWalletSelection_button_addNewWallet"] | //*[contains(@resource-id,"businessWalletSelection_button_addNewWallet")] | //*[contains(@content-desc,"Add New Wallet")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Add New Wallet"]])[1]')
  }

  private get addNewWalletBtnIOS() {
    return $('-ios predicate string:name == "Add New Wallet" OR label == "Add New Wallet"')
  }

  // ── New Wallet form ──────────────────────────────────────────────────────

  private get newWalletScreenTitleAndroid() {
    return $('//*[@text="New Wallet" or @content-desc="New Wallet"]')
  }

  private get newWalletScreenTitleIOS() {
    return $('-ios predicate string:name == "New Wallet" OR label == "New Wallet"')
  }

  private get walletNameInputAndroid() {
    return $(
      '(//*[@resource-id="businessWalletDetails_input_name"]//android.widget.EditText | ' +
        '//*[contains(@resource-id,"wallet") and contains(@resource-id,"name")]//android.widget.EditText | ' +
        '//android.widget.EditText[.//android.widget.TextView[@text="Wallet Name" or @text="Wallet name" or @text="Name"]] | ' +
        '//android.widget.ScrollView//android.widget.EditText[1] | ' +
        '(//android.widget.EditText)[1])[1]',
    )
  }

  private get walletNameInputIOS() {
    // New build: the field is "newWallet_input_walletName" (a text element until focused).
    return $('(//*[@name="newWallet_input_walletName"] | //XCUIElementTypeTextField)[1]')
  }

  private get addBtnAndroid() {
    return $('(//*[@content-desc="Add"] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Add"]])[1]')
  }

  private get addBtnIOS() {
    // New build renamed the New Wallet submit button from "Add" to "Create".
    return $('-ios predicate string:name IN {"Add", "Create"} OR label IN {"Add", "Create"}')
  }

  // ── Add Wallet result dialog ──────────────────────────────────────────────

  private get addWalletDialogTitleAndroid() {
    return $('//*[@text="Add Wallet" or @content-desc="Add Wallet"]')
  }

  private get addWalletDialogMessageAndroid() {
    return $('//*[contains(@text,"maximum number of wallets") or contains(@content-desc,"maximum number of wallets")]')
  }

  private get addWalletDialogOkAndroid() {
    return $('(//*[@text="OK" or @content-desc="OK"] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="OK"]])[1]')
  }

  // ── Public methods ────────────────────────────────────────────────────────

  public async ensureSeDeKEAccount() {
    await HomeScreenPage.ensureBusinessAccount(BH_ACCOUNT_CODE)
  }

  public async openAdministration() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    if (browser.isIOS) {
      await HomeScreenPage.openIOSMoreMenu()
    } else {
      await this.openAndroidMoreMenuWithItem(this.administrationItemAndroid, 'Administration item')
    }
    await browser.pause(500)
    const adminItem = browser.isIOS ? this.administrationItemIOS : this.administrationItemAndroid
    await adminItem.waitForExist({ timeout: 15000, timeoutMsg: 'Administration item not found in More section' })
    await this.tap(adminItem)
    await browser.pause(500)
  }

  public async openManageCards() {
    if (browser.isIOS) {
      await this.manageCardsNavBarIOS.waitForExist({
        timeout: 15000,
        timeoutMsg: 'Manage Cards screen did not open on iOS',
      })
      return
    }
    await browser.waitUntil(async () => this.manageCardsTitleAndroid.isExisting().catch(() => false), {
      timeout: 15000,
      interval: 500,
      timeoutMsg: 'Manage Cards screen did not open on Android',
    })
  }

  public async tapAssignCard() {
    // Leftover own cards from failed terminate runs fill the user's card limit and block Assign Card.
    await BusinessCardTerminatePage.cleanupExistingOwnVirtualCards()
    const btn = browser.isIOS ? this.assignCardBtnIOS : this.assignCardBtnAndroid
    await btn.waitForExist({ timeout: 15000, timeoutMsg: 'Assign Card button not found on Manage Cards' })
    await this.tap(btn)
    const cardTypeRow = browser.isIOS ? this.cardTypeRowIOS : this.cardTypeRowAndroid
    // iOS: the first tap after the cleanup sometimes does not open the form; tap Assign Card again.
    for (let attempt = 0; browser.isIOS && attempt < 2; attempt += 1) {
      if (await cardTypeRow.waitForExist({ timeout: 6000 }).then(() => true).catch(() => false)) break
      if (await btn.isExisting().catch(() => false)) await this.tap(btn).catch(() => {})
    }
    await cardTypeRow.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Assign Card form did not open (Card Type row not found)',
    })
  }

  public async selectVirtualCardType() {
    const cardTypeRow = browser.isIOS ? this.cardTypeRowIOS : this.cardTypeRowAndroid
    await cardTypeRow.waitForExist({ timeout: 15000, timeoutMsg: 'Card Type row not found after opening Wallets' })
    await this.tap(cardTypeRow)

    const virtualOption = browser.isIOS ? this.virtualCardOptionIOS : this.virtualCardOptionAndroid
    await virtualOption.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Virtual Card option not found in card type selection sheet',
    })
    await this.tap(virtualOption)
    await browser.pause(800)
  }

  public async selectSelfAssignee() {
    const assigneeRow = browser.isIOS ? this.assigneeRowIOS : this.assigneeRowAndroid
    await assigneeRow.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Assign Card To row not found after selecting virtual card type',
    })
    // iOS new build: tap the "Select User" value (the row header does nothing) and pick the user inside
    // assignBusinessCardUserSelection_screen, not the same name in the Manage Cards list behind it.
    const selectUserValue = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label == "Select User" OR name == "person_placeholder")')
    await this.tap(browser.isIOS && await selectUserValue.isExisting().catch(() => false) ? selectUserValue : assigneeRow)

    if (browser.isIOS) {
      const sheetShown = await $('~assignBusinessCardUserSelection_screen').waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
      const selfOption = sheetShown
        ? $(`//*[@name="assignBusinessCardUserSelection_screen"]//XCUIElementTypeStaticText[@name="${BH_SELF_NAME}" or @label="${BH_SELF_NAME}"]/ancestor::XCUIElementTypeCell[1]`)
        : this.selfUserOptionIOS
      await selfOption.waitForExist({
        timeout: 45000, // 2.26: the user list can take ~25 s to load after the sheet opens
        timeoutMsg: `User "${BH_SELF_NAME}" not found in Select User list`,
      })
      await this.tap(selfOption)
      await browser.pause(600)

      if (await this.selectUserBtnIOS.isExisting().catch(() => false)) {
        await this.tap(this.selectUserBtnIOS)
      }

      await browser.waitUntil(
        async () =>
          (await this.selectWalletTitleIOS.isExisting().catch(() => false)) ||
          !(await this.userSelectionScreenIOS.isExisting().catch(() => false)),
        {
          timeout: 15000,
          interval: 500,
          timeoutMsg: 'Select User sheet did not close after choosing assignee on iOS',
        },
      )
      return
    }

    await this.selfUserOptionAndroid.waitForExist({
      timeout: 15000,
      timeoutMsg: `User "${BH_SELF_NAME}" content-desc row not found in Select User list`,
    })
    await this.tapElementCenterAndroid(this.selfUserOptionAndroid)
    await browser.pause(600)

    if (await this.userSelectionSheetAndroid.isExisting().catch(() => false)) {
      await browser.waitUntil(
        async () =>
          (await this.userSelectionSheetAndroid.isExisting().catch(() => false)) &&
          (await this.selectUserBtnAndroid.isExisting().catch(() => false)) &&
          (await this.selectUserBtnAndroid.isEnabled().catch(() => false)),
        { timeout: 5000, interval: 300, timeoutMsg: 'Select button did not become enabled after choosing user' },
      )
      if (await this.userSelectionSheetAndroid.isExisting().catch(() => false)) {
        await this.tapElementCenterAndroid(this.selectUserBtnAndroid)
      }
    }

    await browser.waitUntil(
      async () =>
        (await this.selectWalletTitleAndroid.isExisting().catch(() => false)) ||
        !(await this.userSelectionSheetAndroid.isExisting().catch(() => false)),
      { timeout: 15000, interval: 500, timeoutMsg: 'Select User sheet did not close after choosing assignee' },
    )
    await browser.pause(1000)
  }

  public async verifySelectWalletSheet() {
    // 2.28 goes from Spend From straight to the New Wallet form when the company has no wallet to offer
    // (openWalletPickerFromSpendFrom accepts that too); the flow then continues on that form.
    if (browser.isAndroid && await this.newWalletScreenTitleAndroid.isExisting().catch(() => false)) {
      console.log('[BusinessCardWallet] Spend From opened New Wallet directly (no Select Wallet sheet on 2.28)')
      return
    }
    const title = browser.isIOS ? this.selectWalletTitleIOS : this.selectWalletTitleAndroid
    await title.waitForExist({ timeout: 10000, timeoutMsg: '"Select Wallet" sheet did not open' })
  }

  public async openWalletPickerFromSpendFrom() {
    const spendFromRow = browser.isIOS ? this.spendFromRowIOS : this.spendFromRowAndroid
    await spendFromRow.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Spend From row not found on Assign Card form',
    })
    await this.tap(spendFromRow)
    if (browser.isAndroid) {
      // 2.28 can go straight from Spend From to the New Wallet form; tapAddNewWallet then has nothing to tap.
      await browser.waitUntil(async () =>
        await this.selectWalletTitleAndroid.isExisting().catch(() => false)
        || await this.newWalletScreenTitleAndroid.isExisting().catch(() => false),
      { timeout: 10000, interval: 400, timeoutMsg: '"Select Wallet" sheet did not open' })
      return
    }
    await this.verifySelectWalletSheet()
  }

  public async tapAddNewWallet() {
    if (browser.isAndroid && await $('//*[contains(@resource-id,"newWallet_screen")]').isExisting().catch(() => false)) return
    const btn = browser.isIOS ? this.addNewWalletBtnIOS : this.addNewWalletBtnAndroid
    await btn.waitForExist({ timeout: 10000, timeoutMsg: '"Add New Wallet" button not found' })
    if (browser.isAndroid) {
      await this.tapElementCenterAndroid(btn)
    } else {
      await this.tap(btn)
    }
  }

  public async verifyNewWalletForm() {
    const title = browser.isIOS ? this.newWalletScreenTitleIOS : this.newWalletScreenTitleAndroid
    await title.waitForExist({ timeout: 15000, timeoutMsg: '"New Wallet" screen did not open' })
  }

  public async enterWalletName(name: string) {
    const input = browser.isIOS ? this.walletNameInputIOS : this.walletNameInputAndroid
    await input.waitForExist({ timeout: 10000, timeoutMsg: 'Wallet name input not found' })
    if (browser.isIOS && (await input.getAttribute('type').catch(() => '')) !== 'XCUIElementTypeTextField') {
      // Focus the SwiftUI field first; it exposes a TextField only once tapped.
      await this.tap(input)
      const field = $('//XCUIElementTypeTextField')
      const target = (await field.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) ? field : input
      await target.addValue(name)
      await browser.pause(300)
      const shown = String(await target.getAttribute('value').catch(() => '') || await input.getAttribute('value').catch(() => ''))
      if (!shown.includes(name)) throw new Error(`Wallet name field shows "${shown}" after typing ${name}`)
      return
    }
    await input.clearValue()
    await input.setValue(name)
    await browser.pause(300)
  }

  public async verifyWalletAddEnabled(enabled: boolean) {
    const button = browser.isIOS
      ? this.addBtnIOS
      : $('//*[@content-desc="Add" or self::android.widget.Button[@text="Add"] or self::android.view.View[./android.widget.TextView[@text="Add"]]]')
    if (browser.isIOS && !enabled && await button.isEnabled().catch(() => false)) {
      // SwiftUI reports the blocked Create button as enabled; a tap must keep the New Wallet form open.
      await this.tap(button)
      await browser.pause(2000)
      if (!(await this.newWalletScreenTitleIOS.isExisting().catch(() => false))) {
        throw new Error('New Wallet Add must be disabled: tapping it left the New Wallet form')
      }
      return
    }
    await waitForControlEnabled(button, enabled, 'New Wallet Add')
  }

  public async openWalletCreationFromAdministration() {
    await this.ensureSeDeKEAccount()
    await this.openAdministration()
    await this.openManageCards()
    await this.tapAssignCard()
    await this.selectVirtualCardType()
    await this.selectSelfAssignee()
    await this.openWalletPickerFromSpendFrom()
    await this.tapAddNewWallet()
    await this.verifyNewWalletForm()
  }

  public async cancelWalletCreation() {
    const close = browser.isIOS
      // New iOS build closes New Wallet with newWallet_button_back, as Android 2.27.0 does.
      ? $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"Close", "Cancel", "modal_button_close", "newWallet_button_back"} OR label IN {"Close", "Cancel"})')
      // 2.27.0 opens New Wallet as a full screen with a Back button instead of a Close action.
      : $('(//*[@resource-id="newWallet_button_back"] | //*[contains(@resource-id,"modal_button_close") or @content-desc="Close" or @content-desc="Cancel" or @text="Cancel"])[1]')
    await close.waitForDisplayed({ timeout: 10000 })
    await this.tap(close)
    const title = browser.isIOS ? this.newWalletScreenTitleIOS : this.newWalletScreenTitleAndroid
    await title.waitForDisplayed({ reverse: true, timeout: 10000 })
    if (browser.isAndroid) {
      // 2.27.0 returns from New Wallet to the Assign Card form (Spend From keeps its wallet), not the picker.
      const pickerOrForm = $('(//*[@text="Select Wallet" or @content-desc="Select Wallet"] | //*[@resource-id="assignBusinessCard_button_selectWallet"])[1]')
      await pickerOrForm.waitForExist({ timeout: 10000, timeoutMsg: 'Closing New Wallet did not return to the wallet picker or Assign Card form' })
      return
    }
    await this.verifySelectWalletSheet()
  }

  public async tapAdd() {
    const btn = browser.isIOS ? this.addBtnIOS : this.addBtnAndroid
    await btn.waitForExist({ timeout: 10000, timeoutMsg: '"Add" button not found' })
    await btn.waitForEnabled({ timeout: 5000 }).catch(() => {})
    await this.tap(btn)
  }

  private lastAddWalletDialogTextIOS = ''

  /** iOS: the plan-limit dialog as a system alert (alert API) or an in-app alert view; returns its text. */
  private async addWalletDialogTextIOS(): Promise<string> {
    const alertText = String(await browser.getAlertText().catch(() => '') || '')
    if (alertText) return alertText
    const texts = await $$('-ios predicate string:type IN {"XCUIElementTypeStaticText", "XCUIElementTypeNavigationBar", "XCUIElementTypeTextView"} AND (label CONTAINS[c] "Add Wallet" OR label CONTAINS[c] "maximum")')
      .map((el: WebdriverIO.Element) => el.getAttribute('label').catch(() => ''))
    return texts.filter(Boolean).join('\n')
  }

  public async verifyAddWalletDialog() {
    if (browser.isIOS) {
      let text = ''
      await browser.waitUntil(async () => {
        text = await this.addWalletDialogTextIOS()
        return /add wallet|maximum/i.test(text)
      }, { timeout: 15000, interval: 500, timeoutMsg: '"Add Wallet" dialog did not appear' })
      console.log(`[Wallet] Add Wallet dialog (iOS): ${text.replace(/\n/g, ' | ')}`)
      this.lastAddWalletDialogTextIOS = text
      return
    }
    await this.addWalletDialogTitleAndroid.waitForExist({
      timeout: 15000,
      timeoutMsg: '"Add Wallet" dialog did not appear',
    })
  }

  public async verifyPlanLimitMessage() {
    if (browser.isIOS) {
      // iOS 2.26 closes the dialog by itself within seconds (Freshchat opened, no tap sent), so fall back to the
      // text the dialog showed when verifyAddWalletDialog read it on screen.
      const msg = (await this.addWalletDialogTextIOS()) || this.lastAddWalletDialogTextIOS
      if (!msg.toLowerCase().includes('maximum')) throw new Error(`Unexpected dialog message: "${msg}"`)
      allure.addAttachment('Add Wallet alert', msg, 'text/plain')
      return
    }
    await this.addWalletDialogMessageAndroid.waitForExist({
      timeout: 10000,
      timeoutMsg: 'Plan limit message not found in dialog',
    })
    const title = await this.addWalletDialogTitleAndroid.getText().catch(() => 'Add Wallet')
    const msg = await this.addWalletDialogMessageAndroid.getText()
    if (!msg.toLowerCase().includes('maximum')) {
      throw new Error(`Unexpected dialog message: "${msg}"`)
    }
    allure.addAttachment('Add Wallet alert', `${title}\n${msg}`, 'text/plain')
    const screenshot = await browser.takeScreenshot().catch(() => '')
    if (screenshot) {
      allure.addAttachment('Add Wallet alert screenshot', Buffer.from(screenshot, 'base64'), 'image/png')
    }
  }

  public async dismissAddWalletDialog() {
    if (browser.isIOS) {
      // Close/OK/Cancel only: the other action reaches out to support (opens chat).
      const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"alert_button_close", "OK", "Cancel", "Close"} OR label IN {"OK", "Cancel", "Close"})')
      if (await close.isExisting().catch(() => false)) await this.tap(close)
      else await browser.dismissAlert().catch(() => {})
      return
    }
    await this.addWalletDialogOkAndroid.waitForExist({ timeout: 10000 })
    await this.tap(this.addWalletDialogOkAndroid)
    await this.addWalletDialogTitleAndroid.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
  }

  /** Opens the Assign Card form without the leftover-card cleanup that tapAssignCard runs (nothing is terminated). */
  public async openAssignCardFormAndroid() {
    await this.assignCardBtnAndroid.waitForExist({ timeout: 15000, timeoutMsg: 'Assign Card button not found on Manage Cards' })
    await this.tap(this.assignCardBtnAndroid)
    await $('//*[contains(@resource-id,"assignBusinessCard_screen")]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Assign Card form did not open' })
  }

  /**
   * TC2930 (Android counterpart): a search that matches no wallet in the Spend From picker shows
   * "No results found" while Add New Wallet stays available; clearing the search brings the wallets back.
   */
  public async verifyWalletPickerNoResultsAndroid() {
    // 2.28 can skip the picker and open the New Wallet form when the company has no wallet to offer.
    if (await this.newWalletScreenTitleAndroid.isExisting().catch(() => false)) {
      throw new Error('TEST_PRECONDITION: TC2930: Spend From opened the New Wallet form directly (no wallet to pick, so no picker to search)')
    }
    // The 2.28 sheet has no resource-ids: the search is the EditText holding the "Search" hint, the wallets are the
    // clickable rows under it (wallet name, optional badge, currency code), and Add New Wallet is the last row.
    const sheet = '//android.widget.TextView[@text="Select Wallet"]/..'
    const search = $(`(//*[contains(@resource-id,"businessWalletSelection_input_search")] | ${sheet}//android.widget.EditText)[1]`)
    await search.waitForDisplayed({ timeout: 10000, timeoutMsg: 'Select Wallet has no search field' })
    const rows = `${sheet}//android.view.View[@clickable="true"][.//android.widget.TextView[string-length(@text)=3 and translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","")=""]]`
    await $(rows).waitForExist({ timeout: 10000, timeoutMsg: 'Select Wallet lists no wallets before searching' })
    await this.tap(search)
    await search.setValue('zzqx')
    await $('//*[@text="No results found" or @text="No results" or @text="No wallets found"]').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2930: a search with no match should show "No results found"' })
    if (await $(rows).isExisting().catch(() => false)) throw new Error('TC2930: wallets are still listed for a search with no match')
    await $(`(//*[contains(@resource-id,"businessWalletSelection_button_addNewWallet")] | //*[@text="Add New Wallet" or @content-desc="Add New Wallet"])[1]`).waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC2930: Add New Wallet should stay available with no results' })
    await search.clearValue()
    await browser.hideKeyboard().catch(() => {})
    await $(rows).waitForExist({ timeout: 10000, timeoutMsg: 'TC2930: clearing the search should list the wallets again' })
  }

  /** Leaves the picker and the Assign Card form without assigning anything. */
  public async leaveAssignCardAndroid() {
    for (let i = 0; i < 4 && !(await this.assignCardBtnAndroid.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
      const discard = $('//*[@resource-id="android:id/button1" or @text="Discard" or @text="Leave" or @text="Yes"]')
      if (await discard.isDisplayed().catch(() => false)) await this.tap(discard)
    }
  }
}

export default new BusinessCardWalletPage()
