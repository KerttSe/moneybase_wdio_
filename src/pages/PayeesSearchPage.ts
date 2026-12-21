import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'

/** Pay > search (payees screen, Android 2.27.0): All / Accounts / Contacts filters. */
class PayeesSearchPage extends BasePage {
  private id(name: string) {
    return $(`(//*[@resource-id="${name}"] | //*[contains(@resource-id,"${name}")])[1]`)
  }

  private get payScreen() { return this.id('pay_screen') }
  private get payeesScreen() { return this.id('payees_screen') }
  private filter(name: 'All' | 'Accounts' | 'Contacts') { return this.id(`payees_button_filter${name}`) }

  async openPayeesSearch() {
    if (await this.payeesScreen.isDisplayed().catch(() => false)) return
    if (!(await this.payScreen.isDisplayed().catch(() => false))) {
      await this.tap(this.id('navigation_button_pay'))
      await this.payScreen.waitForDisplayed({ timeout: 20000, timeoutMsg: 'Pay did not open' })
    }
    await this.tap(this.id('pay_input_search'))
    await this.payeesScreen.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Payees search did not open' })
    await this.filter('All').waitForDisplayed({ timeout: 10000 })
  }

  /**
   * Android 2.28: the IBAN of a saved beneficiary (Pay search, Accounts filter) whose IBAN starts with the given country;
   * leaves search and returns to Home, where the add-beneficiary flow starts.
   */
  async firstBeneficiaryIbanAndroid(country = 'MT') {
    await this.openPayeesSearch()
    await this.tap(this.filter('Accounts')).catch(() => {})
    let iban = ''
    await browser.waitUntil(async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const all = [...src.matchAll(/text="(?:[^"]*?\s)?([A-Z]{2}\d{2}[ A-Z0-9]{10,})"/g)].map((m) => m[1].replace(/\s/g, ''))
      iban = all.find((i) => i.startsWith(country) && i.length >= 20) || ''
      return Boolean(iban)
    }, { timeout: 15000, interval: 700 }).catch(async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...src.matchAll(/text="([^"]{2,60})"/g)].map((m) => m[1].replace(/\d{6,}/g, '#'))
      console.log(`[payees Android] Accounts: ${[...new Set(texts)].slice(0, 40).join(' | ')}`)
      throw new Error(`TEST_PRECONDITION: Pay search lists no saved ${country} beneficiary IBAN (Android)`)
    })
    console.log(`[payees Android] saved beneficiary IBAN ${iban.slice(0, 6)}…${iban.slice(-4)}`)
    await this.tap(this.id('payees_button_cancelSearch')).catch(() => browser.back())
    await browser.pause(1000)
    await this.tap(this.id('navigation_button_home')).catch(async () => { await $('//*[@text="Home" or @content-desc="Home"]').click() })
    await browser.pause(2000)
    return iban
  }

  /* ---------- iOS 2.26 ---------- */

  private async dumpIOS(tag: string) {
    const src = String(await browser.getPageSource().catch(() => ''))
    const items = [...src.matchAll(/<XCUIElementType(\w+) [^>]*?name="([^"]{1,60})"[^>]*?(?:value="([^"]{0,30})")?[^>]*?(?:enabled="(\w+)")?/g)]
      .map((m) => `${m[1]}:${m[2].replace(/\d{6,}/g, '#')}${m[3] ? `=${m[3]}` : ''}`)
    console.log(`[payees iOS] ${tag}: ${[...new Set(items)].slice(0, 60).join(' | ')}`)
  }

  private get searchFieldIOS() {
    return $('-ios predicate string:(type == "XCUIElementTypeSearchField" OR (type == "XCUIElementTypeTextField" AND (name CONTAINS[c] "search" OR placeholderValue CONTAINS[c] "search"))) AND visible == 1')
  }

  private filterIOS(name: 'All' | 'Accounts' | 'Contacts') {
    return $(`-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText" OR type == "XCUIElementTypeCell") AND (label == "${name}" OR name == "${name}" OR name CONTAINS[c] "filter${name}")`)
  }

  /** Rows that show an IBAN (two letters + two digits), the same rule as on Android. */
  private async ibanRowCountIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    // iOS shows the bank and the IBAN in one label: "Moneybase Ltd.&#10;MT.."
    return [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="(?:[^"]*?&#10;)?([A-Z]{2}\d{2}[ A-Z0-9]{10,})"[^>]*?visible="true"/g)].length
  }

  /** iOS 2.26: the first saved beneficiary IBAN with the given country prefix on Pay search (Accounts), without spaces; closes the search. */
  async firstBeneficiaryIbanIOS(country = 'MT') {
    await this.openPayeesSearchIOS()
    const accounts = this.filterIOS('Accounts')
    if (await accounts.isExisting().catch(() => false)) await accounts.click()
    let iban = ''
    await browser.waitUntil(async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const all = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="(?:[^"]*?&#10;)?([A-Z]{2}\d{2}[ A-Z0-9]{10,})"/g)].map((m) => m[1].replace(/\s/g, ''))
      iban = all.find((i) => i.startsWith(country)) || ''
      return Boolean(iban)
    }, { timeout: 15000, interval: 700, timeoutMsg: `TEST_PRECONDITION: Pay search lists no saved ${country} beneficiary IBAN (iOS)` }).catch(async (e) => { await this.dumpIOS('no beneficiary iban'); throw e })
    console.log(`[payees iOS] saved beneficiary IBAN ${iban.slice(0, 6)}…${iban.slice(-4)}`)
    const cancel = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cancel"')
    if (await cancel.isExisting().catch(() => false)) await cancel.click()
    await browser.pause(1000)
    // Hand back on Home: the add-beneficiary flow starts from there.
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home"').click()
    await $('~home_screen_view').waitForExist({ timeout: 20000, timeoutMsg: 'Home did not open after Pay search (iOS)' })
    return iban
  }

  /**
   * Lead TC5798 (iOS 2.26): in Pay search, picking a bank account result (Accounts filter) leads to a bank transfer to it
   * (the amount screen); iOS shows the beneficiary's details first and their Pay opens it. Nothing is entered or sent.
   */
  async verifyAccountResultOpensBankTransferIOS() {
    await this.openPayeesSearchIOS()
    const accounts = this.filterIOS('Accounts')
    if (await accounts.isExisting().catch(() => false)) await accounts.click()
    // A bank account result carries the bank-transfer icon and a "sepa / swift" line with its IBAN or account number.
    const result = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "(?s)(sepa|swift|SEPA|SWIFT).*[A-Z0-9]{4}.*"')
    await result.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Pay search lists no bank account under Accounts (iOS)' }).catch(async (e) => { await this.dumpIOS('no account result'); throw e })
    const line = String(await result.getAttribute('label').catch(() => ''))
    const name = `${line.replace(/&#10;|\n/g, ' ').split(' ')[0]} …${line.replace(/\s/g, '').slice(-4)}`
    await result.click()
    const amount = $('~makePayment_input_amount')
    // iOS 2.26 opens the beneficiary's details first (Pay / Delete); its Pay opens the transfer. Delete is never tapped.
    const detailsPay = $('~beneficiaryDetails_button_pay')
    await browser.waitUntil(async () => (await amount.isExisting().catch(() => false)) || (await detailsPay.isExisting().catch(() => false)), { timeout: 20000, interval: 700 }).catch(() => {})
    const viaDetails = await detailsPay.isExisting().catch(() => false)
    if (viaDetails) {
      console.log('[payees iOS] TC5798 the account result opened Beneficiary Details; tapping its Pay')
      await detailsPay.click()
    }
    const opened = await amount.waitForExist({ timeout: 20000 }).then(() => true).catch(() => false)
    const src = String(await browser.getPageSource().catch(() => ''))
    const labels = [...src.matchAll(/<XCUIElementType(?:StaticText|Button|NavigationBar) [^>]*?(?:label|name)="([^"]{2,50})"/g)].map((m) => m[1]).slice(0, 30)
    console.log(`[payees iOS] TC5798 picked "${name}": amount screen=${opened}; ${labels.join(' | ').replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>')}`)
    if (!opened) { await this.dumpIOS('account result did not open transfer'); throw new Error(`TC5798: picking the bank account "${name}" in Pay search did not open a bank transfer (iOS)`) }
    // Leave without sending: back/close until the Pay tab shows again.
    for (let i = 0; i < 3 && (await amount.isExisting().catch(() => false)); i++) {
      const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "Cancel", "Close", "close"} OR name IN {"Back", "close", "Cancel", "navigation_button_back"})')
      if (await close.isExisting().catch(() => false)) await close.click()
      else {
        const { height } = await browser.getWindowSize()
        await browser.execute('mobile: dragFromToForDuration', { fromX: 2, fromY: Math.round(height / 2), toX: 300, toY: Math.round(height / 2), duration: 0.3 })
      }
      await browser.pause(1500)
    }
  }

  /**
   * Lead TC5872 (iOS 2.26): a beneficiary saved with a friendly name is listed under that name in Pay search (Accounts),
   * while its details show the full name. Read-only: details are opened and closed, Pay and Delete are never tapped.
   */
  async verifyFriendlyNameInPayeeListIOS() {
    await this.openPayeesSearchIOS()
    const accounts = this.filterIOS('Accounts')
    if (await accounts.isExisting().catch(() => false)) await accounts.click()
    const lines = $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "(?s)(sepa|swift|SEPA|SWIFT).*[A-Z0-9]{4}.*"')
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "(?s)(sepa|swift|SEPA|SWIFT).*[A-Z0-9]{4}.*"')
      .waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Pay search lists no bank account under Accounts (iOS)' })
    const count = await lines.length
    const seen: string[] = []
    for (let i = 0; i < Math.min(count, 5); i++) {
      const line = (await $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "(?s)(sepa|swift|SEPA|SWIFT).*[A-Z0-9]{4}.*"'))[i]
      if (!line) break
      const { y } = await line.getLocation()
      // The row's listed name is the text just above its sepa/IBAN line.
      const src = String(await browser.getPageSource())
      const items = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]+)"[^>]*\sy="(\d+)"/g)].map((m) => ({ label: m[1], y: Number(m[2]) }))
      const listed = items.filter((it) => it.y < y && it.y > y - 50 && !/^(EUR|USD|GBP)$/.test(it.label) && !/&#10;/.test(it.label)).map((it) => it.label).pop() || ''
      await line.click()
      const fullCaption = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Full Name"')
      await fullCaption.waitForExist({ timeout: 15000, timeoutMsg: 'TC5872: the beneficiary details did not open (iOS)' })
      const dsrc = String(await browser.getPageSource())
      const dl = [...dsrc.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]+)"/g)].map((m) => m[1])
      const full = dl[dl.indexOf('Full Name') + 1] || ''
      const title = (dsrc.match(/<XCUIElementTypeNavigationBar [^>]*name="([^"]+)"/) || [])[1] || ''
      seen.push(`${listed} -> title "${title}", Full Name "${full}"`)
      console.log(`[payees iOS] TC5872 listed "${listed}": details title "${title}", Full Name "${full}"`)
      const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "Pay", "Cancel"} OR name == "BackButton")')
      if (await back.isExisting().catch(() => false)) await back.click()
      else {
        const { height } = await browser.getWindowSize()
        await browser.execute('mobile: dragFromToForDuration', { fromX: 2, fromY: Math.round(height / 2), toX: 300, toY: Math.round(height / 2), duration: 0.3 })
      }
      await browser.pause(1500)
      if (listed && full && listed !== full && title === listed) return
      await this.openPayeesSearchIOS()
      if (await accounts.isExisting().catch(() => false)) await accounts.click()
      await browser.pause(1000)
    }
    throw new Error(`TEST_PRECONDITION: TC5872: no saved bank account is listed under a friendly name different from its full name (iOS): ${seen.join(' ; ')}`)
  }

  /**
   * Lead TC5863 (iOS): types a mobile number into Pay search and returns the names of the result rows (pay_item_*),
   * after the list has settled. The search is left open; the caller logs out or restarts.
   */
  async searchPayeesByPhoneIOS(phone: string) {
    await this.openPayeesSearchIOS()
    const field = $('-ios predicate string:(type == "XCUIElementTypeSearchField" OR type == "XCUIElementTypeTextField") AND visible == 1')
    await field.clearValue().catch(() => {})
    await field.setValue(phone)
    let names: string[] = []
    let last = ''
    // The results load from the server after typing; wait until two reads in a row agree.
    await browser.waitUntil(async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      names = [...new Set([...src.matchAll(/name="pay_item_([^"]*)"/g)].map((m) => m[1].trim()).filter(Boolean))]
      const now = names.join('|')
      const settled = now === last
      last = now
      return settled
    }, { timeout: 20000, interval: 3000 }).catch(() => {})
    console.log(`[PayeesSearch] iOS search "${phone.slice(0, 2)}…${phone.slice(-3)}": ${names.join(' | ') || '(no rows)'}`)
    return names
  }

  async openPayeesSearchIOS() {
    if (await this.filterIOS('All').isExisting().catch(() => false)) return
    await $('~Pay').click()
    await browser.pause(2000)
    const permission = $('-ios predicate string:name == "ic_contacts_permission" OR label == "Enable Contacts"')
    if (await permission.isExisting().catch(() => false)) await this.dismissContactsPermissionIOS()
    // The search bar sits in the navigation bar and shows once the list is pulled down.
    const { width, height } = await browser.getWindowSize()
    for (let i = 0; i < 3 && !(await this.searchFieldIOS.waitForExist({ timeout: 4000 }).then(() => true).catch(() => false)); i++) {
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.3), toX: Math.round(width / 2), toY: Math.round(height * 0.7), duration: 0.3 })
      await browser.pause(1000)
    }
    if (!(await this.searchFieldIOS.isExisting().catch(() => false))) { await this.dumpIOS('pay without search'); throw new Error('Pay search field not found (iOS)') }
    // Right after Cancel the first tap can land while the bar is still animating: tap again until the scope bar shows.
    for (let i = 0; i < 3 && !(await this.filterIOS('All').isExisting().catch(() => false)); i++) {
      await this.searchFieldIOS.click()
      await this.filterIOS('All').waitForExist({ timeout: 5000 }).catch(() => {})
    }
    await this.dumpIOS('search opened')
    await this.filterIOS('All').waitForExist({ timeout: 5000, timeoutMsg: 'Payees search did not show the All filter (iOS)' })
  }

  /** Lead TC5799 (iOS 2.26): a Pay search with no matches lists no payees; one letter brings them back. Read-only. */
  async verifyNoMatchSearchShowsNoResultsIOS() {
    await this.openPayeesSearchIOS()
    await browser.waitUntil(async () => (await this.ibanRowCountIOS()) > 0, { timeout: 15000, interval: 500, timeoutMsg: 'TC5799: Pay search lists no payees before searching (iOS)' })
    const field = this.searchFieldIOS
    await field.setValue('zqxjvw')
    await browser.pause(2500)
    const left = await this.ibanRowCountIOS()
    const recent = await $('-ios predicate string:label == "Recent Payees" AND visible == 1').isExisting().catch(() => false)
    console.log(`[TC5799] iOS "zqxjvw": ${left} payee rows, Recent Payees shown=${recent}`)
    if (left > 0 || recent) { await this.dumpIOS('no-match'); throw new Error(`TC5799: a search with no matches should list nothing (iOS; rows ${left}, Recent Payees ${recent})`) }
    await field.clearValue()
    await field.setValue('a')
    await browser.waitUntil(async () => (await this.ibanRowCountIOS()) > 0, { timeout: 10000, interval: 500, timeoutMsg: 'TC5799: a one-letter search should list payees again (iOS)' })
    await field.clearValue().catch(() => {})
  }

  private async selectedFilterIOS() {
    for (const name of ['All', 'Accounts', 'Contacts'] as const) {
      const el = this.filterIOS(name)
      const selected = String(await el.getAttribute('selected').catch(() => '')) === 'true'
      const value = String(await el.getAttribute('value').catch(() => '') || '')
      if (selected || /selected|^1$/i.test(value)) return name
    }
    return ''
  }

  /** Lead TC3297 (iOS 2.26): a selected filter resets to All after leaving and re-entering search. */
  async verifyFilterResetsOnReentryIOS() {
    await this.openPayeesSearchIOS()
    const first = await this.selectedFilterIOS()
    await this.filterIOS('Accounts').click()
    await browser.pause(1200)
    const picked = await this.selectedFilterIOS()
    await this.dumpIOS(`filters: opened on "${first}", after Accounts "${picked}"`)
    if (first !== 'All' || picked !== 'Accounts') throw new Error(`TC3297: cannot read the selected filter on iOS (opened "${first}", after Accounts "${picked}")`)
    const cancel = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Cancel" OR label == "Back" OR name CONTAINS[c] "cancelSearch")')
    await cancel.click()
    await browser.pause(1500)
    await this.openPayeesSearchIOS()
    const now = await this.selectedFilterIOS()
    if (now !== 'All') throw new Error(`TC3297: re-entering search should reset the filter to All (iOS), got "${now}"`)
  }

  /**
   * Lead TC5799 (Android): a Pay search with no matches lists no payees; a one-letter query brings results back,
   * which proves the list loads. Read-only.
   */
  async verifyNoMatchSearchShowsNoResults() {
    await this.openPayeesSearch()
    const input = this.id('payees_input_search')
    const ibanRows = () => $$('//android.widget.TextView[string-length(@text) > 14 and translate(substring(@text,1,2),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","")="" and translate(substring(@text,3,2),"0123456789","")=""]')
    await browser.waitUntil(async () => (await ibanRows().length) > 0, { timeout: 15000, interval: 500, timeoutMsg: 'TC5799: Pay search lists no payees before searching' })
    await this.tap(input)
    const field = $('//android.widget.EditText')
    await field.setValue('zqxjvw')
    await browser.pause(2500)
    const left = await ibanRows().length
    const recent = await $('//*[@text="Recent Payees"]').isExisting().catch(() => false)
    console.log(`[TC5799] "zqxjvw": ${left} payee rows, Recent Payees shown=${recent}`)
    if (left > 0 || recent) throw new Error(`TC5799: a search with no matches should list nothing (rows ${left}, Recent Payees ${recent})`)
    await field.setValue('a')
    await browser.waitUntil(async () => (await ibanRows().length) > 0, { timeout: 10000, interval: 500, timeoutMsg: 'TC5799: a one-letter search should list payees again' })
    // Leave the query empty: a leftover "a" would hide phone-number contacts from later steps (TC3292).
    await this.tap(this.id('payees_button_inputSearchClearText')).catch(() => field.clearValue())
    await browser.pause(800)
    if (String(await field.getText().catch(() => '')).trim() === 'a') await field.clearValue().catch(() => {})
    await this.tap(this.id('payees_button_cancelSearch')).catch(() => browser.back())
    await browser.pause(1000)
  }

  private async selectedFilter() {
    for (const name of ['All', 'Accounts', 'Contacts'] as const) {
      if ((await this.filter(name).getAttribute('selected').catch(() => 'false')) === 'true') return name
    }
    return 'none'
  }

  /** TC3297: a non-default filter does not survive leaving and re-entering search; it resets to All. */
  async verifyFilterResetsOnReentry() {
    await this.openPayeesSearch()
    if ((await this.selectedFilter()) !== 'All') throw new Error(`TC3297: search should open on All, got ${await this.selectedFilter()}`)
    await this.tap(this.filter('Accounts'))
    await browser.waitUntil(async () => (await this.selectedFilter()) === 'Accounts', {
      timeout: 10000, interval: 500, timeoutMsg: 'TC3297: tapping Accounts did not select it',
    })
    const back = $('//*[@content-desc="Back" or @content-desc="Navigate up"]')
    if (await back.isDisplayed().catch(() => false)) await this.tap(back)
    else await browser.back()
    await this.payScreen.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Leaving search did not return to Pay' })
    await this.openPayeesSearch()
    const now = await this.selectedFilter()
    if (now !== 'All') throw new Error(`TC3297: re-entering search should reset the filter to All, got ${now}`)
  }

  /**
   * TC3292: tapping a phone contact that is not on Moneybase opens an SMS invite instead of a payment.
   * The message app opens with a draft; nothing is sent. Leaving the app may ask for the passcode again, so this runs last.
   */
  async verifyNonMoneybaseContactOpensInvite() {
    await this.openPayeesSearch()
    await this.tap(this.filter('Contacts'))
    // Moneybase users show a name (e.g. "Kertesz"); a phone-only row named by its number is not on Moneybase.
    // BrowserStack devices may instead list named contacts under "Other Contacts" (not on Moneybase).
    const contact = $('(//*[starts-with(@content-desc,"+") and string-length(@content-desc)>8 and not(contains(@content-desc," "))] | //*[@text="Other Contacts"]/following::*[@content-desc and string-length(@content-desc)>2][1])[1]')
    await contact.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC3292: no phone contact listed under Contacts' })
    await this.tap(contact)
    let pkg = 'com.moneybase.qa'
    const left = await browser.waitUntil(async () => {
      pkg = await browser.getCurrentPackage()
      return pkg !== 'com.moneybase.qa'
    }, { timeout: 10000, interval: 500 }).then(() => true).catch(() => false)
    if (left) {
      console.log(`[Payees] contact tap opened ${pkg}`)
      if (!/messag|mms|sms|android\.intentresolver|resolver|chooser/i.test(pkg)) throw new Error(`TC3292: contact tap opened ${pkg}, not an SMS invite`)
      await browser.activateApp('com.moneybase.qa')
      await browser.pause(2000)
      return
    }
    // Some builds show an in-app invite sheet first.
    const invite = $('//*[contains(@text,"Invite") or contains(@text,"invite") or contains(@text,"SMS")]')
    await invite.waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3292: tapping a non-Moneybase contact neither opened an SMS invite nor an invite prompt' })
    if (await $('//*[contains(@resource-id,"bankTransfer") or contains(@text,"Amount")]').isDisplayed().catch(() => false)) {
      throw new Error('TC3292: a non-Moneybase contact should not open a payment')
    }
  }

  private async swipeListUp() {
    const { width, height } = await browser.getWindowSize()
    await browser.action('pointer', { parameters: { pointerType: 'touch' } })
      .move({ x: Math.round(width / 2), y: Math.round(height * 0.75) }).down().pause(100)
      .move({ duration: 600, x: Math.round(width / 2), y: Math.round(height * 0.4) }).up().perform()
    await browser.pause(1000)
  }

  /**
   * TC3293 (Android counterpart): Delete on a beneficiary's details asks for confirmation before anything is
   * deleted, and Cancel keeps the beneficiary. Android's sheet does not name the beneficiary. Confirm is never tapped.
   */
  /** Lead TC3293 (iOS 2.26): Delete on a beneficiary asks for confirmation; only Cancel is tapped, so nothing is deleted. */
  async verifyDeleteBeneficiaryNeedsConfirmationIOS(name: string) {
    await this.openPayeesSearchIOS()
    await this.searchFieldIOS.setValue(name.split(' ')[0])
    await browser.pause(2000)
    const hit = $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${name}"`)
    await hit.waitForExist({ timeout: 15000, timeoutMsg: `TEST_PRECONDITION: ${name} is not in Pay search (iOS)` })
    await hit.click()
    const del = $('~beneficiaryDetails_button_delete')
    await del.waitForExist({ timeout: 15000, timeoutMsg: `Beneficiary details for ${name} did not open (iOS)` })
    await del.click()
    const confirmText = $('-ios predicate string:label CONTAINS[c] "Are you sure" AND label CONTAINS[c] "delete"')
    await confirmText.waitForExist({ timeout: 10000, timeoutMsg: 'TC3293: Delete did not ask for confirmation (iOS)' })
    const texts = [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]*)"/g)].map((m) => m[1])
    console.log(`[TC3293] iOS confirmation: ${texts.filter((t) => /delete|sure|confirm|cancel/i.test(t)).join(' | ')}`)
    // iOS 2.26 shows an action sheet "Delete Beneficiary" with Delete and Cancel. Its Delete is a second "Delete"
    // besides the details action; it is never tapped.
    const deletes = await $$('-ios predicate string:label == "Delete" OR label == "Confirm"').length
    if (!texts.includes('Delete Beneficiary') || deletes < 2) throw new Error(`TC3293: the confirmation has no Confirm/Delete action (iOS; ${deletes} Delete labels)`)
    const cancel = $('-ios predicate string:label == "Cancel" AND type IN {"XCUIElementTypeButton", "XCUIElementTypeOther", "XCUIElementTypeStaticText"}')
    await cancel.waitForExist({ timeout: 5000, timeoutMsg: 'TC3293: the confirmation has no Cancel (iOS)' })
    await cancel.click()
    await confirmText.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC3293: Cancel did not close the confirmation (iOS)' })
    await del.waitForExist({ timeout: 10000, timeoutMsg: 'TC3293: after Cancel the beneficiary details should still be open (iOS)' })
    await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${name}"`).waitForExist({ timeout: 5000, timeoutMsg: `TC3293: ${name} should be kept after Cancel (iOS)` })
    console.log(`[TC3293] iOS Cancel kept ${name}`)
  }

  async verifyDeleteBeneficiaryNeedsConfirmation(name: string) {
    if (!(await this.payScreen.isDisplayed().catch(() => false))) {
      await this.tap(this.id('navigation_button_pay'))
      await this.payScreen.waitForDisplayed({ timeout: 20000, timeoutMsg: 'Pay did not open' })
    }
    const row = $(`//*[@content-desc="${name}"]`)
    for (let i = 0; i < 4 && !(await row.isDisplayed().catch(() => false)); i += 1) await this.swipeListUp()
    await this.tap(row)
    const details = this.id('beneficiaryDetails_screen')
    await details.waitForDisplayed({ timeout: 15000, timeoutMsg: `Beneficiary details for ${name} did not open` })
    await this.tap(this.id('beneficiaryDetails_button_delete'))
    await $('//*[@text="Delete Beneficiary"]').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3293: Delete did not ask for confirmation' })
    await $('//*[@text="Are you sure you want to delete this beneficiary?"]').waitForDisplayed({ timeout: 5000 })
    await $('//*[@text="Confirm"]').waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC3293: the confirmation has no Confirm action' })
    await this.tap($('//*[@text="Cancel"]'))
    await $('//*[@text="Delete Beneficiary"]').waitForDisplayed({ reverse: true, timeout: 10000, timeoutMsg: 'TC3293: Cancel did not close the confirmation' })
    await details.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3293: after Cancel the beneficiary details should still be open' })
    await $(`//*[@text="${name}"]`).waitForDisplayed({ timeout: 5000, timeoutMsg: `TC3293: ${name} should be kept after Cancel` })
    await this.tap(this.id('beneficiaryDetails_button_back'))
    await this.payScreen.waitForDisplayed({ timeout: 15000 })
    await row.waitForExist({ timeout: 10000, timeoutMsg: `TC3293: ${name} disappeared from Pay after Cancel` })
  }
}

export default new PayeesSearchPage()
