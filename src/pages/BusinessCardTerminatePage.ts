import BasePage from './BasePage'
import homeScreenPage from './HomeScreenPage'
import { $, $$, browser } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'

const BH_ACCOUNT_CODE = process.env.BH_ACCOUNT_CODE || 'SED00004'
const BH_SELF_NAME = process.env.BH_SELF_NAME || 'Dmytro Kertys'
const BUSINESS_CARD_ACTIVE_TIMEOUT_MS = Number(process.env.BUSINESS_CARD_ACTIVE_TIMEOUT_MS || 180000)

class BusinessCardTerminatePage extends BasePage {
  private ownVirtualActiveCountBeforeCreateAndroid = 0
  private ownVirtualActiveCountBeforeCreateIOS = 0

  // ── Account switcher ─────────────────────────────────────────────────────

  private get userAvatarAndroid() {
    return $('(//*[@resource-id="home_button_userAvatar"] | //*[contains(@resource-id,"userAvatar")])[1]')
  }

  private get subAccountsSheetAndroid() {
    return $('//*[@text="Sub Accounts" or @content-desc="Sub Accounts"]')
  }

  private get seDeKeItemAndroid() {
    return $('(//*[contains(@content-desc,"SeDeKE") or contains(@content-desc,"SED00004")] | //android.view.View[@clickable="true"][.//android.widget.TextView[contains(@text,"SeDeKE") or contains(@text,"SED00004")]])[1]')
  }

  private get seDeKeItemIOS() {
    return $('-ios predicate string:label CONTAINS "SeDeKE" OR name CONTAINS "SeDeKE" OR label CONTAINS "SED00004" OR name CONTAINS "SED00004"')
  }

  private get accountChipAndroid() {
    return $(`(//*[contains(@content-desc,"${BH_ACCOUNT_CODE}")] | //*[contains(@text,"${BH_ACCOUNT_CODE}")])[1]`)
  }

  private get profilePickerCodeLabelIOS() {
    return $('~profilePicker_label_accountCode')
  }

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get subAccountsTitleIOS() {
    return $('~Sub Accounts')
  }

  private get homeRootIOS() {
    return $('~home_screen_view')
  }

  private async getIOSAccountCodeLabel() {
    return (
      await this.profilePickerCodeLabelIOS
        .getAttribute('label')
        .catch(async () => await this.profilePickerCodeLabelIOS.getText().catch(() => ''))
    ).trim()
  }

  private async waitForIOSSeDeKEHome(timeout = 30000) {
    await browser.waitUntil(
      async () => {
        // App 2.26+: after switching from the More sheet, More stays open over Home; close it.
        const moreClose = $('//XCUIElementTypeNavigationBar[@name="More"]/XCUIElementTypeButton[@name="close"]')
        if (await moreClose.isExisting().catch(() => false)) await moreClose.click().catch(() => {})
        const homeShown = await this.homeRootIOS.isExisting().catch(() => false)
        const chipShown = await this.profilePickerCodeLabelIOS.isExisting().catch(() => false)
        if (!homeShown || !chipShown) return false

        const label = await this.getIOSAccountCodeLabel()
        return label.includes(BH_ACCOUNT_CODE) && (!label.includes('•') || label.includes('Business'))
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `Home screen did not switch to Business account (${BH_ACCOUNT_CODE}) on iOS`,
      },
    )
  }

  private async openIOSSubAccountsSheet() {
    await this.homeRootIOS.waitForExist({ timeout: 30000, timeoutMsg: 'Home screen did not load on iOS' })
    await this.profilePickerCodeLabelIOS.waitForExist({ timeout: 20000 })

    const tapAttempts = [
      async () => this.tap(this.profilePickerUserNameLabelIOS),
      async () => this.tap(this.profilePickerCodeLabelIOS),
      async () => {
        const location = await this.profilePickerCodeLabelIOS.getLocation()
        const size = await this.profilePickerCodeLabelIOS.getSize()
        await browser.execute('mobile: tap', {
          x: Math.max(24, location.x - 34),
          y: location.y + Math.round(size.height / 2),
        })
      },
    ]

    for (const attempt of tapAttempts) {
      await attempt().catch(() => {})
      const opened = await this.subAccountsTitleIOS.waitForExist({ timeout: 3000 }).catch(() => false)
      if (opened) return
    }

    // App 2.26+: Home name/code open More; the account picker is the unlabelled direct button of the More bar.

    const morePicker = $('(//XCUIElementTypeNavigationBar[@name="More"]/XCUIElementTypeButton[not(@name) and not(@label)])[1]')

    if (await morePicker.isExisting().catch(() => false)) {

      await morePicker.click().catch(() => {})

      if (await this.subAccountsTitleIOS.waitForExist({ timeout: 5000 }).catch(() => false)) return

    }

    await this.subAccountsTitleIOS.waitForExist({ timeout: 15000, timeoutMsg: 'Sub Accounts sheet did not open on iOS' })
  }

  // ── More tab ─────────────────────────────────────────────────────────────

