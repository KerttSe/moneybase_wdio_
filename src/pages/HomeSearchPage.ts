import BasePage from './BasePage'
import HomeScreenPage from './HomeScreenPage'
import { $, browser } from '@wdio/globals'

class HomeSearchPage extends BasePage {
  private get searchInput() {
    if (browser.isAndroid) {
      return $('(//*[@resource-id="home_input_search" or @resource-id="com.moneybase.qa:id/home_input_search"] | //*[@content-desc="Search"]/ancestor::*[@clickable="true"][1] | //android.widget.TextView[@text="Search"]/ancestor::*[@clickable="true"][1])[1]')
    }
    return $('//XCUIElementTypeNavigationBar[@name="Home"]//XCUIElementTypeSearchField[@name="Search" or @label="Search"] | //*[@name="home_screen_view"]//XCUIElementTypeSearchField[@name="Search" or @label="Search"]')
  }

  private get androidEditText() {
    return $('(//android.widget.EditText)[1]')
  }

  private searchResult(name: string) {
    const literal = `concat('${name.split("'").join(`',"'",'`)}','')`
    const resultTypes = browser.isIOS
      ? 'self::XCUIElementTypeStaticText or self::XCUIElementTypeButton or self::XCUIElementTypeCell'
      : 'self::android.widget.TextView or self::android.view.View'
    // The search input contains the same query, so it must never count as a result.
    if (browser.isIOS) {
      // Results can prefix the name, for example "To <name>".
      return $(`//*[(${resultTypes}) and (contains(@label,${literal}) or contains(@name,${literal}))]`)
    }
    if (browser.isAndroid) {
      // Android lists transaction results as "To <name>".
      return $(`//*[@resource-id="appSearch_screen" or contains(@resource-id,"appSearch_screen")]//*[(${resultTypes}) and contains(@text,${literal})]`)
    }
    return $(`//*[(${resultTypes}) and (normalize-space(@text)=${literal} or normalize-space(@content-desc)=${literal} or normalize-space(@label)=${literal})]`)
  }

  private async revealSearchInput() {
    if (await this.searchInput.isDisplayed().catch(() => false)) return

    const { width, height } = await browser.getWindowRect()
    const x = Math.round(width * 0.5)

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await browser.performActions([
        {
          type: 'pointer',
          id: `finger-home-search-${attempt}`,
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y: Math.round(height * 0.35) },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 100 },
            { type: 'pointerMove', duration: 500, x, y: Math.round(height * 0.78) },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      await browser.releaseActions().catch(() => {})
      await browser.pause(500)
      if (await this.searchInput.isDisplayed().catch(() => false)) return
    }
  }

