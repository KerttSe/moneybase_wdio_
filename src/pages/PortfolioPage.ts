import BasePage from './BasePage'
import { $, browser } from '@wdio/globals'

export default class PortfolioPage extends BasePage {
  private iosA11y(id: string) {
    return $(`~${id}`)
  }

  private iosClassChain(chain: string) {
    return $(`-ios class chain:${chain}`)
  }

  private iosPredicate(predicate: string) {
    return $(`-ios predicate string:${predicate}`)
  }

  private byIdAndroid(name: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${name}"] | //*[@resource-id="${name}"] | //*[contains(@resource-id,"${name}")] | //*[@content-desc="${name}"])[1]`)
  }

  private androidText(text: string) {
    return $(`//*[@text="${text}" or @content-desc="${text}"]`)
  }

  private androidTextContains(text: string) {
    return $(`//*[contains(@text,"${text}") or contains(@content-desc,"${text}")]`)
  }

  private androidDescContains(text: string) {
    return $(`//*[contains(@content-desc,"${text}") or contains(@text,"${text}")]`)
  }

  private get investTabIOS() {
    return this.iosA11y('Invest')
  }

  private get investTabAndroid() {
    return $('(//*[contains(@resource-id,"navigation_button_invest")] | //*[@content-desc="Invest" and @clickable="true"])[1]')
  }

  private get portfolioEntryIOS() {
    return $('//XCUIElementTypeStaticText[@name="Portfolio" or @label="Portfolio" or @value="Portfolio"]/ancestor::*[self::XCUIElementTypeButton or self::XCUIElementTypeLink][1]')
  }

  private get portfolioEntryContainerIOS() {
    return $('//XCUIElementTypeStaticText[@name="Portfolio" or @label="Portfolio" or @value="Portfolio"]/ancestor::XCUIElementTypeOther[1]')
  }

  private get portfolioTabIOS() {
    return this.iosPredicate(
      '(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeLink" OR type == "XCUIElementTypeStaticText") AND ' +
      '(name == "Portfolio" OR label == "Portfolio" OR value == "Portfolio")'
    )
  }

  private get portfolioEntryTextIOS() {
    return this.iosPredicate(
      'type == "XCUIElementTypeStaticText" AND (name == "Portfolio" OR label == "Portfolio" OR value == "Portfolio")'
    )
  }

  private get portfolioTitleIOS() {
    return this.iosClassChain('**/XCUIElementTypeStaticText[`name == "Portfolio"`]')
  }

  private get portfolioEntryAndroidByText() {
    return this.androidText('Portfolio')
  }

  private get portfolioEntryAndroidByParent() {
    return $('//android.widget.TextView[@text="Portfolio"]/parent::android.view.View')
  }

  private get portfolioEntryAndroidByTextContains() {
    return this.androidTextContains('Portfolio')
  }

  private get portfolioEntryAndroidByDescContains() {
    return this.androidDescContains('portfolio')
  }

  private get portfolioEntryAndroidByIdContains() {
    return $('//*[(@clickable="true" or @focusable="true") and contains(@resource-id,"portfolio")]')
  }

  private get portfolioTitleAndroidByText() {
    return this.androidText('Portfolio')
  }

  private get portfolioTitleAndroidByTextContains() {
    return this.androidTextContains('Portfolio')
  }

  private get nextBtnIOS() {
    return this.iosPredicate('type == "XCUIElementTypeButton" AND (name == "NEXT" OR label == "NEXT" OR name == "Next" OR label == "Next")')
  }

  private get continueBtnIOS() {
    return this.iosPredicate('type == "XCUIElementTypeButton" AND (name == "CONTINUE" OR label == "CONTINUE" OR name == "Continue" OR label == "Continue")')
  }

  private get nextBtnAndroidByText() {
    return this.androidText('NEXT')
  }

  private get nextBtnAndroidByTextContains() {
    return this.androidTextContains('NEXT')
  }

  private get continueBtnAndroidByText() {
    return this.androidText('CONTINUE')
  }

  private get continueBtnAndroidByTextContains() {
    return this.androidTextContains('CONTINUE')
  }

  private get simondsFarsonsBondIOS() {
    return $('//XCUIElementTypeImage[@name="3.5% Simonds Farsons Cisk 2027"]/ancestor::XCUIElementTypeOther[2]')
  }

  private get simondsFarsonsBondAndroidByTextContains() {
    return this.androidTextContains('Simonds Farsons')
  }