  private get moreTabIOS() {
    return $('~More')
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

  // ── Assign Card form: Card Type row ──────────────────────────────────────

  private get cardTypeRowAndroid() {
    return $('(//*[@resource-id="assignBusinessCard_button_selectCardType"] | //*[contains(@content-desc,"Card Type") or contains(@content-desc,"Physical Card") or contains(@content-desc,"Virtual Card")])[1]')
  }

  private get cardTypeRowIOS() {
    return $(
      '//XCUIElementTypeCell' +
      '[.//XCUIElementTypeStaticText[@name="Physical Card" or @label="Physical Card" or @name="Virtual Card" or @label="Virtual Card"]][1]',
    )
  }

  // ── Select Card Type sheet: Virtual Card option ───────────────────────────

  private get virtualCardOptionAndroid() {
    return $('(//*[@content-desc="Virtual Card"] | //*[contains(@content-desc,"Virtual Card")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Virtual Card"]])[1]')
  }

  private get virtualCardOptionIOS() {
    return $('//XCUIElementTypeStaticText[@name="Virtual Card" or @label="Virtual Card" or @value="Virtual Card"]/ancestor::XCUIElementTypeCell[1]')
  }

  // ── Assign Card form: Assign Card To row ──────────────────────────────────

  private get assigneeRowAndroid() {
    return $('(//*[contains(@content-desc,"Assign Card To")] | //*[@resource-id="assignBusinessCard_button_selectUser"] | //android.view.View[@clickable="true"][.//android.view.View[@content-desc="Assign Card To"]])[1]')
  }

  private get assigneeRowIOS() {
    return $(
      `//XCUIElementTypeCell` +
      `[.//XCUIElementTypeStaticText[@name="Select User" or @label="Select User" or contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]][1]`,
    )
  }

  // ── Select User sheet ────────────────────────────────────────────────────

  private get selfUserOptionAndroid() {
    return $(`(//*[@content-desc="${BH_SELF_NAME}"] | //*[contains(@content-desc,"${BH_SELF_NAME}")])[1]`)
  }

  private get selfUserOptionIOS() {
    // The new build opens the user sheet over Manage Cards, whose list also shows card holders by name;
    // prefer the row inside the sheet (assignBusinessCardUserSelection_screen).
    // The sheet's user cells are not always nested under the element named assignBusinessCardUserSelection_screen;
    // match the user cell by its own name (assignBusinessCardUserSelection_button_select_<phone>) first.
    return $(`(//XCUIElementTypeCell[starts-with(@name,"assignBusinessCardUserSelection_button_select")][.//XCUIElementTypeStaticText[@name="${BH_SELF_NAME}" or @label="${BH_SELF_NAME}"]] | //*[@name="assignBusinessCardUserSelection_screen"]//XCUIElementTypeStaticText[@name="${BH_SELF_NAME}" or @label="${BH_SELF_NAME}"]/ancestor::XCUIElementTypeCell[1])[1]`)
  }

  private get selfUserOptionLegacyIOS() {
    return $(`//XCUIElementTypeStaticText[@name="${BH_SELF_NAME}" or @label="${BH_SELF_NAME}"]/ancestor::XCUIElementTypeCell[1]`)
  }

  // Enabled only after a user is tapped
  private get selectUserBtnAndroid() {
    return $('(//*[@resource-id="assignBusinessCardUserSelection_button_select"] | //*[contains(@content-desc,"Select") and not(contains(@content-desc,"Select User")) and not(contains(@content-desc,"Select Wallet"))])[1]')
  }

  private get selectUserBtnIOS() {
    return $('-ios predicate string:name == "Select" OR label == "Select"')
  }

  // ── Assign Card form: Continue button ─────────────────────────────────────

  private get continueBtnAndroid() {
    return $('(//*[@resource-id="assignBusinessCard_button_continue"] | //*[contains(@resource-id,"assignBusinessCard_button_continue")] | //*[contains(@content-desc,"Continue")] | //android.widget.TextView[@text="Continue"]/ancestor::*[@clickable="true"][1] | //*[@text="Continue"])[1]')
  }

  private get continueBtnIOS() {
    return $('-ios predicate string:name == "Continue" OR label == "Continue"')
  }

  private get selectWalletTitleAndroid() {
    return $('//*[@text="Select Wallet" or @content-desc="Select Wallet"]')
  }

  private get walletSelectionFirstWalletAndroid() {
    return $('//android.view.View[@resource-id="businessWalletSelection_screen"]//android.view.View[@scrollable="true"]/android.view.View[1]//android.view.View[@clickable="true"][1]')
  }

  private get assignCardSubmitBtnAndroid() {
    return $('(//*[contains(@content-desc,"Assign Card")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Assign Card"]])[1]')
  }

  private get selectCardTitleIOS() {
    return $('-ios predicate string:name == "Select a Card" OR label == "Select a Card"')
  }

  private get getVirtualCardBtnIOS() {
    return $('~addCardDesign_button_order')
  }

  // ── Card assigned successfully ────────────────────────────────────────────

  private get cardAssignedSuccessAndroid() {
    return $('//*[@text="Card assigned successfully" or @content-desc="Card assigned successfully" or contains(@content-desc,"assigned successfully")]')
  }

  private get cardAssignedSuccessIOS() {
    return $('-ios predicate string:name CONTAINS[c] "assigned successfully" OR label CONTAINS[c] "assigned successfully"')
  }

  private get closeSheetBackdropAndroid() {
    return $('(//android.view.View[@content-desc="Close sheet"] | //*[@content-desc="Close sheet"] | //*[@content-desc="Close"] | //*[@text="Close"])[1]')
  }

  private get userSelectionSheetAndroid() {
    return $('(//*[@resource-id="assignBusinessCardUserSelection_screen"] | //*[contains(@content-desc,"Select User")])[1]')
  }

  private get userSelectionScreenIOS() {
    return $('~assignBusinessCardUserSelection_screen')
  }

  // ── Manage Cards tabs ────────────────────────────────────────────────────

  private get inactiveTabAndroid() {
    return $('(//*[@content-desc="Inactive"] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Inactive"]])[1]')
  }

  private get inactiveTabIOS() {
    return $('-ios predicate string:name == "Inactive" OR label == "Inactive"')
  }

  public async verifyActiveFilterSelected() {
    if (browser.isIOS) {
      await $('//XCUIElementTypeNavigationBar[@name="Manage Cards"]//XCUIElementTypeButton[@name="filter"]').waitForDisplayed({ timeout: 15000 })
      await browser.waitUntil(async () => {
        const rows = await $$('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[starts-with(@label,"Physical ·") or starts-with(@label,"Virtual ·")]]')
        if (!rows.length) return false
        for (const row of rows) {
          if (!await row.$('.//XCUIElementTypeStaticText[@label="ACTIVE"]').isExisting()) return false
        }
        return true
      }, { timeout: 15000, interval: 500, timeoutMsg: 'TC3392: Manage Cards should initially list active cards only' })
      return
    }
    const active = browser.isIOS
      ? $('-ios predicate string:name == "Active" OR label == "Active"')
      : $('(//*[@content-desc="Active" and @clickable="true"] | //*[@text="Active"]/ancestor::*[@clickable="true"][1])[1]')
    const inactive = browser.isIOS ? this.inactiveTabIOS : this.inactiveTabAndroid
    await active.waitForDisplayed({ timeout: 15000 })
    await inactive.waitForDisplayed({ timeout: 10000 })
    if (browser.isAndroid) {
      // Android 2.27.0 reports selected="false" for both filters, so the Active default is read from the list.
      await browser.waitUntil(async () => {
        const active = await $$('//*[contains(@resource-id,"manageBusinessCards_screen")]//android.widget.TextView[@text="ACTIVE"]').length
        const inactive = await $$('//*[contains(@resource-id,"manageBusinessCards_screen")]//android.widget.TextView[@text="INACTIVE"]').length
        return active > 0 && inactive === 0
      }, { timeout: 10000, interval: 400, timeoutMsg: 'Manage Cards should open on the Active filter, listing only active cards' })
      return
    }
    await browser.waitUntil(async () => (await active.isSelected()) && !(await inactive.isSelected()), {
      timeout: 10000,
      interval: 400,
      timeoutMsg: 'Manage Cards should open with Active selected and Inactive unselected',
    })
  }

  public async verifyManageCardsSearchRequiresEveryWord() {
    if (browser.isAndroid) return this.verifyManageCardsSearchRequiresEveryWordAndroid()
    const row = $('(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="ACTIVE"]])[1]')
    await row.waitForDisplayed({ timeout: 15000 })
    const labels = await row.$$('.//XCUIElementTypeStaticText').map(text => text.getText())
    const holder = labels.map(label => label.trim()).find(label => /^\p{L}+(?:\s+\p{L}+)+$/u.test(label))
    if (!holder) throw new Error('TC3393: the active card fixture needs a displayed two-word cardholder name')
    const words = holder.toLowerCase().split(/\s+/)
    const card = () => $(`//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${holder}"]]`)
    const search = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeSearchField" OR name == "administration_input_search"')
      : $('(//android.widget.EditText[contains(@resource-id,"search") or @text="Search"] | //*[contains(@resource-id,"administration_input_search")]//android.widget.EditText)[1]')
    for (let attempt = 0; attempt < 2 && !await search.isDisplayed().catch(() => false); attempt++) {
      await browser.execute('mobile: swipe', { direction: 'down' })
    }
    await search.waitForDisplayed({ timeout: 10000 })
    await search.setValue(words.slice(0, 2).join(' '))
    await card().waitForDisplayed({ timeout: 10000 })
    await search.setValue(`${words[1]} zz-unmatched-token`)
    await browser.waitUntil(async () => !await card().isDisplayed().catch(() => false), {
      timeout: 10000, interval: 400, timeoutMsg: 'TC3393: a search with an unmatched word still shows the card',
    })

    const noResults = browser.isIOS
      ? $('-ios predicate string:label IN {"No results", "No cards found", "No results found"} OR label BEGINSWITH[c] "No Results for"')
      : $('//*[@text="No results" or @text="No cards found" or @text="No results found"]')
    await noResults.waitForDisplayed({ timeout: 10000 })
  }

  /**
   * Uses whichever ACTIVE card the list shows first: terminate specs remove the admin's own virtual card,
   * so a fixed cardholder makes this search check depend on run order.
   */
  private async verifyManageCardsSearchRequiresEveryWordAndroid() {
    const activeRow = '//*[contains(@resource-id,"manageBusinessCards_screen")]//*[@clickable="true"][.//*[@text="ACTIVE"]]'
    await $(`(${activeRow})[1]`).waitForDisplayed({ timeout: 20000, timeoutMsg: 'No ACTIVE card in Manage Cards' })
    const texts = await $$(`(${activeRow})[1]//android.widget.TextView`).map((el) => el.getText())
    const holder = texts.find((text) => /^\p{L}+(?:\s+\p{L}+)+$/u.test(text.trim()))?.trim()
    if (!holder) throw new Error(`Could not read a two-word cardholder name from the first ACTIVE card: ${texts.join(' | ')}`)

    const [first, second] = holder.toLowerCase().split(/\s+/)
    const card = $(`(//*[contains(@resource-id,"manageBusinessCards_screen")]//*[@clickable="true"][.//android.widget.TextView[@text="${holder}"]])[1]`)
    const search = $('(//*[contains(@resource-id,"manageBusinessCards_input_search")]//android.widget.EditText | //android.widget.EditText[contains(@resource-id,"search") or @text="Search"])[1]')
    await search.waitForDisplayed({ timeout: 10000 })
    await search.setValue(`${first} ${second}`)
    await card.waitForDisplayed({ timeout: 10000, timeoutMsg: `"${first} ${second}" did not find ${holder}` })
    await search.clearValue().catch(() => {})
    await search.setValue(`${second} zz-unmatched-token`)
    // 2.28 empties the list while it searches, then redraws it: check again once the redraw has settled.
    let hidden = await card.waitForDisplayed({ reverse: true, timeout: 10000 }).then(() => true).catch(() => false)
    if (hidden) {
      await browser.pause(3000)
      hidden = !await card.isDisplayed().catch(() => false)
    }
    if (!hidden) {
      const typed = await search.getText().catch(() => '?')
      const rows = await $$('//*[contains(@resource-id,"manageBusinessCards_screen")]//android.widget.TextView').map((el) => el.getText().catch(() => ''))
      throw new Error(`A search with one unmatched word still showed the card (search field "${typed}", list: ${rows.join(' | ').slice(0, 300)})`)
    }

    // 2026-12-09 the card was gone but none of these texts showed within 10 s: log the screen so the 2.28 wording is known.
    const noResults = $('//*[@text="No results" or @text="No cards found" or @text="No results found" or starts-with(@text,"No results for") or starts-with(@text,"No cards")]')
    if (!(await noResults.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false))) {
      const shown = [...String(await browser.getPageSource().catch(() => '')).matchAll(/(?:text|content-desc)="([^"]{2,80})"/g)].map((m) => m[1])
      throw new Error(`TC3393: no "No results" message for a search that matches no card (Android); screen: ${[...new Set(shown)].slice(0, 25).join(' | ')}`)
    }
  }

