import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import HomeScreenPage from './HomeScreenPage'

export default class TransactionsPage extends BasePage {

  /* ========================
   * HOME — RECENT ACTIVITY
   * ====================== */

  private get recentActivitySectionIOS() {
    return $('~Recent Activity')
  }

  private get recentActivitySectionAndroid() {
    return $('//*[contains(@text,"Recent Activity") or contains(@content-desc,"Recent Activity") or contains(@text,"Recent Transactions") or contains(@content-desc,"Recent Transactions") or contains(@text,"Pending") or contains(@content-desc,"Pending")]')
  }

  private get showAllBtnIOS() {
    return $('~Show All')
  }

  private get showAllBtnAndroid() {
    // 2.27.0 labels the Recent Activity link "View All".
    return $('//*[contains(@text,"Show All") or contains(@content-desc,"Show All") or contains(@text,"See All") or contains(@content-desc,"See All") or @text="View All" or @content-desc="View All"]')
  }

  /* ========================
   * TRANSACTIONS SCREEN
   * NavBar name="Transactions", StaticText name="Transactions" accessible=true
   * Date group headers: "12 April", "9 January", "23 December 2025" — accessible StaticTexts
   * Filter button: name="filter" accessible=true
   * ====================== */

  private get transactionsHeaderIOS() {
    return $('~Transactions')
  }

  private get transactionsHeaderAndroid() {
    return $('//*[@text="Transactions" or @content-desc="Transactions"]')
  }

  private get filterBtnIOS() {
    return $('~filter')
  }

  private get transactionListAndroid() {
    return $('(//*[@content-desc="Filter"] | //*[@content-desc="filter"] | //*[@text="Filter"])[1]')
  }

  // Date group headers: "12 April" / "23 December 2025" / "Today" / "Yesterday"
  private get dateGroupHeaderIOS() {
    return $(
      '-ios predicate string:name == "Today" OR name == "Yesterday" OR name MATCHES "^[0-9]{1,2} (January|February|March|April|May|June|July|August|September|October|November|December).*"'
    )
  }

  /* ========================
   * PUBLIC FLOW
   * ====================== */

  /**
   * Lead TC5683 (iOS 2.26): an action list picker opens and closes. On a Recent Activity transaction's details, Upload
   * Files opens the list Photo Library / Take Photo / Choose File; a tap outside closes it without choosing. Read-only.
   */
  async verifyUploadFilesActionListIOS() {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()
    const row = $('(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[starts-with(@label,"-€") or starts-with(@label,"+€")]])[1]')
    await row.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: TC5683: Home lists no Recent Activity transaction (iOS)' })
    await this.tap(row)
    const upload = $('-ios predicate string:label == "Upload Files" OR name == "Upload Files"')
    await upload.waitForExist({ timeout: 15000, timeoutMsg: 'TC5683: the transaction details show no Upload Files (iOS)' })
    await this.tap(upload)
    const options = ['Photo Library', 'Take Photo', 'Choose File']
    const option = (label: string) => $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${label}"`)
    await option(options[0]).waitForExist({ timeout: 10000, timeoutMsg: 'TC5683: Upload Files opened no action list (iOS)' })
    const shown: string[] = []
    for (const label of options) if (await option(label).isExisting().catch(() => false)) shown.push(label)
    const dismissRegion = $('~PopoverDismissRegion')
    if (await dismissRegion.isExisting().catch(() => false)) {
      await dismissRegion.click().catch(() => {})
    } else {
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: tap', { x: Math.round(width * 0.5), y: Math.round(height * 0.2) })
    }
    const closed = await option(options[0]).waitForExist({ reverse: true, timeout: 8000 }).then(() => true).catch(() => false)
    const stillOnDetails = await upload.isExisting().catch(() => false)
    console.log(`[Transactions] TC5683 iOS Upload Files list: ${shown.join(' | ')}; closed by a tap outside=${closed}; details still open=${stillOnDetails}`)
    if (shown.length !== options.length) throw new Error(`TC5683: the Upload Files list should offer ${options.join(', ')}, showed ${shown.join(', ')} (iOS)`)
    if (!closed) throw new Error('TC5683: a tap outside did not close the Upload Files list (iOS)')
    if (!stillOnDetails) throw new Error('TC5683: closing the list left the transaction details (iOS)')
    await this.tap($('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]')).catch(() => {})
  }

  async verifyRecentActivityVisible() {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()

    if (browser.isIOS) {
      await browser.waitUntil(
        async () => this.recentActivitySectionIOS.isExisting().catch(() => false),
        { timeout: 20000, interval: 800, timeoutMsg: 'Recent Activity section not found on iOS' }
      )
      return
    }
    await this.recentActivitySectionAndroid.waitForExist({ timeout: 20000 })
  }

  async tapShowAll() {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()

    if (browser.isIOS) {
      await browser.waitUntil(
        async () => {
          if (!(await this.showAllBtnIOS.isExisting().catch(() => false))) return false
          await this.tap(this.showAllBtnIOS).catch(() => {})
          return this.transactionsHeaderIOS.isExisting().catch(() => false)
        },
        { timeout: 25000, interval: 1500, timeoutMsg: 'Show All tap did not navigate to Transactions screen' }
      )
      return
    }
    await this.showAllBtnAndroid.waitForExist({ timeout: 20000 })
    await this.tap(this.showAllBtnAndroid)
  }

