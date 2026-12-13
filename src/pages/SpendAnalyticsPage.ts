import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import HomeScreenPage from './HomeScreenPage'

/**
 * Covers the Spend Analytics card on Home and its details screen
 * (HS-SA-1.3 through HS-SA-1.7). HS-SA-1.1 (Home loaded) and HS-SA-1.2
 * (Spend Analytics section visible) are covered by HomeScreenPage.
 *
 * None of the elements below have a resource-id — confirmed via real device
 * page source — so every locator is text/structure based.
 */
class SpendAnalyticsPage extends BasePage {
  /* =========================
   * iOS: Analytics screen
   * Entry: ~ic statistics NavBar button on Home (may be enabled=false at capture time — retry)
   * NavBar: name="Analytics" | BackButton: name="BackButton"
   * Spent amount: StaticText sibling of "Spent" inside the header cell
   * Period label: "This Month" / "This Week" / etc. + chevron.down image in the selector row
   * Spend Details header: name="Spend Details"
   * Empty state: name="No transactions in this period"
   * ========================= */

  private get statisticsBtnIOS() {
    return $('~ic statistics')
  }

  private get spendAnalyticsSectionIOS() {
    return $('~home_section_spendAnalytics')
  }

  private get spendAnalyticsTextIOS() {
    return $('-ios predicate string:label CONTAINS "Spend Analytics" OR name CONTAINS "Spend Analytics"')
  }

  private get spendAnalyticsCardIOS() {
    return $('//XCUIElementTypeStaticText[@name="Spend Analytics"]/ancestor::XCUIElementTypeCell/following-sibling::XCUIElementTypeCell[1]')
  }

  private get currentAmountHomeIOS() {
    return $('//XCUIElementTypeStaticText[@name="Spend Analytics"]/following::XCUIElementTypeStaticText[contains(@name,"€") or contains(@label,"€") or contains(@name,"$") or contains(@label,"$") or contains(@name,"£") or contains(@label,"£")][1]')
  }