  private get simondsFarsonsBondAndroidRowExact() {
    return $('//android.widget.TextView[contains(@text,"3.5% Simonds Farsons Cisk 2027")]/ancestor::*[@clickable="true" or @focusable="true"][1]')
  }

  private get firstInstrumentRowAndroidFallback() {
    return $('//android.widget.TextView[contains(@text,"(")]/ancestor::*[@clickable="true" or @focusable="true"][1]')
  }

  private get buyBtnIOS() {
    return this.iosPredicate('type == "XCUIElementTypeButton" AND (name == "Buy" OR label == "Buy" OR name == "BUY" OR label == "BUY")')
  }

  private get buyBtnAndroid() {
    return $('//*[@resource-id="instrument-landing-page-buy-btn-mobile"]')
  }

  private get buyBtnAndroidFallback() {
    return $('//*[(@class="android.widget.Button" or @clickable="true" or @focusable="true") and (contains(@text,"Buy") or contains(@text,"BUY") or contains(@content-desc,"Buy") or contains(@content-desc,"buy"))]')
  }

  private get sellBtnIOS() {
    return this.iosPredicate('type == "XCUIElementTypeButton" AND (name == "Sell" OR label == "Sell" OR name == "SELL" OR label == "SELL")')
  }

  private get orderDetailTradeValueIOS() {
    return this.iosPredicate('type == "XCUIElementTypeStaticText" AND (name == "Trade Value" OR label == "Trade Value")')
  }

  private get orderDetailModifyIOS() {
    return this.iosPredicate('type == "XCUIElementTypeStaticText" AND (name == "Modify" OR label == "Modify")')
  }

  private get orderDetailCancelIOS() {
    return this.iosPredicate('type == "XCUIElementTypeStaticText" AND (name == "Cancel" OR label == "Cancel")')
  }

  private get sellBtnAndroid() {
    return $('//*[(@class="android.widget.Button" or @clickable="true" or @focusable="true") and (contains(@text,"Sell") or contains(@text,"SELL") or contains(@content-desc,"Sell") or contains(@content-desc,"sell"))]')
  }

  private get newOrderBtnAndroid() {
    return $('//*[(@class="android.widget.Button" or @clickable="true" or @focusable="true") and (contains(@text,"Order") or contains(@text,"ORDER") or contains(@content-desc,"Order") or contains(@content-desc,"order"))]')
  }

  private async waitForAnyDisplayed(candidates: Array<ReturnType<typeof $>>, timeout = 10000, label = 'element') {
    await browser.waitUntil(
      async () => {
        for (const candidate of candidates) {
          if (await candidate.isExisting().catch(() => false)) return true
        }
        return false
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `${label} did not appear`,
      }
    )
  }

  private async tapFirstDisplayed(candidates: Array<ReturnType<typeof $>>, label = 'element') {
    for (const candidate of candidates) {
      const shown = await candidate.isExisting().catch(() => false)
      if (!shown) continue
      await candidate.click()
      return
    }

    throw new Error(`${label} did not appear`)
  }

  private async tapIOSDisplayed(el: ReturnType<typeof $>, timeout = 10000) {
    await el.waitForExist({ timeout })
    const loc = await el.getLocation()
    const size = await el.getSize()
    const x = Math.round(loc.x + size.width / 2)
    const y = Math.round(loc.y + size.height / 2)
    await browser.execute('mobile: tap', { x, y })
  }

  private async tapFirstExistingIOS(candidates: Array<ReturnType<typeof $>>, label = 'element') {
    for (const candidate of candidates) {
      const exists = await candidate.isExisting().catch(() => false)
      if (!exists) continue

      await this.tapIOSDisplayed(candidate, 2000)
      return
    }

    throw new Error(`${label} did not appear`)
  }

  private async tapPortfolioEntryUntilOpenedIOS(candidates: Array<ReturnType<typeof $>>, openedCandidates: Array<ReturnType<typeof $>>, timeout = 20000) {
    const end = Date.now() + timeout

    while (Date.now() < end) {
      for (const candidate of candidates) {
        const exists = await candidate.isExisting().catch(() => false)
        if (!exists) continue

        await this.tapIOSDisplayed(candidate, 2000).catch(() => {})
        await browser.pause(700)

        const opened =
          !(await this.isOnOrderDetailIOS()) &&
          await this.waitForAnyDisplayed(openedCandidates, 2000, 'Portfolio screen (iOS)')
            .then(() => true)
            .catch(() => false)

        if (opened) return true
      }

      await browser.pause(500)
    }

    return false
  }