  public async verifySearchVisibilityOnScroll() {
    await this.revealSearchInput()
    await this.searchInput.waitForDisplayed({ timeout: 10000 })
    const { width, height } = await browser.getWindowRect()
    const x = Math.round(width / 2)
    await browser.performActions([{
      type: 'pointer',
      id: 'finger-home-search-hide',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x, y: Math.round(height * 0.78) },
        { type: 'pointerDown', button: 0 },
        { type: 'pointerMove', duration: 160, x, y: Math.round(height * 0.24) },
        { type: 'pointerUp', button: 0 },
      ],
    }])
    await browser.releaseActions()
    await this.searchInput.waitForDisplayed({ reverse: true, timeout: 5000 })
    await this.revealSearchInput()
    await this.searchInput.waitForDisplayed({ timeout: 10000 })
  }

  private async typeIntoSearch(value: string) {
    const input = await this.searchInput
    await input.click()
    await browser.pause(300)

    if (browser.isIOS) {
      await input.clearValue().catch(() => {})
      await input.setValue(value).catch(async () => {
        await browser.execute('mobile: type', { text: value })
      })
      return
    }

    await browser.pause(350)
    const editTextVisible = await this.androidEditText.isDisplayed().catch(() => false)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const target: WebdriverIO.Element = (editTextVisible ? await this.androidEditText : input) as any

    await target.click().catch(() => {})
    await target.clearValue().catch(() => {})
    await target.addValue(value).catch(async () => {
      await browser.execute('mobile: shell', {
        command: 'input',
        args: ['text', value.replace(/ /g, '%s')],
      })
    })
  }

  private get activeSearchField() {
    return browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeSearchField" AND (name == "Search" OR label == "Search" OR visible == 1)')
      : this.androidEditText
  }

  private searchSection(title: string) {
    return browser.isIOS
      ? $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label ==[c] "${title}"`)
      : $(`//*[@text="${title}" or @content-desc="${title}"]`)
  }

  private async dismissSearch() {
    if (await browser.isKeyboardShown()) await browser.hideKeyboard().catch(() => {})
    const cancel = browser.isIOS ? $('~Cancel') : $('//*[@text="Cancel" or @content-desc="Cancel search"]')
    if (await cancel.isDisplayed()) await this.tap(cancel)
    else if (browser.isAndroid && await this.activeSearchField.isDisplayed()) await browser.back()
    await HomeScreenPage.waitForHomeLoaded()
  }

  /** TC2952: a result section with more than 5 rows shows 5 and a "See N more" control that expands it. */
  public async verifyLongSectionCollapses() {
    if (!browser.isAndroid) return
    await this.dismissSearch()
    await HomeScreenPage.ensureIndividualAccount()
    await this.revealSearchInput()
    await this.tap(this.searchInput, 10000)
    const field = $('//*[contains(@resource-id,"appSearch_input")]')
    await field.waitForDisplayed({ timeout: 10000 })
    await field.clearValue()
    await field.setValue('eur')
    await browser.hideKeyboard().catch(() => {})
    await this.searchSection('Instruments').waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC2952: "eur" returned no results' })
    await browser.pause(2000)
    // Instruments come first (not collapsed on Android) and push the collapsed Transactions section below the fold.
    const seeMore = $('//*[starts-with(@text,"See ") and contains(@text," more")]')
    const { width, height } = await browser.getWindowSize()
    for (let i = 0; i < 6 && !(await seeMore.isDisplayed().catch(() => false)); i += 1) {
      await browser.action('pointer', { parameters: { pointerType: 'touch' } })
        .move({ x: Math.round(width / 2), y: Math.round(height * 0.75) }).down().pause(100)
        .move({ duration: 500, x: Math.round(width / 2), y: Math.round(height * 0.35) }).up().perform()
      await browser.pause(1000)
    }
    await seeMore.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2952: a long Transactions section should show "See N more"' })
    const hidden = Number(((await seeMore.getText()).match(/\d+/) || ['0'])[0])
    if (!(hidden > 0)) throw new Error(`TC2952: "${await seeMore.getText()}" should name how many rows are hidden`)
    await this.tap(seeMore)
    // Expanded: "See N more" gives way to the hidden rows, with "Show less" at the end of the long list.
    await seeMore.waitForDisplayed({ reverse: true, timeout: 10000, timeoutMsg: 'TC2952: tapping "See N more" did not expand the section' })
    console.log(`[Home Search] the collapsed section hid ${hidden} rows and expanded on tap`)
    await this.dismissSearch()
  }

  /** TC5726: a query with no matches shows no result groups (after a matching query proved results load). */
  public async verifyNoMatchSearchShowsNoGroups() {
    await this.dismissSearch()
    await HomeScreenPage.ensureIndividualAccount()
    await this.revealSearchInput()
    await this.tap(this.searchInput, 10000)
    const field = this.activeSearchField
    await field.waitForDisplayed({ timeout: 10000 })
    await field.clearValue().catch(() => {})
    await field.setValue('bmw')
    await this.searchSection('Instruments').waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5726: "bmw" should return an Instruments group' })
    await field.clearValue().catch(() => {})
    await field.setValue('zqxjvw')
    await browser.pause(4000)
    const groups = (await this.sectionTitles()).filter(t => t !== 'Recent')
    console.log(`[Home Search] "zqxjvw" groups: ${groups.join(', ') || 'none'}`)
    if (groups.length) throw new Error(`TC5726: a search with no matches should show no result groups (got ${groups.join(', ')})`)
    await this.dismissSearch()
  }

  public async verifySearchQueryRules() {
    await this.dismissSearch()
    await HomeScreenPage.ensureIndividualAccount()
    await this.revealSearchInput()
    await this.tap(this.searchInput, 10000)
    const field = this.activeSearchField
    await field.waitForDisplayed({ timeout: 10000 })
    await field.clearValue()

    // Search history depends on the account, so its absence is logged and never fails the run.
    const historyShown = await this.searchSection('Recent').isDisplayed().catch(() => false)
    console.log(`[Home Search] Recent search history shown: ${historyShown}`)

    const instruments = this.searchSection('Instruments')
    const crypto = this.searchSection('Crypto')
    for (const query of ['b', 'bm']) {
      await field.setValue(query)
      await browser.pause(1100)
      if (await instruments.isDisplayed() || await crypto.isDisplayed()) {
        throw new Error(`TC2950: remote result sections should be hidden for ${query.length} characters`)
      }
    }

    await field.setValue('bmw')
    await instruments.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC2951: BMW should trigger an Instruments result' })
    const bmw = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH[c] "Bmw" OR label CONTAINS[c] "Bayerische Motoren Werke")')
      : $('//*[translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="bmw" or contains(@text,"Bayerische Motoren Werke")]')
    await bmw.waitForDisplayed({ timeout: 10000 })
  }

  public async verifyBusinessHomeSearchScope() {
    await this.dismissSearch()
    await HomeScreenPage.ensureBusinessAccount()
    await HomeScreenPage.waitForHomeLoaded()

    const stats = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeButton" AND (name CONTAINS[c] "statistics" OR label ==[c] "Statistics")')
      : $('//*[contains(@resource-id,"statistics") or @content-desc="Statistics"]')
    if (await stats.isDisplayed()) throw new Error('TC3051: Statistics should be hidden on Business Home')

    await this.revealSearchInput()
    await this.tap(this.searchInput, 10000)
    const field = this.activeSearchField
    await field.setValue('bmw')
    await this.searchSection('Instruments').waitForDisplayed({ timeout: 15000 })
    await field.setValue('cat')
    await browser.pause(1100)
    for (const section of ['Beneficiaries', 'P2P', 'Crypto']) {
      if (await this.searchSection(section).isDisplayed()) {
        throw new Error(`TC3051: ${section} should not appear in Business Home search`)
      }
    }
  }

  public async verifyHomeSearch() {
    await this.dismissIOSAlerts()
    await HomeScreenPage.waitForHomeLoaded()
    await HomeScreenPage.ensureIndividualAccount()
    await HomeScreenPage.waitForHomeLoaded()
    await this.dismissIOSAlerts()

    const name = await HomeScreenPage.readHomeSearchPayeeName()
    await this.revealSearchInput()
    await this.searchInput.waitForDisplayed({ timeout: 15000 })
    await this.typeIntoSearch(name)
    await this.activeSearchField.waitForDisplayed({ timeout: 10000 })
    await HomeScreenPage.recentPayeesSection.waitForDisplayed({ reverse: true, timeout: 10000 })
    await HomeScreenPage.recentActivityHeader.waitForDisplayed({ reverse: true, timeout: 10000 })

    await this.searchResult(name).waitForDisplayed({
      timeout: 15000,
      timeoutMsg: 'Search must return the recipient read from Recent Payees or Recent Activity on Home',
    })
  }

  /* ---------- search scope per account and the Recent section (Android) ---------- */

  private get appSearchInput() { return $('//*[contains(@resource-id,"appSearch_input")]') }

  private async openAppSearch(query = '') {
    if (!(await this.appSearchInput.isDisplayed().catch(() => false))) {
      await HomeScreenPage.waitForHomeLoaded()
      await this.revealSearchInput()
      await this.tap(this.searchInput, 10000)
      await this.appSearchInput.waitForDisplayed({ timeout: 10000, timeoutMsg: 'App search did not open' })
    }
    await this.appSearchInput.clearValue().catch(() => {})
    if (query) await this.appSearchInput.setValue(query)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(2500)
  }

  private async closeAppSearch() {
    const avatar = $('//*[contains(@resource-id,"home_button_userAvatar")]')
    for (let i = 0; i < 3 && !(await avatar.isDisplayed().catch(() => false)); i += 1) {
      await browser.hideKeyboard().catch(() => {})
      const cancel = $('//*[contains(@resource-id,"appSearch_button_cancel")]')
      if (await cancel.isDisplayed().catch(() => false)) await this.tap(cancel)
      else if (await this.appSearchInput.isDisplayed().catch(() => false)) await browser.back()
      await browser.pause(1500)
    }
    await avatar.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Home did not come back after closing search' })
  }

  private async sectionTitles() {
    const titles = ['Recent', 'Beneficiaries', 'Contacts', 'Friends on Moneybase', 'Transactions', 'Instruments', 'Crypto']
    const shown: string[] = []
    for (const t of titles) if (await this.searchSection(t).isDisplayed().catch(() => false)) shown.push(t)
    return shown
  }

  /**
   * TC2958: retail search includes beneficiaries; business search is limited to recent, transactions and instruments.
   * Android puts crypto inside Instruments, so beneficiaries are the observable difference.
   */
  public async verifySearchScopeRetailVsBusiness() {
    if (browser.isIOS) {
      // iOS: the same search field and section titles that homeSearch / homeSearch.business pass with.
      const query = async () => {
        await HomeScreenPage.waitForHomeLoaded()
        await this.revealSearchInput()
        await this.tap(this.searchInput, 10000)
        await this.activeSearchField.setValue('ma')
        await browser.pause(2500)
      }
      await HomeScreenPage.ensureIndividualAccount()
      await query()
      // iOS lists beneficiaries as rows with an IBAN (e.g. "Bank Beneficiary … MT96 MMEB …") without a
      // "Beneficiaries" section title; check the IBAN rows, as Android does.
      const ibanRow = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^[A-Z]{2}[0-9]{2}[ A-Z0-9]{16,}$"')
      await ibanRow.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC2958: retail search for "ma" should list beneficiaries (rows with an IBAN)' })
      console.log(`[Home Search] retail "ma" sections: ${(await this.sectionTitles()).join(', ')}`)
      await this.dismissSearch()

      await HomeScreenPage.ensureBusinessAccount()
      await query()
      await this.searchSection('Instruments').waitForDisplayed({ timeout: 15000 }).catch(() => {})
      const business = await this.sectionTitles()
      console.log(`[Home Search] business "ma" sections: ${business.join(', ')}`)
      if (business.includes('Beneficiaries') || await ibanRow.isDisplayed().catch(() => false)) throw new Error('TC2958: business search should not list beneficiaries')
      const extra = business.filter((t) => !['Recent', 'Transactions', 'Instruments'].includes(t))
      if (extra.length) throw new Error(`TC2958: business search should be limited to Recent, Transactions and Instruments, also showed [${extra.join(', ')}]`)
      await this.dismissSearch()
      await HomeScreenPage.ensureIndividualAccount()
      return
    }
    const iban = $('//*[starts-with(@text,"MT") and string-length(@text)>25]')
    await HomeScreenPage.ensureIndividualAccount()
    await this.openAppSearch('ma')
    await iban.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC2958: retail search for "ma" should list beneficiaries (rows with an IBAN)' })
    console.log(`[Home Search] retail "ma" sections: ${(await this.sectionTitles()).join(', ')} + beneficiaries`)
    await this.closeAppSearch()

    await HomeScreenPage.ensureBusinessAccount()
    await this.openAppSearch('ma')
    await this.searchSection('Instruments').waitForDisplayed({ timeout: 15000 }).catch(() => {})
    if (await iban.isDisplayed().catch(() => false)) throw new Error('TC2958: business search should not list beneficiaries')
    const business = await this.sectionTitles()
    console.log(`[Home Search] business "ma" sections: ${business.join(', ')}`)
    const extra = business.filter((t) => !['Recent', 'Transactions', 'Instruments'].includes(t))
    if (extra.length) throw new Error(`TC2958: business search should be limited to Recent, Transactions and Instruments, also showed [${extra.join(', ')}]`)
    await this.closeAppSearch()
    await HomeScreenPage.ensureIndividualAccount()
  }

  /**
   * Lead TC5725 (iOS 2.26): a result picked from Home search is added to "Recent" (shown when the search field is
   * emptied), and Clear All empties it ("Empty list"). Only the app's local search history changes.
   */
  public async verifyRecentSearchesIOS(query: string) {
    await this.revealSearchInput()
    await this.typeIntoSearch(query)
    await browser.pause(3000)
    const hit = $(`-ios predicate string:(type == "XCUIElementTypeCell" AND label CONTAINS "${query}") OR (type == "XCUIElementTypeStaticText" AND label CONTAINS "${query}" AND NOT (label BEGINSWITH "To ") AND NOT (label BEGINSWITH "From "))`)
    const row = (await hit.isExisting().catch(() => false)) ? hit : $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS "${query}"`)
    await row.waitForExist({ timeout: 15000, timeoutMsg: `TEST_PRECONDITION: TC5725: searching "${query}" found nothing to pick (iOS)` })
    await this.tap(row)
    await $('//XCUIElementTypeNavigationBar').waitForExist({ timeout: 15000 })
    await browser.pause(2000)
    await this.tap($('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]'))
    await browser.pause(2500)
    const field = $('-ios predicate string:type == "XCUIElementTypeSearchField"')
    await field.waitForExist({ timeout: 10000, timeoutMsg: 'TC5725: back from the result did not return to the search (iOS)' })
    await field.clearValue().catch(() => {})
    await browser.pause(2000)
    const recent = this.searchSection('Recent')
    const clearAll = $('-ios predicate string:label ==[c] "Clear All" OR name ==[c] "Clear All"')
    const recentShown = await recent.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
    const clearShown = await clearAll.isExisting().catch(() => false)
    console.log(`[Home Search] TC5725 iOS after picking a "${query}" result and emptying the search: Recent=${recentShown} Clear All=${clearShown}`)
    if (!recentShown || !clearShown) throw new Error(`TC5725: the picked "${query}" result did not appear under Recent with Clear All (iOS)`)
    await this.tap(clearAll)
    const emptied = await browser.waitUntil(async () =>
      (await $('-ios predicate string:label == "Empty list"').isExisting().catch(() => false)) || !(await clearAll.isExisting().catch(() => false)),
    { timeout: 10000, interval: 500 }).then(() => true).catch(() => false)
    const recentAfter = await recent.isExisting().catch(() => false)
    console.log(`[Home Search] TC5725 iOS after Clear All: emptied=${emptied} Recent header=${recentAfter}`)
    if (!emptied) throw new Error('TC5725: Clear All did not empty Recent (iOS)')
    await this.dismissSearch().catch(() => {})
  }
}

export default HomeSearchPage