  private get analyticsNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Analytics" or @name="Spend Analytics" or @name="Statistics"]')
  }

  private get analyticsBackButtonIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Analytics"]//XCUIElementTypeButton[@name="Home" or @label="Home" or @name="BackButton" or @label="Back"]')
  }

  // The amount StaticText next to "Spent" in the header (e.g. "0,00 €" or "€684.91")
  private get spentAmountIOS() {
    return $(
      '//XCUIElementTypeOther[XCUIElementTypeStaticText[@name="Spent"]]//XCUIElementTypeStaticText[not(@name="Spent")]'
    )
  }

  // Period label StaticText inside the selector row ("This Month", "This Week", "Yearly" etc.)
  private get periodLabelIOS() {
    return $(
      '-ios predicate string:name == "This Month" OR name == "This Week" OR name == "This Year" OR name == "Last Month" OR name == "Monthly" OR name == "Weekly" OR name == "Yearly"'
    )
  }

  // The XCUIElementTypeOther that is the direct parent of both the period StaticText and chevron.down image
  private get periodSelectorRowIOS() {
    return $(
      '//XCUIElementTypeOther[XCUIElementTypeStaticText[contains(@name,"This ") or contains(@name,"Last ") or contains(@name,"Monthly") or contains(@name,"Weekly") or contains(@name,"Yearly")]][XCUIElementTypeImage[@name="chevron.down"]]'
    )
  }

  private get spendDetailsHeaderIOS() {
    return $('~Spend Details')
  }

  private get noTransactionsIOS() {
    return $('~No transactions in this period')
  }

  // Category cells below "Spend Details" (present when period has transactions)
  private get categoryBreakdownRowsIOS() {
    return $$(
      '//XCUIElementTypeStaticText[@name="Spend Details"]/following::XCUIElementTypeCell'
    )
  }

  private periodOptionIOS(period: 'Weekly' | 'Monthly' | 'Yearly') {
    return $(`~${period}`)
  }

  // "Set Period" confirm button (or equivalent) in the period picker bottom sheet
  private get setPeriodBtnIOS() {
    return $(
      '-ios predicate string:name == "Set Period" OR name == "Apply" OR name == "Confirm" OR name == "Done"'
    )
  }

  private async scrollDownIOS() {
    const { width, height } = await browser.getWindowRect()
    const x = Math.round(width * 0.5)

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x, y: Math.round(height * 0.75) },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 150 },
          { type: 'pointerMove', duration: 450, x, y: Math.round(height * 0.32) },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
    await browser.pause(600)
  }

  private async findSpendAnalyticsEntryIOS() {
    const candidates = [this.spendAnalyticsCardIOS, this.spendAnalyticsSectionIOS, this.spendAnalyticsTextIOS, this.statisticsBtnIOS]

    for (let scroll = 0; scroll <= 5; scroll += 1) {
      for (const candidate of candidates) {
        const exists = await candidate.isExisting().catch(() => false)
        if (exists) return candidate
      }

      await this.scrollDownIOS()
    }

    throw new Error('Spend Analytics entry did not appear on Home screen (iOS)')
  }

  private async tapElementCenterIOS(el: WebdriverIO.Element) {
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: tap', {
      x: location.x + Math.round(size.width / 2),
      y: location.y + Math.round(size.height / 2),
    })
  }

  private async openAnalyticsScreenIOS() {
    const alreadyOpen = await this.analyticsNavBarIOS.isExisting().catch(() => false)
    if (alreadyOpen) return

    await HomeScreenPage.waitForHomeLoaded()

    await browser.waitUntil(
      async () => {
        const entry = await this.findSpendAnalyticsEntryIOS().catch(() => null)
        if (entry) {
          await this.tapElementCenterIOS(entry as unknown as WebdriverIO.Element).catch(async () => {
            await entry.click().catch(() => {})
          })
          // New iOS build: "Spend Analytics" is only a section header; the card below it opens Analytics.
          if (!await this.analyticsNavBarIOS.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) {
            const card = $('//XCUIElementTypeStaticText[@name="Spend Analytics"]/following::XCUIElementTypeCell[1]')
            // 2.26: the card's "This Month" line sits under the tab bar (header at y≈736, card at y≈804);
            // scroll that line into view and tap it, since tapping the header alone opens nothing.
            const thisMonth = $('//XCUIElementTypeStaticText[@name="Spend Analytics"]/following::XCUIElementTypeStaticText[@name="This Month"][1]')
            if (await thisMonth.isExisting().catch(() => false)) {
              if (!await thisMonth.isDisplayed().catch(() => false)) {
                await browser.execute('mobile: scroll', { predicateString: 'name == "This Month"', toVisible: true })
                  .catch(() => this.scrollDownIOS().catch(() => {}))
              }
              await this.tapElementCenterIOS(thisMonth as unknown as WebdriverIO.Element).catch(() => {})
            } else if (await card.isExisting().catch(() => false)) {
              // The card sits just below the fold under its header; scroll it into view first.
              if (!await card.isDisplayed().catch(() => false)) await this.scrollDownIOS().catch(() => {})
              await this.tapElementCenterIOS(card as unknown as WebdriverIO.Element).catch(() => {})
            }
          }
        }

        return this.analyticsNavBarIOS.isExisting().catch(() => false)
      },
      { timeout: 30000, interval: 1500, timeoutMsg: 'Analytics screen did not open from Home Spend Analytics entry (iOS)' }
    )
  }

  private iosPeriodMatches(label: string, period: 'Weekly' | 'Monthly' | 'Yearly') {
    const normalized = label.toLowerCase()
    if (period === 'Weekly') return normalized.includes('week') || normalized.includes('weekly')
    if (period === 'Monthly') return normalized.includes('month') || normalized.includes('monthly')
    return normalized.includes('year') || normalized.includes('yearly')
  }

  /* =========================
   * ANDROID: Spend Analytics card (Home)
   * ========================= */

  // The tappable card on Home: a clickable View whose child TextView starts with "This " (e.g. "This Month").
  private get cardAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[starts-with(@text,"This ")]]')
  }

  private get statisticsBtnAndroid() {
    return $('(//*[contains(@resource-id,"home_button_spendAnalytics")]/ancestor-or-self::*[@clickable="true"][1] | //*[@content-desc="ic statistics" or @content-desc="Statistics" or @content-desc="Analytics" or contains(@resource-id,"home_button_statistics") or contains(@resource-id,"home_button_analytics") or contains(@resource-id,"statistics") or contains(@resource-id,"analytics")])[1]')
  }

  // The big amount (e.g. "€684.91") and the period label ("This Month") are siblings
  // inside the same clickable card — the amount is the preceding sibling of the label.
  private get currentAmountAndroid() {
    return $('//android.widget.TextView[starts-with(@text,"This ")]/preceding-sibling::android.widget.TextView[1]')
  }

  private get lastMonthAndroid() {
    return $('android=new UiSelector().textStartsWith("Last Month:")')
  }

  /* =========================
   * ANDROID: Spend Analytics details screen (opened by tapping the Home card)
   * ========================= */

  private get screenTitleAndroid() {
    return $('android=new UiSelector().text("Analytics")')
  }

  // Period label (e.g. "This Week" / "This Month") — the TextView inside the
  // clickable row that immediately follows the "Spent" label on this screen.
  private get periodLabelAndroid() {
    return $(
      '//android.widget.TextView[@text="Spent"]/following-sibling::android.view.View[@clickable="true"][1]/android.widget.TextView'
    )
  }

  private get periodRowAndroid() {
    return $('//android.widget.TextView[@text="Spent"]/following-sibling::android.view.View[@clickable="true"][1]')
  }

  private get spentAmountAndroid() {
    return $('(//android.widget.TextView[@text="Spent"]/following::android.widget.TextView[contains(@text,"€") or contains(@text,"$") or contains(@text,"£")][1] | //android.widget.TextView[contains(@text,"€") or contains(@text,"$") or contains(@text,"£")][1])[1]')
  }

  private get spendDetailsHeaderAndroid() {
    return $('android=new UiSelector().text("Spend Details")')
  }

  // Category breakdown rows: clickable Views containing a "<N> Transaction(s)" TextView.
  private get categoryBreakdownRowsAndroid() {
    return $$('//android.view.View[@clickable="true"][.//android.widget.TextView[contains(@text,"Transaction")]]')
  }

  // Empty state shown under "Spend Details" when the selected period has no transactions.
  private get noTransactionsEmptyStateAndroid() {
    return $('android=new UiSelector().textContains("No transactions")')
  }

  /* =========================
   * ANDROID: "Select Period" bottom sheet
   * ========================= */

  private get selectPeriodTitleAndroid() {
    return $('android=new UiSelector().text("Select Period")')
  }

  private get weeklyTabAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Weekly"]]')
  }

  private get monthlyTabAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Monthly"]]')
  }

  private get yearlyTabAndroid() {
    return $('//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Yearly"]]')
  }

  private get setPeriodBtnAndroid() {
    return $('android=new UiSelector().text("Set Period")')
  }

  /* =========================
   * FLOW methods
   * ========================= */

  /** HS-SA-1.3: current period spend amount shown on the Spend Analytics card / details screen. */
  public async getCurrentAmount(): Promise<string> {
    if (browser.isIOS) {
      await HomeScreenPage.waitForHomeLoaded()
      await this.findSpendAnalyticsEntryIOS()
      await this.currentAmountHomeIOS.waitForExist({ timeout: 10000 })
      const label = await this.currentAmountHomeIOS.getAttribute('label').catch(() => '')
      return (label || (await this.currentAmountHomeIOS.getAttribute('name').catch(() => ''))).trim()
    }
    await HomeScreenPage.verifySpendAnalytics()
    const amountShown = await this.currentAmountAndroid.waitForDisplayed({ timeout: 5000 }).catch(() => false)
    if (amountShown) return (await this.currentAmountAndroid.getText()).trim()

    await this.openDetails()
    await this.spentAmountAndroid.waitForDisplayed({ timeout: 10000 })
    return (await this.spentAmountAndroid.getText()).trim()
  }

  /**
   * HS-SA-1.4: previous month spend on the Home card (e.g. "Last Month: €132.00").
   * iOS does not expose a last-month comparison — the caller should skip this test on iOS.
   */
  public async getLastMonthAmount(): Promise<string | null> {
    if (browser.isIOS) throw new Error('getLastMonthAmount: not available on iOS — skip this test on iOS')
    await HomeScreenPage.verifySpendAnalytics()
    const shown = await this.lastMonthAndroid.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)
    if (!shown) return null
    return (await this.lastMonthAndroid.getText()).trim()
  }

  /** HS-SA-1.5: open Spend Analytics details and confirm the Analytics screen loaded. */
  public async openDetails() {
    if (browser.isIOS) {
      await this.openAnalyticsScreenIOS()
      return
    }
    await HomeScreenPage.verifySpendAnalytics()
    const cardShown = await this.cardAndroid.waitForDisplayed({ timeout: 5000 }).catch(() => false)
    if (cardShown) {
      await this.tap(this.cardAndroid)
    } else {
      await this.statisticsBtnAndroid.waitForExist({ timeout: 10000 })
      await this.tap(this.statisticsBtnAndroid)
    }
    await this.screenTitleAndroid.waitForDisplayed({ timeout: 15000 })
  }

  /** Test isolation helper: if the Analytics details screen is still open, back out of it. */
  public async closeDetailsIfOpen() {
    if (browser.isIOS) {
      const onAnalytics = await this.analyticsNavBarIOS.isExisting().catch(() => false)
      if (!onAnalytics) return

      const backShown = await this.analyticsBackButtonIOS.isExisting().catch(() => false)
      if (backShown) {
        await this.tapElementCenterIOS(this.analyticsBackButtonIOS as unknown as WebdriverIO.Element).catch(async () => {
          await this.tap(this.analyticsBackButtonIOS).catch(() => {})
        })
      }

      let closed = await this.analyticsNavBarIOS.waitForExist({ timeout: 5000, reverse: true }).then(() => true).catch(() => false)
      if (!closed) {
        await browser.execute('mobile: tap', { x: 38, y: 75 }).catch(() => {})
        closed = await this.analyticsNavBarIOS.waitForExist({ timeout: 5000, reverse: true }).then(() => true).catch(() => false)
      }

      if (!closed) {
        await browser.back().catch(() => {})
        await this.analyticsNavBarIOS.waitForExist({ timeout: 5000, reverse: true }).catch(() => {})
      }
      return
    }
    const onDetails = await this.screenTitleAndroid.isDisplayed().catch(() => false)
    if (!onDetails) return
    await browser.pressKeyCode(4).catch(() => {})
    await this.screenTitleAndroid.waitForDisplayed({ timeout: 5000, reverse: true }).catch(() => {})
  }

  /**
   * HS-SA-1.6: verify the category breakdown list is present with at least one valid row.
   * Returns 0 (without throwing) when the period legitimately has no transactions —
   * the app shows a "No transactions" empty state instead of category rows in that case,
   * and the caller is expected to skip the check rather than fail it.
   */
  public async verifyCategoryBreakdown(): Promise<number> {
    if (browser.isIOS) {
      await this.spendDetailsHeaderIOS.waitForExist({ timeout: 10000 })
      const hasEmptyState = await this.noTransactionsIOS.isExisting().catch(() => false)
      if (hasEmptyState) return 0

      const rows = await this.categoryBreakdownRowsIOS
      const rowCount = await rows.length
      if (rowCount === 0) {
        const emptyCheck = await this.noTransactionsIOS.isExisting().catch(() => false)
        if (emptyCheck) return 0
        throw new Error('verifyCategoryBreakdown: no category rows found under Spend Details (iOS)')
      }
      return rowCount
    }
    await this.spendDetailsHeaderAndroid.waitForDisplayed({ timeout: 10000 })

    const rows = await this.categoryBreakdownRowsAndroid
    const rowCount = await rows.length
    if (rowCount === 0) {
      const emptyState = await this.noTransactionsEmptyStateAndroid.isDisplayed().catch(() => false)
      if (emptyState) return 0

      throw new Error('verifyCategoryBreakdown: no category rows found under Spend Details')
    }

    // Note: getText() on the row's container View is unreliable here (same Compose
    // semantics quirk seen elsewhere in this app) — the locator's own "Transaction"
    // text predicate already proves the row has real, rendered content.
    return rowCount
  }

  /**
   * HS-SA-1.7: change the Spend Analytics period (Weekly/Monthly/Yearly) from the details
   * screen and verify the period label actually updated. Call this while already on the
   * Analytics details screen (see openDetails).
   */
  public async changePeriod(period: 'Weekly' | 'Monthly' | 'Yearly') {
    if (browser.isIOS) {
      await this.periodLabelIOS.waitForExist({ timeout: 10000 })
      const labelBefore = await this.periodLabelIOS.getAttribute('name').catch(() => '')

      if (this.iosPeriodMatches(labelBefore, period)) {
        return { before: labelBefore, after: labelBefore }
      }

      await this.tap(this.periodSelectorRowIOS)
      await browser.waitUntil(
        async () => this.periodOptionIOS(period).isExisting().catch(() => false),
        { timeout: 10000, interval: 500, timeoutMsg: `Period picker did not open on iOS` }
      )
      await this.tap(this.periodOptionIOS(period))

      const hasConfirm = await this.setPeriodBtnIOS.isExisting().catch(() => false)
      if (hasConfirm) await this.tap(this.setPeriodBtnIOS)

      await this.analyticsNavBarIOS.waitForExist({ timeout: 10000 })

      const labelAfter = await browser.waitUntil(
        async () => {
          const name = await this.periodLabelIOS.getAttribute('name').catch(() => '')
          return name && name !== labelBefore ? name : false
        },
        { timeout: 10000, interval: 500, timeoutMsg: `Period label did not update after selecting "${period}" (iOS)` }
      ) as string

      return { before: labelBefore, after: labelAfter }
    }

    const labelBefore = await this.periodLabelAndroid.getText().catch(() => '')

    await this.tap(this.periodRowAndroid)
    await this.selectPeriodTitleAndroid.waitForDisplayed({ timeout: 10000 })

    const tabLocator =
      period === 'Weekly' ? this.weeklyTabAndroid : period === 'Monthly' ? this.monthlyTabAndroid : this.yearlyTabAndroid
    await this.tap(tabLocator)

    await this.tap(this.setPeriodBtnAndroid)
    await this.selectPeriodTitleAndroid.waitForDisplayed({ timeout: 10000, reverse: true }).catch(() => {})

    await this.screenTitleAndroid.waitForDisplayed({ timeout: 10000 })
    const labelAfter = await this.periodLabelAndroid.getText().catch(() => '')

    if (!labelAfter || labelAfter === labelBefore) {
      throw new Error(
        `changePeriod: period label did not change after selecting "${period}" (before="${labelBefore}", after="${labelAfter}")`
      )
    }

    return { before: labelBefore, after: labelAfter }
  }

  /* ---------- Lead TC5730 / TC5732 (Android 2.28): period swipe and empty period ---------- */

  private get periodPickerAndroid() { return $('//*[contains(@resource-id,"analytics_button_periodPicker")]') }

  private async periodTextAndroid() {
    const label = this.periodPickerAndroid.$('.//android.widget.TextView')
    return String(await label.getText().catch(async () => this.periodPickerAndroid.getText().catch(() => ''))).trim()
  }

  private async swipeChartToOlderAndroid() {
    const { width, height } = await browser.getWindowRect()
    const y = Math.round(height * 0.3)
    await browser.performActions([{ type: 'pointer', id: 'sa', parameters: { pointerType: 'touch' }, actions: [
      { type: 'pointerMove', duration: 0, x: Math.round(width * 0.2), y }, { type: 'pointerDown', button: 0 },
      { type: 'pointerMove', duration: 350, x: Math.round(width * 0.85), y }, { type: 'pointerUp', button: 0 }] }])
    await browser.releaseActions().catch(() => {})
    await browser.pause(2000)
  }

  /** Lead TC5730 (Android): swiping the chart to the right moves to the previous week, twice in a row. */
  public async verifySwipeMovesToPreviousPeriodAndroid() {
    await this.openDetails()
    await this.periodPickerAndroid.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5730: Analytics shows no period picker' })
    const seen = [await this.periodTextAndroid()]
    if (seen[0] !== 'This Week') await this.changePeriod('Weekly').then(async () => { seen[0] = await this.periodTextAndroid() })
    for (let i = 0; i < 2; i++) {
      await this.swipeChartToOlderAndroid()
      seen.push(await this.periodTextAndroid())
    }
    console.log(`[TC5730] periods: ${seen.join(' -> ')}`)
    const week = /^[A-Z][a-z]{2} \d{1,2} to [A-Z][a-z]{2} \d{1,2}$/
    if (new Set(seen).size !== 3 || !week.test(seen[1]) || !week.test(seen[2])) {
      throw new Error(`TC5730: each swipe should move to an earlier week, got ${seen.join(' -> ')}`)
    }
  }

  /** iOS: the period shown under the chart ("This Week", "Dec 1 to Dec 7", ...). */
  private async periodTextIOS() {
    const src = String(await browser.getPageSource())
    const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"[^>]*?visible="true"/g)].map((m) => m[1])
    const week = /^(This Week|Last Week|[A-Z][a-z]{2,8} \d{1,2}( to |\s*[-–]\s*)[A-Z][a-z]{2,8} \d{1,2}.*)$/
    return labels.find((t) => week.test(t)) ?? ''
  }

  /**
   * Lead TC5731 (iOS 2.26): the Select Period sheet (Monthly) sets a custom month: February 2026 is chosen and set,
   * the period under Spent changes from This Month; Reset then brings back This Month. Read-only.
   */
  public async verifyCustomMonthAndResetIOS(month = 'Feb') {
    if (!(await this.spendDetailsHeaderIOS.isExisting().catch(() => false))) await this.openDetails()
    const row = $('(//XCUIElementTypeOther[XCUIElementTypeImage[@name="chevron.down"]][XCUIElementTypeStaticText])[1]')
    const label = async () => String(await row.$('./XCUIElementTypeStaticText').getAttribute('label').catch(() => '') ?? '')
    const sheet = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Select Period"')
    const openSheet = async () => {
      await this.tap(row, 10000)
      await sheet.waitForExist({ timeout: 10000, timeoutMsg: 'TC5731: the Select Period sheet did not open (iOS)' })
    }
    const setPeriod = async () => {
      await this.tap($('-ios predicate string:label == "Set Period" OR name == "Set Period"'))
      await sheet.waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC5731: Set Period did not close the sheet (iOS)' })
      await browser.pause(1500)
    }
    const start = await label()
    await openSheet()
    await this.tap(this.periodOptionIOS('Monthly'))
    await this.tap($(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${month}"`))
    await setPeriod()
    const custom = await label()
    await openSheet()
    await this.tap($('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Reset"'))
    await browser.pause(1000)
    if (await sheet.isExisting().catch(() => false)) await setPeriod()
    let reset = ''
    await browser.waitUntil(async () => { reset = await label(); return reset === 'This Month' }, { timeout: 10000, interval: 700 }).catch(() => {})
    console.log(`[SpendAnalytics] TC5731 iOS period: start "${start}" -> ${month} set "${custom}" -> after Reset "${reset}"`)
    if (start !== 'This Month') throw new Error(`TEST_PRECONDITION: TC5731: Analytics should open on This Month, shows "${start}" (iOS)`)
    if (!custom || custom === start || !custom.startsWith(month)) throw new Error(`TC5731: choosing ${month} and Set Period should show that month, shows "${custom}" (iOS)`)
    if (reset !== 'This Month') throw new Error(`TC5731: Reset should bring back This Month, shows "${reset}" (iOS)`)
  }

  /** Lead TC5732 (iOS 2.26): a week without spending shows "No transactions in this period" and 0.00 spent. */
  public async verifyEmptyPeriodShowsNoTransactionsIOS() {
    if (!(await this.spendDetailsHeaderIOS.isExisting().catch(() => false))) await this.openDetails()
    // iOS cannot swipe to older weeks, so the empty state is checked on a period ROG has no spending in (This Week).
    await this.changePeriod('Weekly')
    await this.noTransactionsIOS.waitForExist({ timeout: 10000, timeoutMsg: 'TC5732: the period without spending shows no empty state (iOS)' })
    const spent = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^[€$£]0[.,]00$"')
    if (!(await spent.isExisting().catch(() => false))) throw new Error('TC5732: an empty period should show 0.00 spent (iOS)')
    console.log(`[TC5732] iOS ${await this.periodTextIOS()}: No transactions in this period`)
  }

  /** Lead TC5732 (Android): a period without spending shows "No transactions" and €0.00 spent. */
  public async verifyEmptyPeriodShowsNoTransactionsAndroid() {
    if (!(await this.periodPickerAndroid.isDisplayed().catch(() => false))) await this.openDetails()
    const empty = $('//*[@text="No transactions" or @text="No transactions in this period"]')
    for (let i = 0; i < 10 && !(await empty.isDisplayed().catch(() => false)); i++) await this.swipeChartToOlderAndroid()
    await empty.waitForDisplayed({ timeout: 5000, timeoutMsg: 'TC5732: no week in the last ten showed the empty state' })
    const spent = $('//*[@text="Spent"]/following-sibling::*[1]')
    const amount = String(await spent.getText().catch(() => '')).trim()
    console.log(`[TC5732] ${await this.periodTextAndroid()}: Spent ${amount}, empty state shown`)
    if (amount && !/^[€$£]?0[.,]00/.test(amount.replace(/^-\s*/, ''))) throw new Error(`TC5732: an empty period should show 0.00 spent, got ${amount}`)
  }
}

export default new SpendAnalyticsPage()