  private async isOnOrderDetailIOS() {
    return this.waitForAnyDisplayed(
      [this.orderDetailTradeValueIOS, this.orderDetailModifyIOS, this.orderDetailCancelIOS],
      1200,
      'Order detail (iOS)'
    )
      .then(() => true)
      .catch(() => false)
  }

  private async ensurePortfolioOpenedIOS(timeout = 20000) {
    await browser.switchContext('NATIVE_APP')

    const entryCandidates = [
      this.portfolioEntryIOS,
      this.portfolioEntryContainerIOS,
      this.portfolioTabIOS,
      this.portfolioEntryTextIOS,
    ]

    const openedCandidates = [
      this.nextBtnIOS,
      this.continueBtnIOS,
      this.simondsFarsonsBondIOS,
    ]

    const alreadyOpened =
      !(await this.isOnOrderDetailIOS()) &&
      await this.waitForAnyDisplayed(openedCandidates, 2500, 'Portfolio screen (iOS)')
        .then(() => true)
        .catch(() => false)

    if (alreadyOpened) return

    const investShown = await this.investTabIOS
      .waitForExist({ timeout: 7000 })
      .then(() => true)
      .catch(() => false)

    if (investShown) {
      await browser.waitUntil(
        async () => {
          await this.tapIOSDisplayed(this.investTabIOS, timeout).catch(() => {})
          if (await this.isOnOrderDetailIOS()) {
            await this.tapFirstExistingIOS(entryCandidates, 'Portfolio tab (iOS)').catch(() => {})
          }
          for (const el of [...entryCandidates, ...openedCandidates]) {
            if (await el.isExisting().catch(() => false)) return true
          }
          return false
        },
        { timeout: 25000, interval: 1500 }
      )
    }

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      await this.waitForAnyDisplayed(entryCandidates, timeout, 'Portfolio entry (iOS)')
      const opened = await this.tapPortfolioEntryUntilOpenedIOS(entryCandidates, openedCandidates, timeout)

      if (opened) return

      if (attempt < 2) {
        await browser.pause(600)
      }
    }