  // ── Own ACTIVE virtual card in the list ──────────────────────────────────
  // "ACTIVE" badge filter ensures we don't accidentally open a frozen virtual card

  private get ownVirtualCardAndroid() {
    return $(
      `(//*[contains(@content-desc,"${BH_SELF_NAME}") and contains(@content-desc,"Virtual") and contains(@content-desc,"ACTIVE")]` +
      ` | //android.view.View[@clickable="true"]` +
      `[.//android.widget.TextView[contains(@text,"${BH_SELF_NAME}")]]` +
      `[.//android.widget.TextView[contains(@text,"Virtual")]]` +
      `[.//android.widget.TextView[@text="ACTIVE"]])[1]`,
    )
  }

  private get ownVirtualCardsActiveAndroid() {
    return $$(
      `//*[contains(@content-desc,"${BH_SELF_NAME}") and contains(@content-desc,"Virtual") and contains(@content-desc,"ACTIVE")]` +
      ` | //android.view.View[@clickable="true"]` +
      `[.//android.widget.TextView[contains(@text,"${BH_SELF_NAME}")]]` +
      `[.//android.widget.TextView[contains(@text,"Virtual")]]` +
      `[.//android.widget.TextView[@text="ACTIVE"]]`,
    )
  }

  private get existingOwnVirtualCardsAndroid() {
    return $$(
      `//*[contains(@content-desc,"${BH_SELF_NAME}") and ` +
      `(contains(@content-desc,"Virtual") or contains(@content-desc,"Physical")) and ` +
      `(contains(@content-desc,"ACTIVE") or contains(@content-desc,"FROZEN"))]/ancestor::*[@clickable="true"][1]` +
      ` | //android.view.View[@clickable="true"]` +
      `[.//android.widget.TextView[contains(@text,"${BH_SELF_NAME}")]]` +
      `[.//android.widget.TextView[contains(@text,"Virtual") or contains(@text,"Physical")]]` +
      `[.//android.widget.TextView[@text="ACTIVE" or @text="FROZEN"]]`,
    )
  }

  private get ownVirtualCardPendingAndroid() {
    return $(
      `(//*[contains(@content-desc,"${BH_SELF_NAME}") and contains(@content-desc,"Virtual") and contains(@content-desc,"PENDING")]` +
      ` | //android.view.View` +
      `[.//android.widget.TextView[contains(@text,"${BH_SELF_NAME}")]]` +
      `[.//android.widget.TextView[contains(@text,"Virtual")]]` +
      `[.//android.widget.TextView[@text="PENDING"]])[1]`,
    )
  }

  private get ownVirtualCardIOS() {
    return $(
      `//XCUIElementTypeCell` +
      `[.//*[contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]]` +
      `[.//*[contains(@name,"Virtual") or contains(@label,"Virtual")]]` +
      `[.//*[@name="ACTIVE" or @label="ACTIVE"]][1]`,
    )
  }

  private get ownVirtualCardsActiveIOS() {
    return $$(
      `//XCUIElementTypeCell` +
      `[.//*[contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]]` +
      `[.//*[contains(@name,"Virtual") or contains(@label,"Virtual")]]` +
      `[.//*[@name="ACTIVE" or @label="ACTIVE"]]`,
    )
  }

  private get existingOwnVirtualCardsIOS() {
    return $$(
      `//XCUIElementTypeCell` +
      `[.//*[contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]]` +
      `[.//*[contains(@name,"Virtual") or contains(@label,"Virtual") or contains(@name,"Physical") or contains(@label,"Physical")]]` +
      `[.//*[@name="ACTIVE" or @label="ACTIVE" or @name="FROZEN" or @label="FROZEN"]]`,
    )
  }

  private get ownVirtualCardPendingIOS() {
    return $(
      `//XCUIElementTypeCell` +
      `[.//*[contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]]` +
      `[.//*[contains(@name,"Virtual") or contains(@label,"Virtual")]]` +
      `[.//*[@name="PENDING" or @label="PENDING"]][1]`,
    )
  }

  private get offlineBannerIOS() {
    return $('-ios predicate string:name CONTAINS[c] "currently offline" OR label CONTAINS[c] "currently offline"')
  }

  // ── Card Details screen title ─────────────────────────────────────────────

  private get cardDetailsTitleAndroid() {
    return $('//*[@text="Card Details" or @content-desc="Card Details"]')
  }