  /**
   * Lead TC5737 (iOS 2.26): on the full Transactions screen, the statistics (chart) button in the navigation bar opens
   * Analytics. The bar's buttons are logged; the chart button is found by name, else as the bar's last unnamed button.
   */
  async verifyTransactionsStatisticsOpensAnalyticsIOS() {
    await this.tapShowAll()
    await this.transactionsHeaderIOS.waitForExist({ timeout: 15000 })
    const bar = '//XCUIElementTypeNavigationBar[@name="Transactions"]'
    const buttons = await $$(`${bar}//XCUIElementTypeButton`)
    const seen: string[] = []
    for (const b of buttons) seen.push(`${await b.getAttribute('name').catch(() => '')}/${await b.getAttribute('label').catch(() => '')}`)
    console.log(`[Transactions] TC5737 iOS nav bar buttons: ${seen.join(' | ')}`)
    const named = $(`${bar}//XCUIElementTypeButton[contains(@name,"chart") or contains(@name,"analytics") or contains(@name,"Analytics") or contains(@name,"statistic") or contains(@label,"Analytics")]`)
    const target = (await named.isExisting().catch(() => false)) ? named : $(`(${bar}//XCUIElementTypeButton[not(@name="Back") and not(@name="Home") and not(@name="Cancel")])[last()]`)
    if (!(await target.isExisting().catch(() => false))) throw new Error(`TEST_PRECONDITION: TC5737: the Transactions bar has no statistics button (iOS): ${seen.join(' | ')}`)
    await this.tap(target)
    const analytics = $('-ios predicate string:(type == "XCUIElementTypeNavigationBar" AND (name CONTAINS[c] "Analytics" OR name CONTAINS[c] "Spend")) OR (type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "Analytics" OR label == "Spend Analytics" OR label BEGINSWITH "Spent"))')
    const opened = await analytics.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|NavigationBar|Button) [^>]*?(?:label|name)="([^"]{2,60})"/g)].map((m) => m[1])
    console.log(`[Transactions] TC5737 iOS after the statistics button: ${[...new Set(texts)].slice(0, 20).join(' | ')}`)
    if (!opened) throw new Error('TC5737: the statistics button on Transactions did not open Analytics (iOS)')
  }

  /**
   * Lead TC5737 (Android 2.28): on the full Transactions screen, the statistics (chart) button in the header opens
   * Analytics (analytics_screen). The header's clickable icons are logged; the button is found by id or label, else as
   * the header icon left of Filter.
   */
  async verifyTransactionsStatisticsOpensAnalyticsAndroid() {
    await this.openTransactionsFromHomeAndroid()
    const icons = await $$('//*[@clickable="true" and (@content-desc!="" or contains(@resource-id,"_button_"))]')
    const seen: string[] = []
    for (const icon of icons) {
      const { y } = await icon.getLocation().catch(() => ({ y: 9999 }))
      if (y < 420) seen.push(`${await icon.getAttribute('content-desc').catch(() => '')}#${String(await icon.getAttribute('resource-id').catch(() => '')).split('/').pop()}`)
    }
    console.log(`[Transactions] TC5737 Android header icons: ${seen.join(' | ')}`)
    const named = $('//*[contains(@resource-id,"nalytics") or contains(@resource-id,"tatistic") or contains(@resource-id,"chart") or @content-desc="Analytics" or @content-desc="Spend Analytics" or @content-desc="Statistics" or @content-desc="Chart"]')
    if (await named.isExisting().catch(() => false)) {
      await this.tap(named)
    } else {
      const left = $('//*[@content-desc="Filter"]/preceding-sibling::*[@clickable="true"][1] | //*[@content-desc="Filter"]/parent::*/preceding-sibling::*[@clickable="true"][1]')
      if (!(await left.isExisting().catch(() => false))) throw new Error(`TEST_PRECONDITION: TC5737: the Transactions header has no statistics button (Android): ${seen.join(' | ')}`)
      await this.tap(left)
    }
    const opened = await $('//*[contains(@resource-id,"analytics_screen") or @text="Analytics" or @text="Spend Analytics"]').waitForExist({ timeout: 15000 }).then(() => true).catch(() => false)
    const texts = await this.screenTextsAndroid()
    console.log(`[Transactions] TC5737 Android after the statistics button: ${[...new Set(texts)].slice(0, 20).join(' | ')}`)
    if (!opened) throw new Error('TC5737: the statistics button on Transactions did not open Analytics (Android)')
    const back = $('//*[contains(@resource-id,"analytics_button_back")]')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    else await browser.back()
  }

  async verifyTransactionsScreen() {
    if (browser.isIOS) {
      await this.transactionsHeaderIOS.waitForExist({ timeout: 15000 })
      return
    }
    // The list screen title changed across builds; accept it once Home has gone and the list chrome shows.
    await browser.waitUntil(async () => {
      if (await this.transactionsHeaderAndroid.isExisting().catch(() => false)) return true
      const homeShown = await $('//*[contains(@resource-id,"home_screen")]').isDisplayed().catch(() => false)
      if (homeShown) return false
      return await $('(//*[@text="Activity" or @text="Recent Activity" or @text="All Transactions" or @content-desc="Filter" or @content-desc="filter" or @text="Filter"])[1]').isExisting().catch(() => false)
    }, { timeout: 15000, interval: 500, timeoutMsg: 'View All did not open the transactions list (Android)' })
  }

  async verifyTransactionListDisplayed() {
    if (browser.isIOS) {
      // filter button appears once the list has loaded
      await this.filterBtnIOS.waitForExist({ timeout: 15000 })
      return
    }
    await this.transactionListAndroid.waitForExist({ timeout: 15000 })
  }

  async verifyTransactionsGroupedByDate() {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () => this.dateGroupHeaderIOS.isExisting().catch(() => false),
        { timeout: 15000, interval: 500, timeoutMsg: 'No date group headers found on Transactions screen (iOS)' }
      )
      return
    }
    const source = await browser.getPageSource().catch(() => '')
    const hasDateGroup = /January|February|March|April|May|June|July|August|September|October|November|December/.test(source)
    if (!hasDateGroup) throw new Error('verifyTransactionsGroupedByDate: no date group headers found on Android')

  }

  async verifyNoErrors() {
    const source = await browser.getPageSource().catch(() => '')
    if (/error|Something went wrong|failed to load/i.test(source)) {
      throw new Error('verifyNoErrors: error message detected on Transactions screen')
    }
  }

  /**
   * TC3334: the personal note on a transaction takes a 1000+ character text without a limit.
   * The note is never saved: the edit is left with Back.
   */
  /** TC3334 on iOS: the transaction details "Add personal note" field accepts 1000+ characters (nothing is saved). */
  async verifyPersonalNoteHasNoLimitIOS() {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()
    const row = $('(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="To" or starts-with(@label,"Deposit") or starts-with(@label,"From") or starts-with(@label,"To ")]])[1]')
    await row.waitForExist({ timeout: 20000, timeoutMsg: 'No transaction on Home Recent Activity (iOS)' })
    await this.tap(row)
    const input = $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeTextView"} AND (placeholderValue == "Add personal note" OR value == "Add personal note" OR name CONTAINS[c] "personalNote")')
    await input.waitForExist({ timeout: 15000, timeoutMsg: 'Transaction details did not open (no personal note field)' })
    if (!(await input.isDisplayed().catch(() => false))) {
      await browser.execute('mobile: scroll', { predicateString: 'placeholderValue == "Add personal note"', toVisible: true }).catch(async () => {
        await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
      })
    }
    const block = 'Long note text for limit check. '
    const text = block.repeat(Math.ceil(1100 / block.length)).slice(0, 1100).trim()
    // The selector matches the placeholder, which changes once text is typed; keep the element itself.
    const field = await input.getElement()
    await field.click()
    await field.setValue(text)
    await browser.pause(800)
    // The SwiftUI field is re-rendered while typing, so the element's value can read back empty; read the typed
    // text from the page source instead (the TextField whose value starts with the typed block).
    let typed = String(await field.getAttribute('value').catch(() => '') || '')
    if (!typed.startsWith(block.trim().slice(0, 10))) {
      // A fresh lookup by the typed text returns the full value; the page source truncates values at 512 chars.
      typed = String(await $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeTextView"} AND value BEGINSWITH "Long note text"')
        .getAttribute('value').catch(() => '') || '')
    }
    if (!typed.startsWith(block.trim().slice(0, 10))) {
      const src = String(await browser.getPageSource().catch(() => ''))
      const m = src.match(/<XCUIElementType(?:TextField|TextView)[^>]* value="(Long note text[^"]*)"/)
      typed = m ? m[1].replace(/&amp;/g, '&').replace(/&#10;/g, '\n') : typed
    }
    console.log(`[Transactions] personal note accepted ${typed.length} of ${text.length} characters (iOS)`)
    if (typed.length < 1000) throw new Error(`TC3334: the personal note stopped at ${typed.length} characters; it should accept 1000+`)
    // Leave nothing behind: clear the field before going back.
    // Clear through a fresh lookup (the typed text), so no note is left behind even if the element went stale.
    const typedField = $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeTextView"} AND value BEGINSWITH "Long note text"')
    if (await typedField.isExisting().catch(() => false)) await typedField.clearValue().catch(() => {})
    else await field.clearValue().catch(() => {})
    await browser.hideKeyboard().catch(() => {})
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Transactions", "Home", "Back"}')
    if (await back.isExisting().catch(() => false)) await this.tap(back).catch(() => {})
    const discard = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Discard", "Cancel", "Don\'t Save"}')
    if (await discard.waitForExist({ timeout: 2000 }).then(() => true).catch(() => false)) await this.tap(discard).catch(() => {})
  }

  /**
   * Lead TC5446 (iOS 2.26): an empty personal note cannot be saved. iOS keeps the note's save button (the unlabelled
   * 22x22 button at the end of the "Add personal note" row) enabled at all times, so the check is behavioural: tapping
   * it with an empty note saves nothing (no confirmation, the field keeps its placeholder) and the note is still empty
   * after leaving and reopening the transaction. Nothing is typed, so no note can be saved.
   */
  async verifyEmptyPersonalNoteCannotBeSavedIOS(title: string) {
    await this.tapShowAll()
    await this.verifyTransactionsScreen()
    await this.openTransactionDetailsIOS(title)
    const emptyField = $('-ios predicate string:type == "XCUIElementTypeTextField" AND placeholderValue == "Add personal note" AND (value == "Add personal note" OR value == "" OR value == nil)')
    if (!(await emptyField.isExisting().catch(() => false))) await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
    await emptyField.waitForExist({ timeout: 15000, timeoutMsg: 'TC5446: no empty personal note field (Add personal note) on the details (iOS); the transaction may already have a note' })
    const save = $('//XCUIElementTypeCell[.//XCUIElementTypeTextField[@placeholderValue="Add personal note"]]/XCUIElementTypeButton')
    await save.waitForExist({ timeout: 5000, timeoutMsg: 'TC5446: the personal note row has no save button (iOS)' })
    await this.tap(save)
    await browser.pause(2500)
    const confirmation = $('-ios predicate string:label CONTAINS[c] "saved" OR label CONTAINS[c] "updated" OR label CONTAINS[c] "note added"')
    const confirmed = await confirmation.isExisting().catch(() => false)
    const stillEmpty = await emptyField.isExisting().catch(() => false)
    console.log(`[Transactions] TC5446 iOS save tapped on an empty note: confirmation=${confirmed}, field still empty=${stillEmpty}`)
    if (confirmed) throw new Error(`TC5446: tapping save on an empty note showed "${await confirmation.getAttribute('label').catch(() => '')}" (iOS)`)
    if (!stillEmpty) throw new Error('TC5446: after tapping save on an empty note the field no longer shows the empty placeholder (iOS)')
    await this.backToTransactionsListIOS()
    await this.openTransactionDetailsIOS(title)
    if (!(await emptyField.isExisting().catch(() => false))) await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
    const reopenedEmpty = await emptyField.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
    console.log(`[Transactions] TC5446 iOS reopened details: note still empty=${reopenedEmpty}`)
    await this.backToTransactionsListIOS().catch(() => {})
    if (!reopenedEmpty) throw new Error('TC5446: after reopening the transaction the personal note is no longer empty (iOS)')
  }

  /**
   * Lead TC5446 (Android 2.28): an empty personal note cannot be saved. On the details of a transaction without a
   * note, the note field (an EditText with the "Add personal note" placeholder) carries a trailing save button: it is
   * disabled while the note is empty, enabled after typing a character, and disabled again once it is deleted.
   * Never saves; leaves with Back (discarding).
   */
  async verifyEmptyPersonalNoteCannotBeSavedAndroid(title: string) {
    await this.tapShowAll()
    await this.verifyTransactionsScreen()
    await this.openTransactionDetailsAndroid(title)
    const placeholder = $('//android.widget.EditText[.//*[@text="Add personal note"]]')
    for (let i = 0; i < 3 && !(await placeholder.isDisplayed().catch(() => false)); i++) {
      await browser.execute('mobile: scrollGesture', { left: 100, top: 600, width: 800, height: 1200, direction: 'down', percent: 0.6 }).catch(() => {})
    }
    await placeholder.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5446: no empty personal note field (Add personal note) on the details; the transaction may already have a note' })
    // After typing, the placeholder is gone, so keep the field by its position.
    const bounds = String(await placeholder.getAttribute('bounds'))
    const input = $(`//android.widget.EditText[@bounds="${bounds}"]`)
    const save = $(`(//android.widget.EditText[@bounds="${bounds}"]//android.widget.Button | //android.widget.EditText[@bounds="${bounds}"]/following-sibling::android.widget.Button)[1]`)
    await save.waitForExist({ timeout: 5000, timeoutMsg: 'TC5446: the personal note field has no save button' })
    const enabled = async () => String(await save.getAttribute('enabled')) === 'true'
    const emptyAtStart = await enabled()
    await this.tap(input)
    await browser.keys(['x'])
    await browser.pause(600)
    const withChar = await enabled()
    const typed = String(await input.getText())
    await browser.keys(['Backspace'])
    await browser.pause(600)
    const afterDelete = await enabled()
    const left = String(await input.getText())
    console.log(`[Transactions] TC5446 save enabled: empty=${emptyAtStart}, with "${typed}"=${withChar}, after deleting ("${left}")=${afterDelete}`)
    await browser.hideKeyboard().catch(() => {})
    for (let i = 0; i < 3 && await this.detailsBackAndroid.isExisting().catch(() => false); i += 1) {
      await browser.back()
      await browser.pause(1200)
      const discard = $('//*[@resource-id="android:id/button2" or @text="Discard" or @text="DISCARD" or @text="Cancel" or @text="CANCEL"]')
      if (await discard.isDisplayed().catch(() => false)) await this.tap(discard)
    }
    if (!withChar) throw new Error('TC5446: the note save button stayed disabled after typing a character, so it is not the save control')
    if (emptyAtStart) throw new Error('TC5446: the note save button is enabled while the note is empty')
    if (afterDelete) throw new Error('TC5446: after deleting the note text the save button is still enabled')
  }

  /** Opens the first dated Recent Activity row from Home (Android 2.28) and waits for its personal note field. */
  async openFirstRecentTransactionAndroid() {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()
    const row = $('(//*[@text="Recent Activity"]/following::android.widget.TextView[contains(@text,", ") and contains(@text,":")]/ancestor-or-self::*[@clickable="true"][1])[1]')
    await row.waitForDisplayed({ timeout: 20000, timeoutMsg: 'No transaction on Home Recent Activity' })
    await this.tap(row)
    await $('//android.widget.EditText[.//*[@text="Add personal note"]]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Transaction details did not open' })
  }

  /** iOS 2.26: opens the first Home Recent Activity row (same row as the TC3334 note check). */
  async openFirstRecentTransactionIOS(nth = 1) {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()
    const row = $('(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="To" or starts-with(@label,"Deposit") or starts-with(@label,"From") or starts-with(@label,"To ")]])[' + nth + ']')
    await row.waitForExist({ timeout: 20000, timeoutMsg: `No transaction ${nth} in Home Recent Activity (iOS)` })
    await this.tap(row)
    const input = $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeTextView"} AND (placeholderValue == "Add personal note" OR value == "Add personal note" OR name CONTAINS[c] "personalNote")')
    await input.waitForExist({ timeout: 15000, timeoutMsg: 'Transaction details did not open (iOS)' })
  }

  /** Lead TC5749 / TC5747 (iOS 2.26): payment details have no "Save beneficiary"; Support opens Support with Chat, FAQ and Call Us. */
  async verifyDetailsHelpAndNoSaveBeneficiaryIOS() {
    const texts = async () => [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?(?:label|name)="([^"]*)"/g)].map((m) => m[1])
    const before = await texts()
    console.log(`[TC5747] iOS details: ${before.slice(0, 40).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    const save = before.find((t) => /save (as )?beneficiary|add to beneficiaries/i.test(t))
    if (save) throw new Error(`TC5749: transaction details show "${save}" (iOS)`)
    const help = $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText", "XCUIElementTypeCell"} AND (label IN {"Support", "Help", "Get Help"} OR name CONTAINS[c] "support" OR name CONTAINS[c] "help")')
    if (!(await help.isExisting().catch(() => false))) {
      await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
      await browser.pause(1000)
    }
    await help.waitForExist({ timeout: 10000, timeoutMsg: 'TC5747: transaction details have no Support/Help action (iOS)' })
    await help.click()
    const greeting = $('-ios predicate string:label CONTAINS[c] "how can we help"')
    await greeting.waitForExist({ timeout: 15000, timeoutMsg: 'TC5747: the Support action did not open Support (iOS)' })
    for (const option of ['Chat', 'FAQ', 'Call Us']) {
      await $(`-ios predicate string:label == "${option}" OR name == "${option}" OR label BEGINSWITH "${option}"`).waitForExist({ timeout: 10000, timeoutMsg: `TC5747: Support from transaction details has no ${option} (iOS)` })
    }
    console.log(`[TC5747] iOS ${await greeting.getAttribute('label')}`)
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"close", "Close", "Back", "Cancel"} OR name IN {"close", "Back"})')
    if (await close.isExisting().catch(() => false)) await close.click()
    else {
      const { width, height } = await browser.getWindowSize()
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.3), toX: Math.round(width / 2), toY: Math.round(height * 0.95), duration: 0.2 })
    }
    await browser.pause(1500)
    if (await greeting.isDisplayed().catch(() => false)) throw new Error('TC5747: Support could not be closed (iOS)')
  }

  /**
   * Lead TC5749 / TC5747 (Android 2.28): an outgoing payment's details offer no "Save beneficiary" button, and the
   * Support action opens the Support sheet (greeting with Chat, FAQ and Call Us). Leaves the sheet with Back.
   */
  async verifyDetailsHelpAndNoSaveBeneficiaryAndroid() {
    const details = $('//android.widget.EditText[.//*[@text="Add personal note"]]')
    await details.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: transaction details are not open' })
    const save = $('//*[contains(@text,"Save beneficiary") or contains(@text,"Save Beneficiary") or contains(@text,"Save as beneficiary") or contains(@text,"Add to beneficiaries") or contains(@content-desc,"Save beneficiary")]')
    if (await save.isExisting().catch(() => false)) throw new Error(`TC5749: transaction details show "${await save.getText().catch(() => 'Save beneficiary')}"`)
    const help = $('(//*[@text="Support" or @content-desc="Support" or @text="Help" or @content-desc="Help"])[1]')
    await help.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC5747: transaction details have no Support/Help action' })
    await this.tap(help)
    const greeting = $('//*[contains(@text,"how can we help you")]')
    await greeting.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5747: the Support action did not open Support' })
    for (const option of ['Chat', 'FAQ', 'Call Us']) {
      await $(`//*[@text="${option}" or @content-desc="${option}"]`).waitForDisplayed({ timeout: 10000, timeoutMsg: `TC5747: Support from transaction details has no ${option}` })
    }
    console.log(`[TC5747] ${await greeting.getText()}`)
    await browser.back()
    await browser.pause(1500)
    if (await greeting.isDisplayed().catch(() => false)) throw new Error('TC5747: Back did not close Support')
  }

  /**
   * TC3333 (Android 2.28): offline, tapping the personal note leaves edit mode at once, so nothing can be typed.
   * The caller switches the network off; any typed text is discarded with Back, never saved.
   */
  async verifyPersonalNoteNotEditableOfflineAndroid() {
    const note = $('//android.widget.EditText[.//*[@text="Add personal note"]]')
    await note.waitForDisplayed({ timeout: 10000 })
    const before = await note.getText().catch(() => '')
    await note.click()
    await browser.pause(1500)
    await note.addValue('Q').catch(() => {})
    await browser.pause(800)
    const after = await note.getText().catch(() => '')
    await browser.hideKeyboard().catch(() => {})
    for (let i = 0; i < 3 && !(await $('//*[contains(@resource-id,"home_screen")]').isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
      const discard = $('//*[@resource-id="android:id/button2" or @text="Discard" or @text="DISCARD" or @text="Cancel" or @text="CANCEL" or @text="OK"]')
      if (await discard.isDisplayed().catch(() => false)) await this.tap(discard)
    }
    if (after !== before && after.includes('Q')) throw new Error(`TC3333: the personal note accepted typing offline ("${after.slice(0, 40)}")`)
  }

  async verifyPersonalNoteHasNoLimitAndroid() {
    await HomeScreenPage.ensureHomeBeforeSectionLookup()
    // 2.28 rows show the payee name and a "7 Dec 2026, 10:03" date, without a "To "/"From " prefix: take the first
    // dated row under Recent Activity (not the Pending section above it).
    const row = $('(//*[@text="Recent Activity"]/following::android.widget.TextView[contains(@text,", ") and contains(@text,":")]/ancestor-or-self::*[@clickable="true"][1] | //*[starts-with(@text,"Deposit by Card") or starts-with(@text,"To ") or starts-with(@text,"From ")]/ancestor-or-self::*[@clickable="true"][1])[1]')
    await row.waitForDisplayed({ timeout: 20000, timeoutMsg: 'No transaction on Home Recent Activity' })
    await this.tap(row)
    // 2.28: the note is an EditText without an id whose placeholder child reads "Add personal note".
    const note228 = '//android.widget.EditText[.//*[@text="Add personal note"]]'
    const details = $(`//*[contains(@resource-id,"transactionDetails_input_personalNote") or contains(@resource-id,"transactionDetails_button_personalNoteEdit")] | ${note228}`)
    await details.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Transaction details did not open' })
    const edit = $('//*[contains(@resource-id,"transactionDetails_button_personalNoteEdit")]')
    if (await edit.isDisplayed().catch(() => false)) await this.tap(edit)
    const input = $(`(//*[contains(@resource-id,"transactionDetails_input_personalNote")]//android.widget.EditText | //*[contains(@resource-id,"transactionDetails_input_personalNote")] | ${note228})[1]`)
    await input.waitForDisplayed({ timeout: 10000 })
    const block = 'Long note text for limit check. '
    const text = block.repeat(Math.ceil(1100 / block.length)).slice(0, 1100).trim()
    await this.tap(input)
    await input.setValue(text)
    await browser.pause(800)
    const typed = await input.getText()
    console.log(`[Transactions] personal note accepted ${typed.length} of ${text.length} characters`)
    if (typed.length < 1000) throw new Error(`TC3334: the personal note stopped at ${typed.length} characters; it should accept 1000+`)
    await browser.hideKeyboard().catch(() => {})
    for (let i = 0; i < 3 && !(await $('//*[contains(@resource-id,"home_screen")]').isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1200)
      const discard = $('//*[@resource-id="android:id/button2" or @text="Discard" or @text="DISCARD" or @text="Cancel" or @text="CANCEL"]')
      if (await discard.isDisplayed().catch(() => false)) await this.tap(discard)
    }
  }

  /* ========================
   * WALLET FILTER (Android 2.27.0)
   * Filter opens "Select Wallet" with "All Accounts" and one row per wallet, named by currency.
   * ====================== */

  private async openTransactionsFromHomeAndroid() {
    await this.tapShowAll()
    await this.verifyTransactionsScreen()
    await $('//*[@content-desc="Filter"]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Transactions has no Filter button' })
  }

  private async leaveTransactionsToHomeAndroid() {
    for (let i = 0; i < 3 && !(await $('//*[contains(@resource-id,"home_screen")]').isDisplayed().catch(() => false)); i += 1) {
      const back = $('//*[@content-desc="Back"]')
      if (await back.isDisplayed().catch(() => false)) await this.tap(back)
      else await browser.back()
      await browser.pause(1200)
    }
  }

  private async selectWalletFilterAndroid(walletName: string) {
    await this.tap($('//*[@content-desc="Filter"]'))
    // 2.27 titles the sheet "Select Wallet"; 2.28 may use "Select wallet" or "Wallets", with an All Accounts row.
    const sheet = $('//*[@text="Select Wallet" or @text="Select wallet" or @text="Wallets" or @text="All Accounts"]')
    if (!await sheet.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)) {
      const shown = [...String(await browser.getPageSource()).matchAll(/(?:text|content-desc)="([^"]{1,60})"/g)].map((m) => m[1]).slice(0, 40).join(' | ')
      throw new Error(`Filter did not open Select Wallet; screen: ${shown}`)
    }
    await this.tap($(`//*[@text="${walletName}"]`))
    await sheet.waitForDisplayed({ reverse: true, timeout: 10000 })
    await browser.pause(2500)
  }

  /** Signed amounts in the visible list, e.g. "- $11.00", "+ USD16.00". */
  private async visibleAmountsAndroid() {
    const texts = await $$('//android.widget.TextView').map((el) => el.getText().catch(() => ''))
    return texts.filter((t) => /^[+-] /.test(t))
  }

  private async assertOnlyUsdAndroid(tc: string, when: string) {
    const amounts = await this.visibleAmountsAndroid()
    // An exchange from EUR shows its EUR leg as "- EUR13.33"; a EUR wallet transaction shows the euro sign.
    const euro = amounts.filter((a) => a.includes('\u20ac'))
    if (!amounts.some((a) => a.includes('$'))) throw new Error(`${tc}: ${when}, the list shows no USD amount (${amounts.join(', ')})`)
    if (euro.length) throw new Error(`${tc}: ${when}, the USD filter still lists EUR wallet transactions: ${euro.join(', ')}`)
  }

  /**
   * TC3327: choosing the US Dollar wallet in Filter lists only that wallet's transactions, and the choice is
   * still applied after leaving Transactions and opening it again. The filter is reset to All Accounts after.
   */
  /* ---------- iOS wallet filter (new build: Transactions › filter › "Select wallet" sheet) ---------- */

  private async selectWalletFilterIOS(wallet: string) {
    await this.tap(this.filterBtnIOS, 10000)
    await $('//XCUIElementTypeNavigationBar[@name="Select wallet"]').waitForExist({ timeout: 10000, timeoutMsg: '"Select wallet" sheet did not open (iOS)' })
    await this.tap($(`//XCUIElementTypeStaticText[@name="${wallet}" or @label="${wallet}"]`), 10000)
    await $('//XCUIElementTypeNavigationBar[@name="Select wallet"]').waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    await browser.pause(1500)
  }

  private async visibleAmountsIOS() {
    const labels = await $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND visible == 1 AND label MATCHES "^[-+]?[^0-9 ]{0,3}[0-9][0-9,]*[.,][0-9]{2}.*$"')
      .map((el) => el.getAttribute('label').catch(() => ''))
    return labels.map(String).filter((t) => /[€$£]|[A-Z]{1,3}\$|CHF|zł|kr/.test(t))
  }

  private async assertOnlyUsdIOS(tc: string, when: string) {
    const amounts = await this.visibleAmountsIOS()
    if (!amounts.some((a) => a.includes('$'))) throw new Error(`${tc}: ${when}, the list shows no USD amount (${amounts.join(', ')})`)
    // Judge per row: an exchange into USD shows its EUR leg in euro ("-€13.33") and belongs to the USD wallet; only a
    // row with euro amounts, no dollar amount and no exchange wording is a EUR wallet transaction.
    const rows = await $$('//XCUIElementTypeCell[.//XCUIElementTypeStaticText]').map(async (cell) =>
      (await cell.$$('.//XCUIElementTypeStaticText').map((t) => t.getAttribute('label').catch(() => ''))).map(String))
    const euroOnly = rows.filter((labels) => labels.some((l) => l.includes('\u20ac') && /[0-9]/.test(l))
      && !labels.some((l) => l.includes('$')) && !labels.some((l) => /exchang/i.test(l)))
    if (euroOnly.length) throw new Error(`${tc}: ${when}, the USD filter still lists EUR wallet transactions: ${euroOnly.map((r) => r.join(' ')).join(' | ')}`)
  }

  private async leaveTransactionsToHomeIOS() {
    const back = $('//XCUIElementTypeNavigationBar[@name="Transactions"]//XCUIElementTypeButton[@name="Home" or @label="Home"]')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    await this.showAllBtnIOS.waitForExist({ timeout: 15000 })
  }

  /**
   * Lead TC5735 (iOS 2.26): the wallet filter shows one wallet or All Accounts. US Dollar lists only USD wallet rows;
   * All Accounts brings euro rows back. Whether the filter survives leaving Transactions is only logged: on iOS 2.26
   * it resets (seen 2026-12-13), and the lead case does not ask for it. Read-only.
   */
  async verifyWalletFilterAllOrSingleIOS() {
    await this.tapShowAll()
    await this.transactionsHeaderIOS.waitForExist({ timeout: 15000 })
    try {
      await this.selectWalletFilterIOS('US Dollar')
      await this.assertOnlyUsdIOS('TC5735', 'after choosing US Dollar')
      console.log(`[Transactions] TC5735 US Dollar: ${(await this.visibleAmountsIOS()).slice(0, 6).join(', ')}`)
      await this.selectWalletFilterIOS('All Accounts')
      const euro = await browser.waitUntil(
        async () => (await this.visibleAmountsIOS()).some((a) => a.includes('€')),
        { timeout: 15000, interval: 1000 },
      ).catch(() => false)
      const all = await this.visibleAmountsIOS()
      console.log(`[Transactions] TC5735 All Accounts: ${all.slice(0, 6).join(', ')}`)
      if (!euro) throw new Error(`TC5735: All Accounts should list the euro wallet rows again (iOS); shown: ${all.join(', ')}`)
      await this.selectWalletFilterIOS('US Dollar')
      await this.leaveTransactionsToHomeIOS()
      await this.tapShowAll()
      await this.transactionsHeaderIOS.waitForExist({ timeout: 15000 })
      await browser.pause(3000)
      const kept = await this.assertOnlyUsdIOS('TC5735', 'after reopening').then(() => true).catch(() => false)
      console.log(`[Transactions] TC5735 note: US Dollar filter kept after leaving and reopening Transactions=${kept}`)
    } finally {
      await this.selectWalletFilterIOS('All Accounts').catch(() => {})
      await this.leaveTransactionsToHomeIOS().catch(() => {})
    }
  }

  /** TC3327 on iOS: the US Dollar wallet filter lists only USD transactions and is kept after reopening. */
  async verifyWalletFilterPersistsIOS() {
    await this.tapShowAll()
    await this.transactionsHeaderIOS.waitForExist({ timeout: 15000 })
    try {
      await this.selectWalletFilterIOS('US Dollar')
      await this.assertOnlyUsdIOS('TC3327', 'after choosing US Dollar')
      await this.leaveTransactionsToHomeIOS()
      await this.tapShowAll()
      await this.transactionsHeaderIOS.waitForExist({ timeout: 15000 })
      // The reopened list can first render the cached unfiltered rows; give the kept filter time to apply,
      // then judge once more so a real reset still fails with the rows it shows.
      const applied = await browser.waitUntil(
        async () => this.assertOnlyUsdIOS('TC3327', 'after reopening').then(() => true).catch(() => false),
        { timeout: 15000, interval: 1500 },
      ).catch(() => false)
      if (!applied) console.log('[Transactions] TC3327 iOS: the USD filter was not applied within 15s of reopening')
      await this.assertOnlyUsdIOS('TC3327', 'after leaving and reopening Transactions')
    } finally {
      await this.selectWalletFilterIOS('All Accounts').catch(() => {})
      await this.leaveTransactionsToHomeIOS().catch(() => {})
    }
  }

  async verifyWalletFilterPersistsAndroid() {
    await this.openTransactionsFromHomeAndroid()
    try {
      await this.selectWalletFilterAndroid('US Dollar')
      await this.assertOnlyUsdAndroid('TC3327', 'after choosing US Dollar')
      await this.leaveTransactionsToHomeAndroid()
      await this.openTransactionsFromHomeAndroid()
      await this.assertOnlyUsdAndroid('TC3327', 'after leaving and reopening Transactions')
    } finally {
      await this.selectWalletFilterAndroid('All Accounts').catch(() => {})
      await this.leaveTransactionsToHomeAndroid().catch(() => {})
    }
  }
  /**
   * PAY-055 [TC3326] (Android): a multi-word search must match every word, in any order. Takes two distinct
   * words from a row title in the account's own list (fixtures change), so it needs no fixed transaction.
   */
  async verifyMultiWordSearchAndroid() {
    await this.openTransactionsFromHomeAndroid()
    try {
      const rows = await $$('//android.widget.TextView[starts-with(@text,"To ") or starts-with(@text,"From ")]')
      let words: string[] = []
      let title = ''
      for (const row of rows) {
        const text = String(await row.getText().catch(() => ''))
        const parts = text.replace(/^(To|From)\s+/, '').split(/\s+/).filter((w) => /^[A-Za-z]{3,}$/.test(w))
        const distinct = [...new Set(parts.map((w) => w.toLowerCase()))]
        if (distinct.length >= 2) { words = distinct.slice(0, 2); title = text; break }
      }
      if (words.length < 2) throw new Error('TC3326: no transaction title with two distinct words in the list (Android)')
      console.log(`[Transactions] TC3326 searching "${title}" with ${JSON.stringify(words)}`)
      const titleRow = $(`//android.widget.TextView[@text="${title}"]`)
      for (const query of [`${words[0]} ${words[1]}`, `${words[1]} ${words[0]}`]) {
        await this.searchTransactionsAndroid(query)
        if (!(await titleRow.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false))) {
          const shown = await this.visibleTransactionTitlesAndroid()
          throw new Error(`TC3326: "${query}" did not return "${title}" (Android); shown: ${shown || 'nothing'}`)
        }
        console.log(`[Transactions] TC3326 "${query}" returned "${title}"`)
      }
      const missing = `${words[0]} zzqx`
      await this.searchTransactionsAndroid(missing)
      await browser.waitUntil(async () =>
        (await $('//*[@text="No results found"]').isDisplayed().catch(() => false)) ||
        !(await titleRow.isDisplayed().catch(() => false)),
      { timeout: 10000, interval: 500, timeoutMsg: `TC3326: "${missing}" still returned "${title}": the search is not AND (Android)` })
    } finally {
      await this.clearTransactionsSearchAndroid().catch(() => {})
      await this.leaveTransactionsToHomeAndroid().catch(() => {})
    }
  }

  private async visibleTransactionTitlesAndroid() {
    const rows = await $$('//android.widget.TextView[starts-with(@text,"To ") or starts-with(@text,"From ") or @text="No results found"]')
    const texts: string[] = []
    for (const row of rows) texts.push(String(await row.getText().catch(() => '')))
    return [...new Set(texts)].join(', ')
  }

  private get transactionsSearchInputAndroid() {
    return $('//android.widget.EditText')
  }

  private async searchTransactionsAndroid(query: string) {
    if (!(await this.transactionsSearchInputAndroid.isExisting().catch(() => false))) {
      const box = $('//*[@content-desc="Search" or @text="Search"]')
      await box.waitForDisplayed({ timeout: 10000 })
      await box.click()
    }
    const input = this.transactionsSearchInputAndroid
    await input.waitForDisplayed({ timeout: 10000 })
    await input.clearValue()
    await input.setValue(query)
    await browser.pause(1500) // the list filters after a short debounce
  }

  private async clearTransactionsSearchAndroid() {
    const input = this.transactionsSearchInputAndroid
    if (await input.isExisting().catch(() => false)) await input.clearValue()
    await browser.hideKeyboard().catch(() => {})
  }

  /* ========================
   * TRANSACTION DETAILS (lead TC5739, TC5748)
   * ====================== */

  private iosText(label: string) {
    return $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${label}"`)
  }

  /** Value shown in the details row whose caption is `caption` (e.g. "Card used", "Date & Time"). */
  private async detailsRowValueIOS(caption: string) {
    const cell = $(`//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${caption}"]]`)
    if (!(await cell.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false))) return ''
    const labels = await cell.$$('XCUIElementTypeStaticText').map((el) => el.getAttribute('label').catch(() => ''))
    return labels.find((l) => l && l !== caption) || ''
  }

  /** Waits until the Transactions list shows at least one row with an amount (it loads after the screen opens). */
  private async waitForTransactionRowsIOS() {
    const row = $('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[starts-with(@label,"-") or starts-with(@label,"+")]]')
    await row.waitForExist({ timeout: 20000, timeoutMsg: 'Transactions list did not load any rows (iOS)' })
  }

  /** Searches the Transactions list and opens the first transaction whose title is `title`. */
  async openTransactionDetailsIOS(title: string) {
    // A previous step may have stopped on a details screen; go back to the list first.
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Transactions"')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    const cancel = $('//XCUIElementTypeNavigationBar[@name="Transactions"]//XCUIElementTypeButton[@name="Cancel"]')
    if (await cancel.isExisting().catch(() => false)) await this.tap(cancel)
    await this.waitForTransactionRowsIOS()
    const search = $('-ios predicate string:type == "XCUIElementTypeSearchField"')
    await search.waitForExist({ timeout: 15000, timeoutMsg: 'Transactions search field not found (iOS)' })
    await this.tap(search)
    await search.clearValue().catch(() => {})
    await search.setValue(title)
    await browser.pause(1500) // the list filters after a short debounce
    await browser.execute('mobile: hideKeyboard', { keys: ['Search', 'search', 'Done', 'Return'] }).catch(() => {})
    const row = $(`(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${title}"]])[1]`)
    await row.waitForExist({ timeout: 15000, timeoutMsg: `No "${title}" transaction in the list (iOS)` })
    await this.tap(row)
    await this.iosText('Details').waitForExist({ timeout: 15000, timeoutMsg: `"${title}" transaction details did not open (iOS)` })
  }

  async backToTransactionsListIOS() {
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Transactions"')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    await $('-ios predicate string:type == "XCUIElementTypeSearchField"').waitForExist({ timeout: 10000 })
  }

  private async readDetailsHeaderIOS() {
    const status = String(await $('//XCUIElementTypeNavigationBar').getAttribute('name').catch(() => ''))
    const amount = String(await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^[-+][€$£][0-9.,]+$"')
      .getAttribute('label').catch(() => ''))
    const direction = (await this.iosText('Outgoing').isExisting().catch(() => false)) ? 'Outgoing'
      : (await this.iosText('Incoming').isExisting().catch(() => false)) ? 'Incoming' : ''
    return { status, amount, direction }
  }

  /** TC5739: a settled card payment shows merchant, amount, date, status and the card used. */
  async verifyCardTransactionDetailsIOS(merchant: string) {
    const { status, amount, direction } = await this.readDetailsHeaderIOS()
    const card = await this.detailsRowValueIOS('Card used')
    const date = await this.detailsRowValueIOS('Date & Time')
    const merchantShown = await this.iosText(merchant).isExisting().catch(() => false)
    console.log(`[TxDetails] card: status=${status} merchant=${merchantShown ? merchant : '-'} amount=${amount} direction=${direction} card=${card} date=${date}`)
    if (!merchantShown) throw new Error(`TC5739: merchant "${merchant}" not shown in the details`)
    if (!/^-[€$£]\d/.test(amount)) throw new Error(`TC5739: no outgoing amount in the details (got "${amount}")`)
    if (status !== 'Processed') throw new Error(`TC5739: status should be Processed, got "${status}"`)
    if (direction !== 'Outgoing') throw new Error(`TC5739: a card payment should be marked Outgoing, got "${direction}"`)
    if (!/^\*{4} \*{4} \*{4} \d{4}$/.test(card)) throw new Error(`TC5739: Card used should be a masked card number, got "${card}"`)
    // The date format follows the device locale: "18 Feb 2026 at 13:45" or "Feb 18, 2026 at 13:45".
    if (!/^(\d{1,2} [A-Z][a-z]{2} \d{4}|[A-Z][a-z]{2} \d{1,2}, \d{4}) at \d{2}:\d{2}$/.test(date)) {
      throw new Error(`TC5739: Date & Time should show the date and time of the payment (got "${date}")`)
    }
  }

  private async searchTransactionsIOS(query: string) {
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Transactions"')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    const search = $('-ios predicate string:type == "XCUIElementTypeSearchField"')
    await search.waitForExist({ timeout: 15000, timeoutMsg: 'Transactions search field not found (iOS)' })
    await this.tap(search)
    await search.clearValue().catch(() => {})
    await search.setValue(query)
    await browser.pause(2000) // the list filters after a short debounce
    await browser.execute('mobile: hideKeyboard', { keys: ['Search', 'search', 'Done', 'Return'] }).catch(() => {})
  }

  /** Titles of the transaction rows now in the list (cells that carry a signed amount). */
  private async listedTransactionTitlesIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    const cells = src.split('<XCUIElementTypeCell ').slice(1)
    return cells
      .map((cell) => [...cell.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1]))
      .filter((labels) => labels.some((l) => /^[-+][€$£][0-9]/.test(l)))
      .map((labels) => labels[0])
  }

  /** TC5734: the Transactions search narrows the list to the matching title or merchant. */
  async verifyTransactionsSearchByTitleIOS(title: string) {
    await this.searchTransactionsIOS(title)
    const titles = await this.listedTransactionTitlesIOS()
    console.log(`[TxDetails] search "${title}" lists: ${titles.join(' | ')}`)
    if (!titles.length) throw new Error(`TC5734: searching "${title}" listed no transactions`)
    const others = titles.filter((t) => !t.toLowerCase().includes(title.toLowerCase()))
    if (others.length) throw new Error(`TC5734: searching "${title}" still lists other transactions: ${others.join(', ')}`)
    const nonsense = 'zzqxnomatch'
    await this.searchTransactionsIOS(nonsense)
    const none = await this.listedTransactionTitlesIOS()
    if (none.length) throw new Error(`TC5734: searching "${nonsense}" should list nothing, got ${none.join(', ')}`)
    const search = $('-ios predicate string:type == "XCUIElementTypeSearchField"')
    await search.clearValue().catch(() => {})
  }

  /** Lead TC5745: a card top-up ("Deposit by Card …") shows the incoming amount, the card and the Auto Top-Up action. */
  async verifyCardTopUpDetails(title: string) {
    const texts = browser.isIOS
      ? [...String(await browser.getPageSource()).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1])
      : await this.screenTextsAndroid()
    const amount = texts.find((x) => /^\+ ?[€$£]\d/.test(x)) || ''
    const card = texts.find((x) => /^\*{4} \*{4} \*{4} \d{4}$/.test(x)) || ''
    // iOS labels the action "Auto Top-Up", Android 2.28 "Set Auto Top-up".
    const autoTopUp = texts.some((x) => /^(set )?auto top-?up$/i.test(x))
    console.log(`[TxDetails] card top-up: title=${texts.includes(title)} amount=${amount} autoTopUp=${autoTopUp} card=${card}`)
    if (!texts.includes(title)) throw new Error(`TC5745: "${title}" not shown in the details`)
    if (!amount) throw new Error('TC5745: a card top-up should show an incoming (+) amount')
    if (!autoTopUp) throw new Error('TC5745: a card top-up should offer the Auto Top-Up action')
    if (!card) throw new Error('TC5745: the card used is not shown')
  }

  /** Labels of the open details screen, in page order. */
  private async detailsLabelsIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'))
  }

  /**
   * Lead TC5742 (iOS 2.26): a bank transfer that went through several steps shows a "Payment status" timeline with
   * each step and its date (e.g. Accepted by Moneybase, Processed, Sent to bank).
   */
  async verifyTransferStatusTimelineIOS(title: string) {
    await this.openTransactionDetailsIOS(title)
    const labels = await this.detailsLabelsIOS()
    const start = labels.indexOf('Payment status')
    const end = labels.indexOf('Details')
    const timeline = start >= 0 ? labels.slice(start + 1, end > start ? end : start + 12) : []
    const dateRe = /^\d{1,2} [A-Z][a-z]{2}, \d{2}:\d{2}$/
    const steps = timeline.filter((l, i) => !dateRe.test(l) && timeline.slice(i + 1, i + 3).some((n) => dateRe.test(n)))
    const known = ['Accepted by Moneybase', 'Processed', 'Sent to bank', 'Completed', 'Received', 'Pending']
    console.log(`[TxDetails] TC5742 iOS "${title}" timeline: ${timeline.join(' | ')}; dated steps: ${steps.join(' / ')}`)
    if (start < 0) throw new Error(`TC5742: "${title}" details show no Payment status timeline (iOS)`)
    if (steps.length < 2) throw new Error(`TC5742: the Payment status timeline should list at least two dated steps (iOS): ${timeline.join(' | ')}`)
    if (!steps.every((st) => known.includes(st))) console.log(`[TxDetails] TC5742 iOS: unfamiliar step names ${steps.filter((st) => !known.includes(st)).join(', ')}`)
    await this.backToTransactionsListIOS()
  }

  /**
   * Lead TC5448 (iOS 2.26): the SWIFT Fee row of an outgoing SWIFT transfer opens an information sheet for its charge
   * type. Opens every SWIFT transfer to `title` (up to 4), opens the sheet of each charge type once and closes it.
   * Returns the charge types seen with their sheet text.
   */
  async verifySwiftFeeInfoSheetIOS(title: string, minTypes = 2) {
    await this.waitForTransactionRowsIOS()
    const xp = `//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${title}"]]`
    const total = Number(await $$(xp).length)
    const sheets: Record<string, string> = {}
    for (let n = 1; n <= Math.min(total, 4); n++) {
      const row = $(`(${xp})[${n}]`)
      if (!(await row.isExisting().catch(() => false))) break
      await this.tap(row)
      await this.iosText('Details').waitForExist({ timeout: 15000, timeoutMsg: `TC5448: "${title}" details did not open (iOS)` })
      const caption = this.iosText('SWIFT Fee')
      if (!(await caption.isExisting().catch(() => false))) {
        const { width, height } = await browser.getWindowSize()
        await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.75), toX: Math.round(width / 2), toY: Math.round(height * 0.35), duration: 0.4 })
        await browser.pause(800)
      }
      const labels = await this.detailsLabelsIOS()
      const type = labels[labels.indexOf('SWIFT Fee') + 1] || ''
      if (labels.indexOf('SWIFT Fee') < 0 || sheets[type] !== undefined) { await this.backToTransactionsListIOS(); continue }
      const before = new Set(labels)
      const info = $('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="SWIFT Fee"]]//XCUIElementTypeButton')
      if (await info.isExisting().catch(() => false)) await this.tap(info)
      else await this.tap(caption)
      await browser.pause(2000)
      const added = (await this.detailsLabelsIOS()).filter((l) => !before.has(l))
      sheets[type] = added.join(' | ')
      console.log(`[TxDetails] TC5448 iOS "${title}" #${n} SWIFT Fee "${type}" sheet: ${sheets[type].slice(0, 400)}`)
      const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Close", "close", "Done", "OK", "Got it"} OR name IN {"close", "Close"})')
      if (await close.isExisting().catch(() => false)) await this.tap(close)
      else {
        const { width, height } = await browser.getWindowSize()
        await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.45), toX: Math.round(width / 2), toY: Math.round(height * 0.95), duration: 0.2 })
      }
      await browser.pause(1000)
      await this.backToTransactionsListIOS()
    }
    const types = Object.keys(sheets)
    console.log(`[TxDetails] TC5448 iOS charge types seen: ${types.join(', ')}`)
    for (const t of types) {
      if (!/shared|originator|beneficiary|OUR|SHA|BEN|charge|fee/i.test(sheets[t])) throw new Error(`TC5448: the SWIFT Fee "${t}" sheet shows no fee information (iOS): ${sheets[t].slice(0, 200)}`)
    }
    if (types.length < minTypes) throw new Error(`TEST_PRECONDITION: TC5448: only ${types.length} SWIFT charge type(s) found on "${title}" transfers (iOS): ${types.join(', ')}`)
    return sheets
  }

  /**
   * Opens Transactions rows whose title starts with `prefix` until one matches `accept` (by its details labels).
   * Returns the labels of the accepted details screen and its title; the screen is left open.
   */
  private async openFirstMatchingDetailsIOS(prefix: string, accept: (labels: string[]) => boolean, tag: string) {
    // A previous step may have stopped on a details screen or left a search typed in.
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Transactions"')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    const cancel = $('//XCUIElementTypeNavigationBar[@name="Transactions"]//XCUIElementTypeButton[@name="Cancel"]')
    if (await cancel.isExisting().catch(() => false)) await this.tap(cancel)
    await this.waitForTransactionRowsIOS()
    let titles = [...new Set((await this.listedTransactionTitlesIOS()).filter((t) => t.startsWith(prefix)))]
    if (!titles.length) {
      // Older rows are not loaded yet: search for the prefix and read the filtered list.
      await this.searchTransactionsIOS(prefix.trim())
      await browser.waitUntil(async () => {
        titles = [...new Set((await this.listedTransactionTitlesIOS()).filter((t) => t.startsWith(prefix)))]
        return titles.length > 0
      }, { timeout: 12000, interval: 1000 }).catch(() => {})
      if (!titles.length) console.log(`[TxDetails] ${tag} iOS list after searching "${prefix.trim()}": ${(await this.listedTransactionTitlesIOS()).slice(0, 10).join(' | ')}`)
    }
    console.log(`[TxDetails] ${tag} iOS candidates: ${titles.join(' | ')}`)
    for (const title of titles.slice(0, 6)) {
      // Tap the row in the list as it stands (a search for the full title can drop it); fall back to a title search.
      const row = $(`(//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${title}"]])[1]`)
      if (await row.isExisting().catch(() => false)) {
        await this.tap(row)
        await this.iosText('Details').waitForExist({ timeout: 15000, timeoutMsg: `"${title}" transaction details did not open (iOS)` })
      } else await this.openTransactionDetailsIOS(title)
      const labels = await this.detailsLabelsIOS()
      if (accept(labels)) return { title, labels }
      console.log(`[TxDetails] ${tag} iOS "${title}" does not fit: ${labels.slice(0, 25).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
      await this.backToTransactionsListIOS()
      const search = $('-ios predicate string:type == "XCUIElementTypeSearchField"')
      await search.clearValue().catch(() => {})
      const cancel = $('//XCUIElementTypeNavigationBar[@name="Transactions"]//XCUIElementTypeButton[@name="Cancel"]')
      if (await cancel.isExisting().catch(() => false)) await this.tap(cancel)
    }
    throw new Error(`TEST_PRECONDITION: ${tag}: no "${prefix}…" transaction in the list matches (iOS); candidates: ${titles.join(' | ')}`)
  }

  /**
   * Lead TC5740 (iOS 2.26, partial): an outgoing bank transfer to an IBAN shows the beneficiary, the IBAN and the BIC;
   * the Fees and Reference rows are checked when shown (a free SEPA transfer without a reference shows neither).
   */
  async verifyOutgoingBankTransferDetailsIOS() {
    const { title, labels } = await this.openFirstMatchingDetailsIOS('To ', (l) => l.includes('Outgoing Transfer') && l.includes('IBAN'), 'TC5740')
    // The value sits next to its caption (before it on SWIFT rows, after it on some SEPA rows): take the neighbour that fits.
    const near = (caption: string, fits: RegExp) => {
      const i = labels.indexOf(caption)
      if (i < 0) return ''
      return [labels[i - 1], labels[i + 1]].find((v) => v !== undefined && fits.test(v.replace(/\s/g, ''))) || ''
    }
    const iban = near('IBAN', /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/).replace(/\s/g, '')
    const bic = near('BIC / SWIFT', /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/) || near('BIC', /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/)
    const fees = near('Fees', /[€$£]\d|Free/i)
    const refIdx = labels.findIndex((l) => /^(Reference|Payment reference)$/i.test(l))
    const reference = refIdx >= 0 ? [labels[refIdx - 1], labels[refIdx + 1]].find((v) => v && !/^(Fees|Details|IBAN|BIC|Bank|Sent Date|Instruction Date)/.test(v)) || '' : ''
    const payee = title.replace(/^To /, '')
    console.log(`[TxDetails] TC5740 iOS "${title}": iban=${iban.slice(0, 4)}…${iban.slice(-4)} bic=${bic} fees=${fees} reference="${reference}" payeeShown=${labels.includes(payee)}; labels: ${labels.join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>').slice(0, 900)}`)
    if (!labels.includes(payee)) throw new Error(`TC5740: the beneficiary "${payee}" is not shown on the transfer details (iOS)`)
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) throw new Error(`TC5740: the beneficiary IBAN is not shown (iOS, got "${iban}")`)
    if (!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) throw new Error(`TC5740: the BIC is not shown (iOS, got "${bic}")`)
    // A free SEPA transfer without a reference shows neither row on iOS 2.26; when a row is shown it must carry a value.
    if (labels.includes('Fees') && !/[€$£]\s?\d|Free/i.test(fees)) throw new Error(`TC5740: the Fees row has no amount (iOS, got "${fees}")`)
    if (refIdx >= 0 && !reference) throw new Error('TC5740: the Reference row has no value (iOS)')
    if (!labels.includes('Fees') || refIdx < 0) console.log(`[TxDetails] TC5740 iOS: no ${!labels.includes('Fees') ? 'Fees ' : ''}${refIdx < 0 ? 'Reference ' : ''}row on "${title}" (partial check)`)
    await this.backToTransactionsListIOS()
  }

  /**
   * Lead TC5741 (iOS 2.26, partial: the sender-IBAN half). The only incoming bank transfers on our logins (KER40014:
   * "From SeDeKE", "From Dmytri Kertesz") are still in Home's Pending section, so they are opened from Home; their
   * details show Incoming with the sender IBAN, bank and BIC but no received date yet. Read-only; back to Home.
   */
  async verifyPendingIncomingTransferSenderIbanIOS() {
    const row = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "From "')
    await row.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: TC5741: no "From …" row on Home (iOS)' })
    const title = String(await row.getAttribute('label').catch(() => ''))
    await this.tap(row)
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Incoming"').waitForExist({ timeout: 20000, timeoutMsg: `TC5741: "${title}" did not open incoming details (iOS)` })
    await browser.pause(1500)
    const labels = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{1,90})"/g)].map((m) => m[1])
    const ci = labels.indexOf('IBAN')
    const iban = ([labels[ci - 1], labels[ci + 1]].find((v) => v && /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v.replace(/\s/g, ''))) || '').replace(/\s/g, '')
    const bi = labels.indexOf('BIC / SWIFT')
    const bic = [labels[bi - 1], labels[bi + 1]].find((v) => v && /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v)) || ''
    const date = labels.find((x) => /^(Received|Received Date|Date & Time|Value Date)$/.test(x)) || ''
    console.log(`[TxDetails] TC5741 iOS "${title}": pending=${labels.includes('Pending')} IBAN=${iban.slice(0, 4)}…${iban.slice(-4)} BIC=${bic} date caption="${date}"; labels: ${labels.slice(0, 20).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    const home = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home"')
    if (await home.isExisting().catch(() => false)) await home.click().catch(() => {})
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) throw new Error(`TC5741: the sender IBAN is not shown on "${title}" (iOS, got "${iban}")`)
    if (!bic) throw new Error(`TC5741: the sender BIC is not shown on "${title}" (iOS)`)
  }

  /** Lead TC5741 (iOS 2.26): an incoming bank transfer shows the sender's IBAN and the received date. */
  async verifyIncomingBankTransferDetailsIOS() {
    const { title, labels } = await this.openFirstMatchingDetailsIOS('From ', (l) => l.includes('Incoming') && l.some((x) => /IBAN/.test(x)), 'TC5741')
    const ibanCaption = labels.find((x) => /IBAN/.test(x)) || 'IBAN'
    const ci = labels.indexOf(ibanCaption)
    const iban = ([labels[ci - 1], labels[ci + 1]].find((v) => v && /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v.replace(/\s/g, ''))) || '').replace(/\s/g, '')
    const dateCaption = labels.find((x) => /^(Received|Received Date|Date & Time|Value Date)$/.test(x)) || ''
    const di = labels.indexOf(dateCaption)
    const date = dateCaption ? [labels[di - 1], labels[di + 1]].find((v) => v && /\d{4}|\d{1,2} [A-Z][a-z]{2}/.test(v)) || '' : ''
    console.log(`[TxDetails] TC5741 iOS "${title}": ${ibanCaption}=${iban.slice(0, 4)}…${iban.slice(-4)} ${dateCaption}="${date}"; labels: ${labels.slice(0, 30).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) throw new Error(`TC5741: the sender IBAN is not shown (iOS, got "${iban}")`)
    if (!/\d{4}|\d{1,2} [A-Z][a-z]{2}/.test(date)) throw new Error(`TC5741: the received date is not shown (iOS, caption "${dateCaption}", value "${date}")`)
    await this.backToTransactionsListIOS()
  }

  /**
   * Lead TC5746 (iOS 2.26): an investment transaction (a buy or sell of an instrument) offers the Instrument action on
   * its details. Searches the Transactions list for buy/sell wording; the action is only checked, never tapped.
   */
  async verifyInvestmentTransactionInstrumentActionIOS() {
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Transactions"')
    if (await back.isExisting().catch(() => false)) await this.tap(back)
    await this.waitForTransactionRowsIOS()
    let opened = ''
    let labels: string[] = []
    for (const term of ['Buy', 'Bought', 'Sell', 'Sold', 'Order']) {
      await this.searchTransactionsIOS(term)
      const titles = [...new Set(await this.listedTransactionTitlesIOS())]
      console.log(`[TxDetails] TC5746 iOS search "${term}": ${titles.slice(0, 8).join(' | ')}`)
      if (!titles.length) continue
      await this.openTransactionDetailsIOS(titles[0])
      labels = await this.detailsLabelsIOS()
      opened = titles[0]
      break
    }
    if (!opened) throw new Error('TEST_PRECONDITION: TC5746: no buy/sell investment transaction found in Transactions (iOS)')
    const src = String(await browser.getPageSource().catch(() => ''))
    const buttons = [...src.matchAll(/<XCUIElementType(?:Button|StaticText) [^>]*?label="([^"]{2,40})"/g)].map((m) => m[1])
    const action = buttons.find((b) => /instrument/i.test(b)) || ''
    console.log(`[TxDetails] TC5746 iOS "${opened}": action="${action}"; labels: ${labels.slice(0, 30).join(' | ')}`)
    await this.backToTransactionsListIOS().catch(() => {})
    if (!action) throw new Error(`TC5746: the investment transaction "${opened}" offers no Instrument action (iOS)`)
  }

  /**
   * Opens, one by one, the Transactions rows that carry `title` (several rows can share a merchant name) until the details
   * screen's labels satisfy `accept`. Returns those labels; the details screen is left open.
   */
  private async openNthMatchingRowIOS(title: string, accept: (labels: string[]) => boolean, tag: string, max = 8) {
    await this.waitForTransactionRowsIOS()
    const xp = `//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${title}"]]`
    const total = Number(await $$(xp).length)
    for (let i = 1; i <= Math.min(total, max); i++) {
      const row = $(`(${xp})[${i}]`)
      if (!(await row.isExisting().catch(() => false))) break
      await this.tap(row)
      await this.iosText('Details').waitForExist({ timeout: 15000, timeoutMsg: `${tag}: "${title}" details did not open (iOS)` })
      const labels = await this.detailsLabelsIOS()
      if (accept(labels)) return labels
      console.log(`[TxDetails] ${tag} iOS "${title}" #${i}: ${labels.slice(0, 4).join(' | ')} — not it`)
      await this.backToTransactionsListIOS()
    }
    throw new Error(`TEST_PRECONDITION: ${tag}: none of the ${total} "${title}" rows matches (iOS)`)
  }

  /**
   * Lead TC5786 / TC5935 (iOS 2.26): a card payment the merchant has not claimed yet shows the Pending status, the card
   * used, and the note that the merchant has 30 days to claim or cancel it. Read-only.
   */
  async verifyPendingCardTransactionIOS(merchant: string) {
    const labels = await this.openNthMatchingRowIOS(merchant, (l) => l[0] === 'Pending' || l.includes('Pending'), 'TC5786')
    const card = labels.find((l) => /^\*{4} \*{4} \*{4} \d{4}$/.test(l)) || ''
    const note = labels.find((l) => /30 days/i.test(l)) || ''
    console.log(`[TxDetails] TC5786 iOS pending "${merchant}": status=${labels[0]} card=${card} note="${note}"`)
    if (labels[0] !== 'Pending') throw new Error(`TC5786: the pending card payment's status reads "${labels[0]}" (iOS)`)
    if (!labels.includes('Card used') || !card) throw new Error('TC5786: the pending card payment does not show the card used (iOS)')
    if (!/merchant/i.test(note)) throw new Error('TC5935: the pending card payment shows no merchant 30-day note (iOS)')
    await this.backToTransactionsListIOS()
  }

  /** TC5744: an outgoing P2P (Instant Payment) offers Call and Pay again and shows the payee's mobile and date. */
  async verifyOutgoingP2PDetailsIOS(payee: string) {
    const { status, amount, direction } = await this.readDetailsHeaderIOS()
    const mobile = await this.detailsRowValueIOS('Mobile No.')
    const sent = await this.detailsRowValueIOS('Sent Date')
    const payeeShown = await this.iosText(payee).isExisting().catch(() => false)
    const payAgain = await this.iosText('Pay again').isExisting().catch(() => false)
    const call = await this.iosText('Call').isExisting().catch(() => false)
    console.log(`[TxDetails] p2p out: status=${status} payee=${payeeShown ? payee : '-'} amount=${amount} direction=${direction} payAgain=${payAgain} call=${call} mobile=${mobile} sent=${sent}`)
    if (status !== 'Instant Payment') throw new Error(`TC5744: a P2P transfer should be titled Instant Payment, got "${status}"`)
    if (!payeeShown) throw new Error(`TC5744: payee "${payee}" not shown`)
    if (!/^-[€$£]\d/.test(amount) || direction !== 'Outgoing') throw new Error(`TC5744: expected an outgoing amount, got "${amount}" ${direction}`)
    if (!payAgain || !call) throw new Error(`TC5744: outgoing P2P should offer Call and Pay again (call=${call}, pay again=${payAgain})`)
    if (!/^\+\d{3} \d{4} \d{4}$/.test(mobile)) throw new Error(`TC5744: Mobile No. should show the payee's number, got "${mobile}"`)
    if (!/^(\d{1,2} [A-Z][a-z]{2} \d{4}|[A-Z][a-z]{2} \d{1,2}, \d{4}) at \d{2}:\d{2}$/.test(sent)) throw new Error(`TC5744: Sent Date not shown (got "${sent}")`)
  }

  /* ---------- Android (2.28): amounts read "- €5.00", status is a plain text, back is transactionDetails_button_back ---------- */

  private get detailsBackAndroid() {
    return $('//*[@resource-id="transactionDetails_button_back" or @resource-id="com.moneybase.qa:id/transactionDetails_button_back"]')
  }

  private async screenTextsAndroid() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...src.matchAll(/ text="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"'))
  }

  private static valueAfter(texts: string[], caption: string) {
    const i = texts.indexOf(caption)
    return i >= 0 ? texts[i + 1] || '' : ''
  }

  async openTransactionDetailsAndroid(title: string) {
    if (await this.detailsBackAndroid.isExisting().catch(() => false)) await this.tap(this.detailsBackAndroid)
    await this.searchTransactionsAndroid(title)
    await browser.hideKeyboard().catch(() => {})
    const row = $(`(//android.widget.TextView[@text="${title}"]/ancestor-or-self::*[@clickable="true"][1])[1]`)
    await row.waitForExist({ timeout: 15000, timeoutMsg: `No "${title}" transaction in the list (Android)` })
    await this.tap(row)
    await this.detailsBackAndroid.waitForExist({ timeout: 15000, timeoutMsg: `"${title}" transaction details did not open (Android)` })
  }

  /**
   * Lead TC5742 (Android 2.28): a bank transfer that went through several steps shows a "Payment status" timeline with
   * each step (Accepted by Moneybase, Processed, Sent to bank, ...). Read-only; back to the list.
   */
  async verifyTransferStatusTimelineAndroid(title: string) {
    await this.openTransactionDetailsAndroid(title)
    await browser.pause(1500)
    const all = [...String(await browser.getPageSource().catch(() => '')).matchAll(/(?:text|content-desc)="([^"]{1,90})"/g)].map((m) => m[1])
    const start = all.findIndex((l) => /^payment status$/i.test(l))
    const timeline = start >= 0 ? all.slice(start + 1, start + 14) : []
    const known = ['Accepted by Moneybase', 'Processed', 'Sent to bank', 'Completed', 'Received', 'Pending']
    const steps = timeline.filter((l) => known.includes(l))
    const dated = timeline.filter((l) => /\d{1,2} [A-Z][a-z]{2}|[A-Z][a-z]{2} \d{1,2}|\d{2}:\d{2}/.test(l))
    console.log(`[TxDetails] TC5742 Android "${title}" timeline: ${timeline.join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}; steps: ${steps.join(' / ')}; dates: ${dated.length}`)
    if (start < 0) throw new Error(`TC5742: "${title}" details show no Payment status timeline (Android): ${all.slice(0, 30).join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    if (steps.length < 2) throw new Error(`TC5742: the Payment status timeline should list at least two steps (Android): ${timeline.join(' | ')}`)
    if (dated.length < 2) throw new Error(`TC5742: the Payment status steps carry no dates (Android): ${timeline.join(' | ')}`)
    await this.backToTransactionsListAndroid()
  }

  /**
   * Lead TC5740 (Android 2.28, partial like iOS): an outgoing bank transfer to an IBAN shows the beneficiary, the IBAN
   * and the BIC; the Fees and Reference rows are checked when shown. Read-only; back to the list.
   */
  async verifyOutgoingBankTransferDetailsAndroid(title: string) {
    await this.openTransactionDetailsAndroid(title)
    await browser.pause(1500)
    const labels = (await this.screenTextsAndroid()).map((l) => l.trim())
    const near = (caption: RegExp, fits: RegExp) => {
      const i = labels.findIndex((l) => caption.test(l))
      if (i < 0) return ''
      return [labels[i + 1], labels[i - 1]].find((v) => v !== undefined && fits.test(v.replace(/\s/g, ''))) || ''
    }
    const iban = near(/^IBAN$/, /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/).replace(/\s/g, '')
    const bic = near(/^BIC( \/ SWIFT)?$|^SWIFT/, /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/)
    const fees = near(/^Fees?$/, /[€$£]\d|Free/i)
    const payee = title.replace(/^To /, '')
    console.log(`[TxDetails] TC5740 Android "${title}": iban=${iban.slice(0, 4)}…${iban.slice(-4)} bic=${bic} fees=${fees} payeeShown=${labels.includes(payee)}; labels: ${labels.join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>').slice(0, 900)}`)
    if (!labels.includes(payee)) throw new Error(`TC5740: the beneficiary "${payee}" is not shown on the transfer details (Android)`)
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) throw new Error(`TC5740: the beneficiary IBAN is not shown (Android, got "${iban}")`)
    if (!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) throw new Error(`TC5740: the BIC is not shown (Android, got "${bic}")`)
    if (labels.some((l) => /^Fees?$/.test(l)) && !/[€$£]\s?\d|Free/i.test(fees)) throw new Error(`TC5740: the Fees row has no amount (Android, got "${fees}")`)
    await this.backToTransactionsListAndroid()
  }

  async backToTransactionsListAndroid() {
    if (await this.detailsBackAndroid.isExisting().catch(() => false)) await this.tap(this.detailsBackAndroid)
    await this.transactionsSearchInputAndroid.waitForExist({ timeout: 10000 }).catch(() => {})
  }

  async verifyCardTransactionDetailsAndroid(merchant: string) {
    const t = await this.screenTextsAndroid()
    const amount = t.find((x) => /^[-+] ?[€$£]\d/.test(x)) || ''
    const card = TransactionsPage.valueAfter(t, 'Card used')
    const date = TransactionsPage.valueAfter(t, 'Date & Time')
    console.log(`[TxDetails] card (Android): merchant=${t.includes(merchant) ? merchant : '-'} amount=${amount} processed=${t.includes('Processed')} card=${card} date=${date}`)
    if (!t.includes(merchant)) throw new Error(`TC5739: merchant "${merchant}" not shown (Android)`)
    if (!/^- ?[€$£]\d/.test(amount)) throw new Error(`TC5739: no outgoing amount (Android, got "${amount}")`)
    if (!t.includes('Processed')) throw new Error('TC5739: status Processed not shown (Android)')
    if (!/^\*{4} \*{4} \*{4} \d{4}$/.test(card)) throw new Error(`TC5739: Card used should be a masked card number (Android, got "${card}")`)
    if (!/^(\d{1,2} [A-Z][a-z]{2} \d{4}|[A-Z][a-z]{2} \d{1,2}, \d{4}) at \d{2}:\d{2}$/.test(date)) throw new Error(`TC5739: Date & Time not shown (Android, got "${date}")`)
  }

  async verifyDeclinedCardTransactionDetailsAndroid(merchant: string) {
    const t = await this.screenTextsAndroid()
    const from = t.indexOf('Support')
    const to = t.findIndex((x, i) => i > from && x.toUpperCase() === 'DETAILS')
    const reason = from >= 0 && to > from ? t.slice(from + 1, to).filter((x) => x !== 'Manage Card') : []
    const card = TransactionsPage.valueAfter(t, 'Card used')
    console.log(`[TxDetails] declined (Android): merchant=${merchant} denied=${t.includes('Denied')} card=${card} reason=${reason.join(' / ')}`)
    if (!t.includes(merchant)) throw new Error(`TC5748: merchant "${merchant}" not shown (Android)`)
    if (!t.includes('Denied')) throw new Error('TC5748: status Denied not shown (Android)')
    if (reason.length < 2 || reason.join(' ').length < 20) throw new Error(`TC5748: no decline reason shown (Android, got "${reason.join(' / ')}")`)
    if (!/^\*{4} \*{4} \*{4} \d{4}$/.test(card)) throw new Error(`TC5748: Card used should be a masked card number (Android, got "${card}")`)
  }

  /** TC5744 on Android: "Pay Again" and Call, the payee mobile and the instruction date ("Sent Date" on iOS). */
  async verifyOutgoingP2PDetailsAndroid(payee: string) {
    const t = await this.screenTextsAndroid()
    const amount = t.find((x) => /^[-+] ?[€$£]\d/.test(x)) || ''
    const payAgain = t.some((x) => x.toLowerCase() === 'pay again')
    const call = t.includes('Call')
    const mobile = TransactionsPage.valueAfter(t, 'Mobile No.')
    const date = TransactionsPage.valueAfter(t, 'Sent Date') || TransactionsPage.valueAfter(t, 'Instruction Date')
    console.log(`[TxDetails] p2p out (Android): instant=${t.includes('Instant Payment')} payee=${t.some((x) => x.includes(payee))} amount=${amount} payAgain=${payAgain} call=${call} mobile=${mobile} date=${date}`)
    if (!t.includes('Instant Payment')) throw new Error('TC5744: a P2P transfer should be marked Instant Payment (Android)')
    if (!t.some((x) => x.includes(payee))) throw new Error(`TC5744: payee "${payee}" not shown (Android)`)
    if (!/^- ?[€$£]\d/.test(amount)) throw new Error(`TC5744: expected an outgoing amount (Android, got "${amount}")`)
    if (!payAgain || !call) throw new Error(`TC5744: outgoing P2P should offer Call and Pay again (Android; call=${call}, pay again=${payAgain})`)
    if (!/^\+\d{3} \d{4} \d{4}$/.test(mobile)) throw new Error(`TC5744: Mobile No. should show the payee's number (Android, got "${mobile}")`)
    if (!/^(\d{1,2} [A-Z][a-z]{2} \d{4}|[A-Z][a-z]{2} \d{1,2}, \d{4}) at \d{2}:\d{2}$/.test(date)) throw new Error(`TC5744: the transfer date is not shown (Android, got "${date}")`)
  }

  /** Titles of the transaction rows in the list: the first text of each clickable row that carries an amount. */
  private async listedTransactionTitlesAndroid() {
    const rows = await $$('//*[@clickable="true"][.//android.widget.TextView[starts-with(@text,"- ") or starts-with(@text,"+ ") or starts-with(@text,"-€") or starts-with(@text,"+€")]]')
    const titles: string[] = []
    for (const row of rows) {
      const first = await row.$('.//android.widget.TextView').getText().catch(() => '')
      if (first) titles.push(String(first))
    }
    return titles
  }

  async verifyTransactionsSearchByTitleAndroid(title: string) {
    if (await this.detailsBackAndroid.isExisting().catch(() => false)) await this.tap(this.detailsBackAndroid)
    await this.searchTransactionsAndroid(title)
    await browser.hideKeyboard().catch(() => {})
    const titles = await this.listedTransactionTitlesAndroid()
    console.log(`[TxDetails] search "${title}" lists (Android): ${titles.join(' | ')}`)
    if (!titles.length) throw new Error(`TC5734: searching "${title}" listed no transactions (Android)`)
    const others = titles.filter((x) => !x.toLowerCase().includes(title.toLowerCase()))
    if (others.length) throw new Error(`TC5734: searching "${title}" still lists other transactions (Android): ${others.join(', ')}`)
    await this.searchTransactionsAndroid('zzqxnomatch')
    await browser.hideKeyboard().catch(() => {})
    const none = await this.listedTransactionTitlesAndroid()
    if (none.length) throw new Error(`TC5734: a nonsense search should list nothing (Android), got ${none.join(', ')}`)
    await this.clearTransactionsSearchAndroid()
  }

  /** TC5748: a declined card payment shows the Denied status and the decline reason. */
  async verifyDeclinedCardTransactionDetailsIOS(merchant: string) {
    const { status, amount } = await this.readDetailsHeaderIOS()
    // The reason sits between the Support link and the Details header: a title and an explanation.
    // Element lookups (XPath following::, class chain + getAttribute) came back empty on this screen, so read the
    // texts in screen order from the page source and cut between the two.
    const src = String(await browser.getPageSource().catch(() => ''))
    const texts = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)]
      .map((m) => m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'"))
    const from = texts.indexOf('Support')
    const to = texts.indexOf('Details', from + 1)
    const reason = from >= 0 && to > from ? texts.slice(from + 1, to).filter(Boolean) : []
    const card = await this.detailsRowValueIOS('Card used')
    console.log(`[TxDetails] declined: status=${status} merchant=${merchant} amount=${amount} card=${card} reason=${reason.join(' / ')}`)
    if (!(await this.iosText(merchant).isExisting().catch(() => false))) throw new Error(`TC5748: merchant "${merchant}" not shown`)
    if (status !== 'Denied') throw new Error(`TC5748: status should be Denied, got "${status}"`)
    if (reason.length < 2 || reason.join(' ').length < 20) throw new Error(`TC5748: no decline reason shown (got "${reason.join(' / ')}")`)
    if (!/^\*{4} \*{4} \*{4} \d{4}$/.test(card)) throw new Error(`TC5748: Card used should be a masked card number, got "${card}"`)
  }

  /**
   * Lead TC6059 (Android): the edge back gesture leaves Transactions for Home just like the Back button. Read-only.
   */
  async verifyBackGestureMatchesBackButtonAndroid() {
    const home = $('//*[contains(@resource-id,"home_screen")]')
    const leaveWith = async (how: 'gesture' | 'button') => {
      await this.tapShowAll()
      await this.verifyTransactionsScreen()
      await browser.pause(1500)
      if (how === 'gesture') {
        const { width, height } = await browser.getWindowRect()
        const y = Math.round(height * 0.5)
        await browser.performActions([{ type: 'pointer', id: 'edge', parameters: { pointerType: 'touch' }, actions: [
          { type: 'pointerMove', duration: 0, x: 1, y }, { type: 'pointerDown', button: 0 },
          { type: 'pointerMove', duration: 250, x: Math.round(width * 0.6), y }, { type: 'pointerUp', button: 0 }] }])
        await browser.releaseActions().catch(() => {})
      } else {
        await browser.pressKeyCode(4)
      }
      const back = await home.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)
      console.log(`[TC6059] ${how}: back on Home=${back}`)
      return back
    }
    const byButton = await leaveWith('button')
    if (!byButton) throw new Error('TC6059: the Back button did not return from Transactions to Home')
    const byGesture = await leaveWith('gesture')
    if (!byGesture) throw new Error('TC6059: the back gesture should return from Transactions to Home like the Back button')
  }

  /**
   * Lead TC5736: the month strip on Transactions jumps the list to the chosen month. Picks a middle month the
   * strip offers (it lists only months with activity) and checks the topmost date header is in that month. Read-only.
   */
  async verifyMonthStripJumpsToMonth() {
    await this.tapShowAll()
    await this.verifyTransactionsScreen()
    await browser.pause(2000)
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    const attr = browser.isIOS ? 'label' : 'text'
    const strip: { name: string; x: number; el: WebdriverIO.Element }[] = []
    for (const name of months) {
      const els = browser.isIOS
        ? await $$(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${name}"`)
        : await $$(`//android.widget.TextView[@text="${name}"]`)
      const el = els[0] as unknown as WebdriverIO.Element | undefined
      if (!el || !(await el.isDisplayed().catch(() => false))) continue
      const r = await el.getElementRect(el.elementId)
      strip.push({ name, x: r.x, el })
    }
    if (strip.length < 2) throw new Error(`TC5736: the month strip should offer at least two months (got ${strip.map(m => m.name).join(', ') || 'none'})`)
    strip.sort((a, b) => a.x - b.x)
    // A middle month: the oldest one sits at the end of the list, which cannot scroll it to the top.
    const target = strip[Math.floor((strip.length - 1) / 2)]
    if (browser.isIOS) {
      // An element click on the month label did not move the list on iOS 2.26; tap its centre instead.
      const r = await target.el.getElementRect(target.el.elementId)
      await browser.execute('mobile: tap', { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) })
    } else {
      await target.el.click()
    }
    await browser.pause(2500)
    const headerRe = new RegExp(`^\\d{1,2} (${months.join('|')})( \\d{4})?$`)
    const texts = browser.isIOS ? await $$('//XCUIElementTypeStaticText') : await $$('//android.widget.TextView')
    const headers: { t: string; y: number }[] = []
    const { height } = await browser.getWindowRect()
    for (const el of texts) {
      const t = String(await el.getAttribute(attr).catch(() => '')).trim()
      if (!headerRe.test(t)) continue
      const r = await el.getElementRect(el.elementId).catch(() => null)
      if (!r || r.y < 0 || r.y > height) continue
      headers.push({ t, y: r.y })
    }
    headers.sort((a, b) => a.y - b.y)
    // Android keeps the previous month's last day peeking above the chosen month, so accept the first two headers.
    const firstTwo = headers.slice(0, 2).map(h => h.t)
    console.log(`[TC5736] strip ${strip.map(m => m.name).join(', ')}; tapped ${target.name}; first headers ${firstTwo.join(' | ') || '-'}`)
    if (!firstTwo.some(t => t.includes(target.name))) throw new Error(`TC5736: tapping ${target.name} should bring its transactions to the top, first headers are ${firstTwo.join(' | ') || 'none'}`)
  }
}