    await this.debugSnapshot('portfolio-ios-bounced-after-open')
    throw new Error('Portfolio screen did not stay open (iOS)')
  }

  private async ensureInstrumentTradeActionsVisibleIOS(timeout = 20000) {
    await browser.switchContext('NATIVE_APP')
    await this.buyBtnIOS.waitForExist({ timeout })
    await this.sellBtnIOS.waitForExist({ timeout })
  }

  private async ensurePortfolioOpenedAndroid(timeout = 20000) {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const portfolioEntryCandidates = [
      this.portfolioEntryAndroidByText,
      this.portfolioEntryAndroidByParent,
      this.portfolioEntryAndroidByTextContains,
      this.portfolioEntryAndroidByDescContains,
      this.portfolioEntryAndroidByIdContains,
    ]

    const portfolioTitleCandidates = [
      this.portfolioTitleAndroidByText,
      this.portfolioTitleAndroidByTextContains,
      this.buyBtnAndroid,
      this.buyBtnAndroidFallback,
      this.sellBtnAndroid,
    ]

    const alreadyOpened = await this.waitForAnyDisplayed(
      [...portfolioTitleCandidates, this.nextBtnAndroidByText, this.nextBtnAndroidByTextContains],
      3500,
      'Portfolio screen (Android)'
    )
      .then(() => true)
      .catch(() => false)

    if (alreadyOpened) return

    const investShown = await this.investTabAndroid
      .waitForExist({ timeout: 7000 })
      .then(() => true)
      .catch(() => false)

    if (investShown) {
      await this.investTabAndroid.click()
    }

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      await this.waitForAnyDisplayed(portfolioEntryCandidates, timeout, 'Portfolio entry (Android)')
      await this.tapFirstDisplayed(portfolioEntryCandidates, 'Portfolio entry (Android)')

      const opened = await this.waitForAnyDisplayed(portfolioTitleCandidates, timeout, 'Portfolio screen (Android)')
        .then(() => true)
        .catch(() => false)

      if (opened) return

      if (attempt < 2) {
        await browser.pause(700)
      }
    }

    await this.debugSnapshot('portfolio-android-bounced-after-open')
    throw new Error('Portfolio screen did not stay open (Android)')
  }

  private async ensureInstrumentTradeActionsVisibleAndroid(timeout = 20000) {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    await this.waitForAnyDisplayed([this.buyBtnAndroid, this.buyBtnAndroidFallback, this.sellBtnAndroid, this.newOrderBtnAndroid], timeout, 'Instrument trade actions (Android)')
  }

  async openPortfolioFromInvestIOS() {
    if (!browser.isIOS) {
      throw new Error('Portfolio iOS flow can only run on iOS')
    }

    await this.ensurePortfolioOpenedIOS(20000)
  }

  async openPortfolioFromInvestAndroid() {
    if (!browser.isAndroid) {
      throw new Error('Portfolio Android flow can only run on Android')
    }

    await this.ensurePortfolioOpenedAndroid(20000)
  }

  async openSimondsFarsonsBondFromInvestIOS() {
    if (!browser.isIOS) {
      throw new Error('Bond iOS flow can only run on iOS')
    }

    await this.ensurePortfolioOpenedIOS(20000)

    const tutorialCandidates = [
      this.nextBtnIOS,
      this.continueBtnIOS,
    ]

    for (let step = 1; step <= 4; step += 1) {
      const tutorialShown = await this.waitForAnyDisplayed(tutorialCandidates, step === 1 ? 20000 : 4000, 'Tutorial button (iOS)')
        .then(() => true)
        .catch(() => false)

      if (!tutorialShown) break

      await this.tapFirstDisplayed(tutorialCandidates, 'Tutorial button (iOS)')
      await browser.pause(300)
    }

    // Bond tap can be flaky (sometimes it doesn't navigate on first tap).
    // Tap up to 3 times using the same selector and stop early if Instrument actions appear.
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await this.tapIOSDisplayed(this.simondsFarsonsBondIOS, 20000)

      const buyVisible = await this.buyBtnIOS
        .waitForExist({ timeout: 2500 })
        .then(() => true)
        .catch(() => false)

      if (buyVisible) break

      if (attempt < 3) {
        await browser.pause(400)
      }
    }

    // Instrument screen should show trade actions.
    await this.ensureInstrumentTradeActionsVisibleIOS(20000)
  }

  async openSimondsFarsonsBondFromInvestAndroid() {
    if (!browser.isAndroid) {
      throw new Error('Bond Android flow can only run on Android')
    }

    await this.ensurePortfolioOpenedAndroid(20000)

    const tutorialCandidates = [
      this.nextBtnAndroidByText,
      this.nextBtnAndroidByTextContains,
      this.continueBtnAndroidByText,
      this.continueBtnAndroidByTextContains,
    ]
    // The coachmarks (e.g. "Columns Scrolling") can appear late and cover the instrument list.
    const dismissTutorial = async (firstWaitMs: number) => {
      for (let step = 1; step <= 4; step += 1) {
        const tutorialShown = await this.waitForAnyDisplayed(tutorialCandidates, step === 1 ? firstWaitMs : 2000, 'Tutorial button (Android)')
          .then(() => true)
          .catch(() => false)

        if (!tutorialShown) break

        await this.tapFirstDisplayed(tutorialCandidates, 'Tutorial button (Android)')
        await browser.pause(300)
      }
    }
    await dismissTutorial(4000)

    const instrumentCandidates = [
      this.simondsFarsonsBondAndroidRowExact,
      this.simondsFarsonsBondAndroidByTextContains,
      this.firstInstrumentRowAndroidFallback,
    ]

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await dismissTutorial(1000)
      const rowShown = await this.waitForAnyDisplayed(instrumentCandidates, 20000, 'Simonds Farsons bond row (Android)')
        .then(() => true)
        .catch(() => false)
      if (!rowShown) {
        if (attempt < 3) continue
        await this.waitForAnyDisplayed(instrumentCandidates, 2000, 'Simonds Farsons bond row (Android)')
      }
      await dismissTutorial(500)
      await this.tapFirstDisplayed(instrumentCandidates, 'Simonds Farsons bond row (Android)')

      const tradeActionsVisible = await this.ensureInstrumentTradeActionsVisibleAndroid(3000)
        .then(() => true)
        .catch(() => false)

      if (tradeActionsVisible) return

      if (attempt < 3) {
        await browser.pause(500)
      }
    }

    await this.debugSnapshot('portfolio-android-bond-open-failed')
    throw new Error('Instrument trade actions did not appear (Android)')
  }

  /**
   * TC2895 (Android 2.28): going offline on Invest covers the web content with the offline overlay
   * ("You’re offline" / "requires you to be connected to the Internet") and offers no retry button.
   * The caller switches the network; this only opens Invest and checks the overlay.
   */
  async openInvestOverviewAndroid() {
    await $('//*[contains(@resource-id,"navigation_button_invest")]').click()
    await $('//*[contains(@resource-id,"investments-overview-portfolio-card") or contains(@resource-id,"investments-overview-menu")]')
      .waitForExist({ timeout: 45000, timeoutMsg: 'Invest overview did not load' })
  }

  /** iOS 2.26: the Invest tab button; the overlay is checked by verifyInvestOfflineOverlayIOS. */
  async openInvestTabIOS() {
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Invest"').click()
    await $('-ios predicate string:label == "Portfolio Value" OR label == "Discover"').waitForExist({ timeout: 45000, timeoutMsg: 'Invest did not load (iOS)' })
  }

  /** TC2895 (iOS 2.26): offline, Invest shows ic_offline_logo, "You're offline" and the connection message, no retry. */
  async verifyInvestOfflineOverlayIOS() {
    await $('-ios predicate string:label == "You\'re offline" OR label == "You’re offline"').waitForExist({ timeout: 20000, timeoutMsg: 'TC2895: Invest shows no offline overlay (iOS)' })
    await $('-ios predicate string:label CONTAINS "requires you to be connected"').waitForExist({ timeout: 5000, timeoutMsg: 'TC2895: the Invest offline overlay has no connection message (iOS)' })
    const retry = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label CONTAINS[c] "retry" OR label CONTAINS[c] "try again" OR label CONTAINS[c] "reload")')
    if (await retry.isExisting().catch(() => false)) throw new Error(`TC2895: the Invest offline overlay offers a retry action (iOS: "${await retry.getAttribute('label').catch(() => '')}")`)
  }

  async verifyInvestOfflineOverlayAndroid() {
    const title = $('//*[contains(@text,"offline") and not(contains(@text,"currently"))]')
    const message = $('//*[contains(@text,"requires you to be connected")]')
    await title.waitForExist({ timeout: 20000, timeoutMsg: 'TC2895: Invest shows no offline overlay after the network was switched off' })
    await message.waitForExist({ timeout: 5000, timeoutMsg: 'TC2895: the Invest offline overlay has no "requires you to be connected" message' })
    const lower = 'translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")'
    const retry = $(`//*[contains(${lower},"retry") or contains(${lower},"try again") or contains(${lower},"reload") or contains(${lower},"refresh")]`)
    if (await retry.isExisting().catch(() => false)) {
      throw new Error(`TC2895: the Invest offline overlay offers a retry action ("${await retry.getText().catch(() => '')}")`)
    }
  }
  /**
   * TC2904 (Android 2.28): the Invest web app shows the account it was opened for — "Individual • <code>" for a
   * personal account, "Business • <code>" with the business name for a business account.
   */
  async verifyInvestAccountContextAndroid(type: 'Individual' | 'Business', code: string) {
    const header = $(`//*[contains(@text,"${type} • ${code}") or contains(@text,"${type} •  ${code}") or contains(@content-desc,"${type} • ${code}")]`)
    await header.waitForExist({ timeout: 30000, timeoutMsg: `TC2904: Invest does not show "${type} • ${code}"` })
    const other = type === 'Business' ? 'Individual' : 'Business'
    const texts = [...String(await browser.getPageSource()).matchAll(/ (?:text|content-desc)="([^"]{2,80})"/g)].map((m) => m[1])
    const i = texts.findIndex((t) => t.includes(`${type} •`))
    const name = i > 0 ? texts[i - 1] : ''
    console.log(`[Invest] ${type} context: "${name}" / "${texts[i] || ''}"`)
    if (texts.some((t) => t.includes(`${other} •`))) throw new Error(`TC2904: Invest opened for a ${type} account also shows "${other} •"`)
    if (!name.trim()) throw new Error(`TC2904: Invest shows no account holder/business name above "${type} • ${code}"`)
    return name
  }
  /**
   * TC2894 (Android 2.28): Invest keeps its in-page state across tabs. The tab bar is hidden on Invest sub-pages, so the
   * state checked is the overview's scroll position: scroll down until the portfolio card is gone, go Home, come back,
   * and the overview is still scrolled (a reload would show the portfolio card at the top again).
   */
  /** Lead INV06 / TC2894 (iOS 2.26): scroll Invest past "Portfolio Value", go Home and back: Invest keeps its scroll position. */
  async verifyInvestStateKeptAcrossTabsIOS() {
    const top = $('-ios predicate string:label == "Portfolio Value" AND visible == 1')
    await top.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: Invest shows no Portfolio Value (iOS)' })
    const { width, height } = await browser.getWindowSize()
    for (let i = 0; i < 6 && (await top.isExisting().catch(() => false)); i += 1) {
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.7), toX: Math.round(width / 2), toY: Math.round(height * 0.3), duration: 0.4 })
      await browser.pause(1200)
    }
    if (await top.isExisting().catch(() => false)) throw new Error('TEST_PRECONDITION: Invest did not scroll past Portfolio Value (iOS)')
    const seen = [...String(await browser.getPageSource()).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{3,40})"[^>]*?visible="true"/g)].map((m) => m[1]).slice(0, 8)
    console.log(`[INV06] iOS scrolled Invest shows: ${seen.join(' | ')}`)
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home"').click()
    await $('~home_screen_view').waitForExist({ timeout: 20000, timeoutMsg: 'Home did not open from Invest (iOS)' })
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Invest"').click()
    await browser.pause(3000)
    const back = [...String(await browser.getPageSource()).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{3,40})"[^>]*?visible="true"/g)].map((m) => m[1]).slice(0, 8)
    console.log(`[INV06] iOS Invest after Home: ${back.join(' | ')}`)
    if (await top.isExisting().catch(() => false)) throw new Error('TC2894: coming back to Invest showed it from the top (scroll was not kept, iOS)')
    if (!back.some((t) => seen.includes(t))) throw new Error(`TC2894: Invest after Home shows none of the rows seen before leaving (iOS): ${back.join(' | ')}`)
  }

  async verifyInvestStateKeptAcrossTabsAndroid() {
    const portfolio = $('//*[contains(@resource-id,"investments-overview-portfolio-card")]')
    await portfolio.waitForDisplayed({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: the Invest overview shows no portfolio card' })
    const { width, height } = await browser.getWindowSize()
    for (let i = 0; i < 6 && (await portfolio.isDisplayed().catch(() => false)); i += 1) {
      await browser.action('pointer', { parameters: { pointerType: 'touch' } })
        .move({ x: Math.round(width / 2), y: Math.round(height * 0.7) }).down().pause(100)
        .move({ duration: 500, x: Math.round(width / 2), y: Math.round(height * 0.3) }).up().perform()
      await browser.pause(1200)
    }
    if (await portfolio.isDisplayed().catch(() => false)) throw new Error('TEST_PRECONDITION: the Invest overview did not scroll past the portfolio card')
    const home = $('//*[contains(@resource-id,"navigation_button_home")]')
    await home.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: the tab bar is hidden on the scrolled Invest overview' })
    await home.click()
    await $('//*[contains(@resource-id,"home_screen")]').waitForExist({ timeout: 20000, timeoutMsg: 'Home did not open from Invest' })
    await $('//*[contains(@resource-id,"navigation_button_invest")]').click()
    await $('//*[contains(@resource-id,"investments-overview-menu") or contains(@resource-id,"investments-overview-mobile")]').waitForExist({ timeout: 30000, timeoutMsg: 'TC2894: Invest did not come back' })
    await browser.pause(2500)
    if (await portfolio.isDisplayed().catch(() => false)) throw new Error('TC2894: coming back to Invest showed the overview from the top (state/scroll was not kept)')
  }

  /** TC2904 on iOS 2.26: Invest shows "<name>", "<type> •" and the account code as separate labels. */
  async verifyInvestAccountContextIOS(type: 'Individual' | 'Business', code: string) {
    await $(`-ios predicate string:label BEGINSWITH "${type} •"`).waitForExist({ timeout: 30000, timeoutMsg: `TC2904: Invest does not show "${type} •" (iOS)` })
    const labels = [...String(await browser.getPageSource()).matchAll(/label="([^"]{1,80})"/g)].map((m) => m[1])
    const i = labels.findIndex((t) => t.startsWith(`${type} •`))
    const window = labels.slice(i, i + 3).join(' ')
    if (!window.includes(code.replace(/-\d+$/, ''))) throw new Error(`TC2904: Invest shows "${window}" without the account code ${code} (iOS)`)
    const other = type === 'Business' ? 'Individual' : 'Business'
    if (labels.some((t) => t.startsWith(`${other} •`))) throw new Error(`TC2904: Invest opened for a ${type} account also shows "${other} •" (iOS)`)
    const name = labels[i - 1] || ''
    console.log(`[Invest] ${type} context (iOS): "${name}" / "${window}"`)
    if (!name.trim()) throw new Error(`TC2904: Invest shows no name above "${type} •" (iOS)`)
    return name
  }
}