  private get cardDetailsTitleIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Card Details"]')
  }

  // ── Freeze / Unfreeze buttons on Card Details ─────────────────────────────

  // Android 2.27.0: the Card Details action is the businessCardDetails_button_freeze view with a
  // "Freeze" / "Unfreeze" text child and no content-desc.
  private get freezeBtnAndroid() {
    return $('(//*[contains(@resource-id,"businessCardDetails_button_freeze")][.//android.widget.TextView[@text="Freeze"]] | //*[@content-desc="Freeze"] | //*[contains(@content-desc,"Freeze") and not(contains(@content-desc,"Unfreeze"))])[1]')
  }

  private get unfreezeBtnAndroid() {
    return $('(//*[contains(@resource-id,"businessCardDetails_button_freeze")][.//android.widget.TextView[@text="Unfreeze"]] | //android.widget.TextView[@text="Unfreeze"]/ancestor::*[@clickable="true"][1] | //*[@content-desc="Unfreeze"] | //*[contains(@content-desc,"Unfreeze")])[1]')
  }

  private get freezeBtnIOS() {
    return $('//XCUIElementTypeOther[@name="businessCard_button_freeze"]')
  }

  private get unfreezeBtnIOS() {
    return $('//XCUIElementTypeOther[@name="businessCard_button_unfreeze"]')
  }

  // ── Terminate action on Card Details ─────────────────────────────────────
  // May appear in the action row (content-desc pattern like Freeze)
  // or as a row below Recent Activity — both are tried before scrolling

  private get terminateBtnAndroid() {
    return $('(//*[@content-desc="Terminate"] | //*[contains(@content-desc,"Terminate") and not(contains(@content-desc,"Terminate Card"))] | //android.view.View[@clickable="true"][.//android.view.View[@content-desc="Terminate"]])[1]')
  }

  private get terminateRowAndroid() {
    return $('(//*[contains(@content-desc,"Terminate")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Terminate"]])[1]')
  }

  private get terminateBtnIOS() {
    return $('//XCUIElementTypeOther[@name="businessCard_button_terminate"]')
  }

  private get terminateLabelIOS() {
    return $('//XCUIElementTypeStaticText[(@name="Terminate" or @label="Terminate" or @value="Terminate") and not(ancestor::XCUIElementTypeNavigationBar)]')
  }

  // ── Terminate Card confirmation bottom sheet ──────────────────────────────
  // Button text is "Terminate Card" (not just "Terminate")

  private get terminateCardConfirmAndroid() {
    return $('(//*[contains(@content-desc,"Terminate Card")] | //android.view.View[@clickable="true"][.//android.widget.TextView[@text="Terminate Card"]])[1]')
  }

  private get terminateCardConfirmIOS() {
    return $('//XCUIElementTypeOther[@name="terminateBusinessCardConfirmation_button_terminate"]')
  }

  // ── Card terminated success sheet ────────────────────────────────────────

  private get cardTerminatedSuccessAndroid() {
    return $('//*[@text="Card terminated" or @content-desc="Card terminated" or contains(@content-desc,"Card terminated")]')
  }

  private get cardTerminatedSuccessIOS() {
    return $('-ios predicate string:name CONTAINS[c] "Card terminated" OR label CONTAINS[c] "Card terminated"')
  }

  // ── Back button ───────────────────────────────────────────────────────────

  private get backBtnAndroid() {
    return $('(//*[@content-desc="Navigate up" or @content-desc="Back"] | //android.view.View[@clickable="true"][.//android.view.View[@content-desc="Back"]])[1]')
  }

  private get backBtnIOS() {
    return $('//XCUIElementTypeButton[@name="BackButton" or @name="Back" or @label="Back" or @label="Manage Cards" or @label="More"]')
  }

  // ── Own virtual card in Inactive tab ──────────────────────────────────────

  private get ownVirtualCardInactiveAndroid() {
    return $(
      `(//*[contains(@content-desc,"${BH_SELF_NAME}") and contains(@content-desc,"Virtual") and contains(@content-desc,"TERMINATED")]` +
      ` | //android.view.View` +
      `[.//android.widget.TextView[contains(@text,"${BH_SELF_NAME}")]]` +
      `[.//android.widget.TextView[contains(@text,"Virtual")]]` +
      `[.//android.widget.TextView[@text="TERMINATED"]])[1]`,
    )
  }

  private get ownVirtualCardInactiveIOS() {
    return $(
      `//XCUIElementTypeCell` +
      `[.//*[contains(@name,"${BH_SELF_NAME}") or contains(@label,"${BH_SELF_NAME}")]]` +
      `[.//*[contains(@name,"Virtual") or contains(@label,"Virtual")]]` +
      `[.//*[@name="TERMINATED" or @label="TERMINATED"]][1]`,
    )
  }

  // ── Public methods ────────────────────────────────────────────────────────

  private async tapElementCenterAndroid(el: ChainablePromiseElement) {
    await el.waitForExist({ timeout: 5000 })
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: clickGesture', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })
  }

  private async tapElementCenterIOS(el: ChainablePromiseElement) {
    await el.waitForExist({ timeout: 5000 })
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: tap', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })
  }

  private async returnToManageCardsAndroid() {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (await this.manageCardsTitleAndroid.isExisting().catch(() => false)) return
      await browser.back().catch(() => {})
      await browser.pause(800)
    }

    await browser.waitUntil(
      async () => this.manageCardsTitleAndroid.isExisting().catch(() => false),
      { timeout: 15000, interval: 500, timeoutMsg: 'Did not return to Manage Cards after termination (Android)' },
    )
  }

  private async returnToManageCardsIOS() {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (await this.manageCardsNavBarIOS.isExisting().catch(() => false)) return
      if (await this.backBtnIOS.isExisting().catch(() => false)) {
        await this.tap(this.backBtnIOS).catch(() => {})
      } else {
        await browser.back().catch(() => {})
      }
      await browser.pause(800)
    }

    await this.manageCardsNavBarIOS.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Did not return to Manage Cards after termination (iOS)',
    })
  }

  private async dismissWalletPickerAndroid() {
    if (!(await this.selectWalletTitleAndroid.isExisting().catch(() => false))) return false

    await browser.back().catch(() => {})
    await browser.waitUntil(
      async () =>
        !(await this.selectWalletTitleAndroid.isExisting().catch(() => false)) &&
        (await this.continueBtnAndroid.isExisting().catch(() => false)),
      {
        timeout: 10000,
        interval: 500,
        timeoutMsg: 'Assign Card form did not return after closing Select Wallet picker',
      },
    )
    return true
  }

  private async selectDefaultWalletIfPickerOpenAndroid() {
    if (!(await this.selectWalletTitleAndroid.isExisting().catch(() => false))) return false

    await this.walletSelectionFirstWalletAndroid.waitForExist({
      timeout: 10000,
      timeoutMsg: 'Wallet picker opened but no wallet row was available',
    })
    await this.tapElementCenterAndroid(this.walletSelectionFirstWalletAndroid)
    await browser.waitUntil(
      async () =>
        !(await this.selectWalletTitleAndroid.isExisting().catch(() => false)) &&
        (
          (await this.continueBtnAndroid.isExisting().catch(() => false)) ||
          (await this.assignCardSubmitBtnAndroid.isExisting().catch(() => false)) ||
          (await this.cardAssignedSuccessAndroid.isExisting().catch(() => false))
        ),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Assign Card flow did not continue after selecting default wallet',
      },
    )
    return true
  }

  private async waitForAssignCardOutcomeAndroid(timeout = 30000) {
    await browser.waitUntil(
      async () =>
        (await this.cardAssignedSuccessAndroid.isExisting().catch(() => false)) ||
        (await this.selectWalletTitleAndroid.isExisting().catch(() => false)) ||
        (await this.assignCardSubmitBtnAndroid.isExisting().catch(() => false)),
      {
        timeout,
        interval: 500,
        timeoutMsg: 'Assign Card did not submit and no next assignment step appeared',
      },
    )
  }

  private async refreshManageCardsListAndroid() {
    await browser.execute('mobile: swipeGesture', {
      left: 100,
      top: 420,
      width: 880,
      height: 900,
      direction: 'down',
      percent: 0.75,
    }).catch(async () => {
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x: 540, y: 720 },
            { type: 'pointerDown', button: 0 },
            { type: 'pointerMove', duration: 500, x: 540, y: 1300 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      await browser.releaseActions().catch(() => {})
    })
    await browser.pause(1000)
  }

  private async refreshManageCardsListIOS() {
    const { width, height } = await browser.getWindowRect()
    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger-ios-manage-cards-refresh',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(width * 0.5), y: Math.round(height * 0.35) },
          { type: 'pointerDown', button: 0 },
          { type: 'pointerMove', duration: 500, x: Math.round(width * 0.5), y: Math.round(height * 0.62) },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ]).catch(async () => {
      await browser.execute('mobile: scroll', { direction: 'down' }).catch(() => {})
    })
    await browser.releaseActions().catch(() => {})
    await browser.pause(1000)
  }

  private async reloadManageCardsScreenAndroid() {
    await browser.back().catch(() => {})
    await browser.pause(1000)

    if (await this.manageCardsTitleAndroid.isExisting().catch(() => false)) return

    if (!(await this.administrationItemAndroid.isExisting().catch(() => false))) {
      await this.openAndroidMoreMenuFromProfile()
      await browser.pause(500)
    }

    await this.administrationItemAndroid.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Administration item not found while reopening Manage Cards',
    })
    await this.tap(this.administrationItemAndroid)
    await this.openManageCards()
  }

  private async reloadManageCardsScreenIOS() {
    if (await this.backBtnIOS.isExisting().catch(() => false)) {
      await this.tap(this.backBtnIOS).catch(() => {})
    } else {
      await browser.back().catch(() => {})
    }
    await browser.pause(1000)

    if (await this.manageCardsNavBarIOS.isExisting().catch(() => false)) return

    if (!(await this.administrationItemIOS.isExisting().catch(() => false))) {
      // App 2.26+ has no More tab; More opens from the Home profile header.
      if (await this.moreTabIOS.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)) await this.tap(this.moreTabIOS)
      else await homeScreenPage.openIOSMoreMenu()
      await browser.pause(500)
    }

    await this.administrationItemIOS.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Administration item not found while reopening Manage Cards from More tab (iOS)',
    })
    await this.tap(this.administrationItemIOS)
    await this.openManageCards()
  }

  private async getOwnVirtualActiveCountAndroid() {
    return (await this.ownVirtualCardsActiveAndroid).length
  }

  private async getOwnVirtualActiveCountIOS() {
    return (await this.ownVirtualCardsActiveIOS).length
  }

  private async cleanupExistingOwnVirtualCardsAndroid() {
    // The card list loads a few seconds after Manage Cards opens; an empty first read missed leftovers.
    await browser.waitUntil(
      async () => (await $$('//android.widget.TextView[starts-with(@text,"Exp:")]').length) > 0,
      { timeout: 12000, interval: 500 },
    ).catch(() => {})
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const cards = await this.existingOwnVirtualCardsAndroid
      if ((await cards.length) === 0) return

      console.warn(`[BusinessCard][cleanup] Found existing own business card for "${BH_SELF_NAME}" on Android — terminating before create`)
      await this.tap(cards[0])
      await browser.waitUntil(
        async () => this.cardDetailsTitleAndroid.isExisting().catch(() => false),
        { timeout: 20000, interval: 500, timeoutMsg: 'Existing own virtual card details did not open on Android' },
      )

      const freezeVisible = await this.freezeBtnAndroid.isExisting().catch(() => false)
      const alreadyFrozen = await this.unfreezeBtnAndroid.isExisting().catch(() => false)
      if (freezeVisible && !alreadyFrozen) {
        await this.tap(this.freezeBtnAndroid)
        await this.unfreezeBtnAndroid.waitForExist({
          timeout: 20000,
          timeoutMsg: 'Existing own virtual card did not freeze during cleanup (Android)',
        })
      }

      await this.terminateCard()
      await this.returnToManageCardsAndroid()
    }

    throw new Error(`Could not clean existing own virtual cards for "${BH_SELF_NAME}" on Android`)
  }

  private async cleanupExistingOwnVirtualCardsIOS() {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const cards = await this.existingOwnVirtualCardsIOS
      if ((await cards.length) === 0) return

      console.warn(`[BusinessCard][cleanup] Found existing own business card for "${BH_SELF_NAME}" on iOS — terminating before create`)
      await this.tap(cards[0])
      await this.cardDetailsTitleIOS.waitForExist({
        timeout: 20000,
        timeoutMsg: 'Existing own virtual card details did not open on iOS',
      })

      const freezeVisible = await this.freezeBtnIOS.isExisting().catch(() => false)
      const alreadyFrozen = await this.unfreezeBtnIOS.isExisting().catch(() => false)
      if (freezeVisible && !alreadyFrozen) {
        await this.tap(this.freezeBtnIOS)
        await this.unfreezeBtnIOS.waitForExist({
          timeout: 20000,
          timeoutMsg: 'Existing own virtual card did not freeze during cleanup (iOS)',
        })
      }

      await this.terminateCard()
      await this.returnToManageCardsIOS()
    }

    throw new Error(`Could not clean existing own virtual cards for "${BH_SELF_NAME}" on iOS`)
  }

  /** Terminates own cards left ACTIVE/FROZEN by earlier failed runs; call on Manage Cards. */
  public async cleanupExistingOwnVirtualCards() {
    if (browser.isAndroid) {
      await this.cleanupExistingOwnVirtualCardsAndroid()
      return
    }

    await this.cleanupExistingOwnVirtualCardsIOS()
  }

  public async ensureSeDeKEAccount() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (browser.isIOS) {
      const chip = this.profilePickerCodeLabelIOS
      if (await chip.isExisting().catch(() => false)) {
        const text = await this.getIOSAccountCodeLabel().catch(() => '')
        if (text.includes(BH_ACCOUNT_CODE)) return
      }
      await this.openIOSSubAccountsSheet()
      await this.seDeKeItemIOS.waitForExist({ timeout: 10000, timeoutMsg: 'SeDeKE account item not found in iOS picker' })
      await this.tap(this.seDeKeItemIOS)
      await this.subAccountsTitleIOS.waitForExist({ reverse: true, timeout: 15000 }).catch(() => {})
      await this.waitForIOSSeDeKEHome()
      return
    }

    await this.switchAndroidAccountByCode(BH_ACCOUNT_CODE, 'Business')
  }

  public async openAdministration() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    if (browser.isIOS) {
      // App 2.26+ has no More tab; More opens from the Home profile header.
      if (await this.moreTabIOS.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)) await this.tap(this.moreTabIOS)
      else await homeScreenPage.openIOSMoreMenu()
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
    await this.cleanupExistingOwnVirtualCards()

    const btn = browser.isIOS ? this.assignCardBtnIOS : this.assignCardBtnAndroid
    await btn.waitForExist({ timeout: 15000, timeoutMsg: 'Assign Card button not found on Manage Cards' })
    if (browser.isAndroid) {
      this.ownVirtualActiveCountBeforeCreateAndroid = await this.getOwnVirtualActiveCountAndroid()
    } else {
      this.ownVirtualActiveCountBeforeCreateIOS = await this.getOwnVirtualActiveCountIOS()
    }
    const cardTypeRow = browser.isIOS ? this.cardTypeRowIOS : this.cardTypeRowAndroid
    if (browser.isIOS) {
      // Manage Cards keeps loading ("Loading…" spinner) after the cleanup; a tap then does nothing.
      await $('-ios predicate string:type == "XCUIElementTypeActivityIndicator" OR label == "Loading…"')
        .waitForExist({ reverse: true, timeout: 30000 }).catch(() => {})
    }
    await this.tap(btn)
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
    await cardTypeRow.waitForExist({ timeout: 10000 })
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
    // iOS: a tap on the row header does not open the picker; tap the "Select User" value.
    const selectUserValue = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label == "Select User" OR name == "person_placeholder")')
    await this.tap(browser.isIOS && await selectUserValue.isExisting().catch(() => false) ? selectUserValue : assigneeRow)
    if (browser.isIOS) await $('~assignBusinessCardUserSelection_screen').waitForExist({ timeout: 10000 }).catch(() => {})

    if (browser.isIOS) {
      // Sheet-scoped row in the new build; older builds have no sheet id, so fall back to the plain row.
      const sheetShown = await this.userSelectionScreenIOS.isExisting().catch(() => false)
      const selfOption = sheetShown ? this.selfUserOptionIOS : this.selfUserOptionLegacyIOS
      await selfOption.waitForExist({
        timeout: 45000, // 2.26: the user list can take ~25 s to load after the sheet opens
        timeoutMsg: `User "${BH_SELF_NAME}" not found in Select User list`,
      })
      // The Assign Card To row and Continue stay in the tree behind the sheet, so only the sheet
      // going away proves the user was picked; a tap while the list is still settling is lost, so retry once.
      for (let attempt = 1; attempt <= 2; attempt++) {
        await this.tap(selfOption)
        await browser.pause(600)
        if (await this.selectUserBtnIOS.isExisting().catch(() => false)) {
          await this.tap(this.selectUserBtnIOS)
        }
        const closed = await this.userSelectionScreenIOS
          .waitForExist({ reverse: true, timeout: 10000 })
          .then(() => true)
          .catch(() => false)
        if (closed) break
        if (attempt === 2) throw new Error('Select User sheet did not close after choosing assignee on iOS')
        console.warn('[BusinessCardTerminate] Select User sheet still open after tapping the user; tapping again')
      }
    } else {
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
        async () => !(await this.userSelectionSheetAndroid.isExisting().catch(() => false)),
        { timeout: 10000, interval: 500, timeoutMsg: 'Select User sheet did not close after choosing assignee' },
      )
    }
    await browser.pause(1000)
  }

  public async tapContinue() {
    const continueBtn = browser.isIOS ? this.continueBtnIOS : this.continueBtnAndroid
    await continueBtn.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Continue button not found on Assign Card form',
    })

    if (browser.isIOS) {
      // New build: once the assignee is chosen, a "Spend From" header cell appears; the wallet value is the
      // next cell (empty with a chevron) and must be filled from businessWalletSelection_screen.
      const spendFromValue = $('//XCUIElementTypeCell[@name="Spend From"]/following-sibling::XCUIElementTypeCell[1]')
      if (await spendFromValue.isExisting().catch(() => false)
        && !(await spendFromValue.$('.//XCUIElementTypeStaticText').isExisting().catch(() => false))) {
        await this.tapElementCenterIOS(spendFromValue)
        const walletSheet = $('~businessWalletSelection_screen')
        if (await walletSheet.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)) {
          const wallet = $('(//*[@name="businessWalletSelection_screen"]//XCUIElementTypeCell[.//XCUIElementTypeStaticText][not(.//XCUIElementTypeStaticText[contains(@label,"Add New")])])[1]')
          // The sheet opens with a progress indicator and only "Add New Wallet"; wait for the wallets to load.
          let loaded = await wallet.waitForExist({ timeout: 20000 }).then(() => true).catch(() => false)
          const closeSheet = async () => {
            await $('~businessWalletSelection_button_close').click().catch(() => {})
            await walletSheet.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
          }
          if (!loaded) {
            // The list sometimes stays on the spinner; reopening the sheet loads it again.
            await closeSheet()
            await this.tapElementCenterIOS(spendFromValue)
            loaded = await walletSheet.waitForExist({ timeout: 10000 }).then(() => wallet.waitForExist({ timeout: 20000 }))
              .then(() => true).catch(() => false)
          }
          if (!loaded) {
            const src = String(await browser.getPageSource().catch(() => ''))
            const texts = [...new Set([...src.matchAll(/ (?:name|label)="([^"]{1,50})"/g)].map((m) => m[1]))]
            console.log(`[BusinessCard] no wallet listed in Select Wallet (iOS), continuing without one as on Android; screen shows: ${texts.slice(-40).join(' | ')}`)
            await closeSheet()
          } else {
            await this.tap(wallet)
            if (await $('~newWallet_button_back').isExisting().catch(() => false)) {
              throw new Error('Spend From opened New Wallet instead of selecting an existing wallet (iOS)')
            }
            await walletSheet.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
          }
        } else {
          console.warn('[BusinessCard] Spend From value tapped but the wallet sheet did not open (iOS)')
        }
      }
      await this.tapElementCenterIOS(continueBtn)

      await browser.waitUntil(
        async () =>
          (await this.cardAssignedSuccessIOS.isExisting().catch(() => false)) ||
          (await this.selectCardTitleIOS.isExisting().catch(() => false)) ||
          (await this.getVirtualCardBtnIOS.isExisting().catch(() => false)),
        {
          timeout: 30000,
          interval: 500,
          timeoutMsg: 'iOS Assign Card did not submit and Select a Card did not open',
        },
      )

      if (await this.getVirtualCardBtnIOS.isExisting().catch(() => false)) {
        await this.tapElementCenterIOS(this.getVirtualCardBtnIOS)
      }

      await this.cardAssignedSuccessIOS.waitForExist({
        timeout: 30000,
        timeoutMsg: '"Card assigned successfully" not shown after completing iOS card design step',
      })
      return
    }

    await this.tapElementCenterAndroid(this.continueBtnAndroid)
    await this.waitForAssignCardOutcomeAndroid()

    if (await this.selectDefaultWalletIfPickerOpenAndroid()) {
      await this.tapElementCenterAndroid(this.continueBtnAndroid)
      await this.waitForAssignCardOutcomeAndroid()
    }

    if (await this.selectWalletTitleAndroid.isExisting().catch(() => false)) {
      throw new Error('Select Wallet picker remained open after selecting default wallet')
    }

    if (await this.assignCardSubmitBtnAndroid.isExisting().catch(() => false)) {
      await this.tapElementCenterAndroid(this.assignCardSubmitBtnAndroid)
      await this.cardAssignedSuccessAndroid.waitForExist({
        timeout: 30000,
        timeoutMsg: '"Card assigned successfully" not shown after tapping Assign Card',
      })
    }

    await this.cardAssignedSuccessAndroid.waitForExist({
      timeout: 30000,
      timeoutMsg: '"Card assigned successfully" not shown after Assign Card flow completed',
    })
  }

  public async verifyCardAssignedSuccess() {
    const successEl = browser.isIOS ? this.cardAssignedSuccessIOS : this.cardAssignedSuccessAndroid
    await successEl.waitForExist({
      timeout: 30000,
      timeoutMsg: '"Card assigned successfully" not shown after virtual card creation',
    })
  }

  public async closeSuccessAndReturnToManageCards() {
    if (browser.isIOS) {
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: tap', {
        x: Math.round(width / 2),
        y: Math.round(height * 0.34),
      })
    } else {
      const backdrop = this.closeSheetBackdropAndroid
      if (await backdrop.isExisting().catch(() => false)) {
        await backdrop.click().catch(async () => {
          await this.tapElementCenterAndroid(backdrop).catch(async () => {
            await browser.execute('mobile: clickGesture', { x: 540, y: 300 })
          })
        })
      } else {
        await browser.execute('mobile: clickGesture', { x: 540, y: 300 })
      }
    }
    await browser.pause(1500)
    await this.openManageCards()
  }

  public async openOwnVirtualCard() {
    // Virtual card starts as PENDING after creation — backend activation can be slow on BS.
    const card = browser.isIOS ? this.ownVirtualCardIOS : this.ownVirtualCardAndroid

    if (browser.isAndroid) {
      await this.openManageCards()
      let refreshAttempts = 0
      await browser.waitUntil(
        async () => {
          const activeCount = await this.getOwnVirtualActiveCountAndroid()
          if (activeCount > this.ownVirtualActiveCountBeforeCreateAndroid) return true

          // PENDING is an expected intermediate backend state; keep polling until ACTIVE.
          await this.ownVirtualCardPendingAndroid.isExisting().catch(() => false)
          refreshAttempts += 1
          if (refreshAttempts % 3 === 0) {
            await this.reloadManageCardsScreenAndroid()
          } else {
            await this.refreshManageCardsListAndroid()
          }
          return false
        },
        {
          timeout: BUSINESS_CARD_ACTIVE_TIMEOUT_MS,
          interval: 5000,
          timeoutMsg: `Active virtual card of "${BH_SELF_NAME}" not found after ${BUSINESS_CARD_ACTIVE_TIMEOUT_MS}ms (still PENDING?)`,
        },
      )
      const activeCards = await this.ownVirtualCardsActiveAndroid
      await this.tap(activeCards[0])
    } else {
      await this.openManageCards()
      let refreshAttempts = 0
      const activated = await browser.waitUntil(
        async () => {
          const activeCount = await this.getOwnVirtualActiveCountIOS()
          if (activeCount > this.ownVirtualActiveCountBeforeCreateIOS) return true

          // PENDING is an expected intermediate state after iOS virtual card creation.
          await this.ownVirtualCardPendingIOS.isExisting().catch(() => false)
          refreshAttempts += 1
          if (refreshAttempts % 3 === 0) {
            await this.reloadManageCardsScreenIOS()
          } else {
            await this.refreshManageCardsListIOS()
          }
          return false
        },
        {
          timeout: BUSINESS_CARD_ACTIVE_TIMEOUT_MS,
          interval: 5000,
          timeoutMsg: `Active virtual card of "${BH_SELF_NAME}" not found after ${BUSINESS_CARD_ACTIVE_TIMEOUT_MS}ms (still PENDING?)`,
        },
      ).catch(() => false)

      if (!activated) {
        const offline = await this.offlineBannerIOS.isExisting().catch(() => false)
        if (offline) {
          throw new Error(`Active virtual card of "${BH_SELF_NAME}" did not appear because iOS app is offline; card is still PENDING`)
        }
        throw new Error(`Active virtual card of "${BH_SELF_NAME}" not found after ${BUSINESS_CARD_ACTIVE_TIMEOUT_MS}ms (still PENDING?)`)
      }
      const activeCards = await this.ownVirtualCardsActiveIOS
      await this.tap(activeCards[0])
    }

    // Wait for Card Details screen to load (title confirmed from page source)
    if (browser.isIOS) {
      await this.cardDetailsTitleIOS.waitForExist({
        timeout: 20000,
        timeoutMsg: 'Card Details screen did not open on iOS',
      })
    } else {
      await browser.waitUntil(
        async () => this.cardDetailsTitleAndroid.isExisting().catch(() => false),
        { timeout: 20000, interval: 500, timeoutMsg: 'Card Details screen did not open on Android' },
      )
    }
  }

  public async freezeCardBeforeTerminate() {
    // Card must be frozen before termination is available
    if (browser.isIOS) {
      await this.freezeBtnIOS.waitForExist({
        timeout: 20000,
        timeoutMsg: 'Freeze button not visible on own virtual card (iOS) — card may still be pending',
      })
      await this.tap(this.freezeBtnIOS)
      await this.unfreezeBtnIOS.waitForExist({
        timeout: 20000,
        timeoutMsg: 'Card did not freeze — Unfreeze button not visible after tapping Freeze (iOS)',
      })
    } else {
      await this.freezeBtnAndroid.waitForExist({
        timeout: 20000,
        timeoutMsg: 'Freeze button not visible on own virtual card (Android) — card may still be pending',
      })
      await this.tap(this.freezeBtnAndroid)
      await this.unfreezeBtnAndroid.waitForExist({
        timeout: 20000,
        timeoutMsg: 'Card did not freeze — Unfreeze button not visible after tapping Freeze (Android)',
      })
    }
  }

  /**
   * Lead TC5971 (iOS 2.26): on a frozen business card (the spec uses the employee card TC5969 freezes), Terminate
   * opens the "Terminate Card" confirmation, and closing it without confirming keeps the card: the sheet goes away,
   * Card Details and its Terminate action stay. The confirm button is never tapped; the spec unfreezes afterwards.
   */
  public async verifyCancelTerminateKeepsCardIOS() {
    let el = (await this.terminateBtnIOS.isExisting().catch(() => false)) ? this.terminateBtnIOS : this.terminateLabelIOS
    if (!(await el.isExisting().catch(() => false))) {
      await browser.execute('mobile: scroll', { direction: 'down' })
      await browser.pause(500)
      el = (await this.terminateBtnIOS.isExisting().catch(() => false)) ? this.terminateBtnIOS : this.terminateLabelIOS
    }
    await el.waitForExist({ timeout: 15000, timeoutMsg: 'TC5971: Terminate action not found on Card Details (iOS)' })
    await this.tap(el)
    await this.terminateCardConfirmIOS.waitForExist({ timeout: 10000, timeoutMsg: 'TC5971: "Terminate Card" confirmation did not open (iOS)' })
    const sheet = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button|Other) [^>]*?name="([^"]{2,70})"/g)]
      .map((m) => m[1]).filter((n) => /terminat|cancel|close|dismiss|keep/i.test(n))
    console.log(`[BusinessCard] TC5971 iOS confirmation: ${[...new Set(sheet)].join(' | ')}`)
    const cancel = $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeOther" OR type == "XCUIElementTypeStaticText") AND (label IN {"Cancel", "Keep Card", "Not now"} OR name == "modal_button_close" OR name ENDSWITH "_button_cancel")')
    let how = ''
    if (await cancel.isExisting().catch(() => false)) {
      how = String(await cancel.getAttribute('name').catch(() => '') || 'cancel')
      await cancel.click()
    } else if (await $('~PopoverDismissRegion').isExisting().catch(() => false)) {
      how = 'PopoverDismissRegion'
      await $('~PopoverDismissRegion').click()
    } else {
      const { width, height } = await browser.getWindowRect()
      how = 'tap above the sheet'
      await browser.execute('mobile: tap', { x: Math.round(width / 2), y: Math.round(height * 0.15) })
    }
    await this.terminateCardConfirmIOS.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: `TC5971: the confirmation stayed open after ${how} (iOS)` })
    await browser.pause(1500)
    const terminated = await this.cardTerminatedSuccessIOS.isExisting().catch(() => false)
    const details = await this.cardDetailsTitleIOS.isExisting().catch(() => false)
    const action = (await this.terminateBtnIOS.isExisting().catch(() => false)) || (await this.terminateLabelIOS.isExisting().catch(() => false))
    const frozen = await this.unfreezeBtnIOS.isExisting().catch(() => false)
    console.log(`[BusinessCard] TC5971 iOS closed by ${how}: terminated=${terminated} details=${details} terminate action=${action} still frozen=${frozen}`)
    if (terminated) throw new Error('TC5971: closing the confirmation terminated the card (iOS)')
    if (!details || !action) throw new Error('TC5971: Card Details with its Terminate action is not back after cancelling (iOS)')
  }

  /**
   * Lead TC5971 (Android 2.28): Terminate on a card opens the "Terminate Card" confirmation; closing it with Back
   * (never its confirm button) keeps the card: no "Card terminated" sheet, and Card Details with Terminate is back.
   */
  public async verifyCancelTerminateKeepsCardAndroid() {
    const action = async () => (await this.terminateBtnAndroid.isExisting().catch(() => false)) || (await this.terminateRowAndroid.isExisting().catch(() => false))
    if (!(await action())) {
      await browser.execute('mobile: scrollGesture', { left: 540, top: 1200, width: 200, height: 600, direction: 'down', percent: 0.8 })
      await browser.pause(500)
    }
    await browser.waitUntil(action, { timeout: 15000, interval: 500, timeoutMsg: 'TC5971: Terminate action not found on Card Details (Android)' })
    const btn = (await this.terminateBtnAndroid.isExisting().catch(() => false)) ? this.terminateBtnAndroid : this.terminateRowAndroid
    await this.tap(btn)
    await this.terminateCardConfirmAndroid.waitForExist({ timeout: 10000, timeoutMsg: 'TC5971: "Terminate Card" confirmation did not open (Android)' })
    const sheet = [...String(await browser.getPageSource().catch(() => '')).matchAll(/(?:text|content-desc)="([^"]{2,90})"/g)].map((m) => m[1])
    console.log(`[BusinessCard] TC5971 Android confirmation: ${[...new Set(sheet)].filter((t) => /terminat|cancel|close|keep|sure/i.test(t)).join(' | ')}`)
    await browser.back()
    await this.terminateCardConfirmAndroid.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC5971: the confirmation stayed open after Back (Android)' })
    await browser.pause(1500)
    const terminated = await this.cardTerminatedSuccessAndroid.isExisting().catch(() => false)
    const back = await action()
    console.log(`[BusinessCard] TC5971 Android closed by Back: terminated=${terminated} terminate action=${back}`)
    if (terminated) throw new Error('TC5971: closing the confirmation terminated the card (Android)')
    if (!back) throw new Error('TC5971: Card Details with its Terminate action is not back after cancelling (Android)')
  }

  public async terminateCard() {
    if (browser.isIOS) {
      // Try the accessibility-id button first, then fall back to static text label
      let found = await this.terminateBtnIOS.isExisting().catch(() => false)
      if (!found) {
        found = await this.terminateLabelIOS.isExisting().catch(() => false)
      }
      if (!found) {
        // Scroll down — Terminate may be below Recent Activity
        await browser.execute('mobile: scroll', { direction: 'down' })
        await browser.pause(500)
      }
      const el = (await this.terminateBtnIOS.isExisting().catch(() => false))
        ? this.terminateBtnIOS
        : this.terminateLabelIOS
      await el.waitForExist({ timeout: 15000, timeoutMsg: 'Terminate action not found on Card Details (iOS)' })
      await this.tap(el)

      // "Terminate Card" confirmation bottom sheet
      await this.terminateCardConfirmIOS.waitForExist({
        timeout: 10000,
        timeoutMsg: '"Terminate Card" confirm button not found (iOS)',
      })
      await this.tap(this.terminateCardConfirmIOS)

      // Wait for "Card terminated" success sheet then close it
      await this.cardTerminatedSuccessIOS.waitForExist({
        timeout: 20000,
        timeoutMsg: '"Card terminated" success not shown (iOS)',
      })
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: tap', {
        x: Math.round(width / 2),
        y: Math.round(height * 0.34),
      })
    } else {
      // Try the content-desc action-row pattern first, then the text-row pattern
      let found =
        (await this.terminateBtnAndroid.isExisting().catch(() => false)) ||
        (await this.terminateRowAndroid.isExisting().catch(() => false))
      if (!found) {
        // Scroll down — Terminate may be below Recent Activity
        await browser.execute('mobile: scrollGesture', {
          left: 540, top: 1200, width: 200, height: 600, direction: 'down', percent: 0.8,
        })
        await browser.pause(500)
      }

      await browser.waitUntil(
        async () =>
          (await this.terminateBtnAndroid.isExisting().catch(() => false)) ||
          (await this.terminateRowAndroid.isExisting().catch(() => false)),
        { timeout: 10000, interval: 500, timeoutMsg: 'Terminate action not found on Card Details (Android)' },
      )

      const btn = (await this.terminateBtnAndroid.isExisting().catch(() => false))
        ? this.terminateBtnAndroid
        : this.terminateRowAndroid
      await this.tap(btn)

      // "Terminate Card" confirmation bottom sheet
      await this.terminateCardConfirmAndroid.waitForExist({
        timeout: 10000,
        timeoutMsg: '"Terminate Card" confirm button not found (Android)',
      })
      await this.tap(this.terminateCardConfirmAndroid)

      // Wait for "Card terminated" success sheet then close it via backdrop
      await this.cardTerminatedSuccessAndroid.waitForExist({
        timeout: 20000,
        timeoutMsg: '"Card terminated" success not shown (Android)',
      })
      const backdrop = this.closeSheetBackdropAndroid
      if (await backdrop.isExisting().catch(() => false)) {
        await this.tap(backdrop)
      } else {
        await browser.execute('mobile: clickGesture', { x: 540, y: 300 })
      }
    }

    await browser.pause(1500)
  }

  public async verifyCardInInactiveTab() {
    // After terminateCard() closes the success sheet we should be back on Manage Cards.
    // If not (e.g. navigated to Card Details), press Back first.
    if (browser.isIOS) {
      const onManageCards = await this.manageCardsNavBarIOS.isExisting().catch(() => false)
      if (!onManageCards) {
        await this.returnToManageCardsIOS()
      }
      if (await this.inactiveTabIOS.isExisting().catch(() => false)) {
        await this.tap(this.inactiveTabIOS)
      }
    } else {
      const onManageCards = await this.manageCardsTitleAndroid.isExisting().catch(() => false)
      if (!onManageCards) {
        await this.returnToManageCardsAndroid()
      }
      await this.inactiveTabAndroid.waitForExist({ timeout: 10000 })
      await this.tap(this.inactiveTabAndroid)
    }

    await browser.pause(1000)

    const card = browser.isIOS ? this.ownVirtualCardInactiveIOS : this.ownVirtualCardInactiveAndroid
    await card.waitForExist({
      timeout: 15000,
      timeoutMsg: `Terminated virtual card of "${BH_SELF_NAME}" not found in Inactive tab`,
    })
  }
}

export default new BusinessCardTerminatePage()
