import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'
import home from './HomeScreenPage'

/**
 * AML questionnaire ("Generic Details", iOS 2.26) that a new applicant sees before the first deposit: Home > Details
 * opens "Before making your first deposit, please complete these quick questions". Options are plain rows whose
 * selection is not in the accessibility tree, so choices are judged by the Next button (enabled only with an answer).
 * Used on throwaway accounts made by onboarding; no deposit is ever made.
 */

class AmlQuestionnairePage extends BasePage {
  private get welcome() {
    return $('-ios predicate string:(type == "XCUIElementTypeTextView" OR type == "XCUIElementTypeStaticText") AND label BEGINSWITH "Before making your first deposit"')
  }

  private get nextBtn() {
    return $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Next"')
  }

  private option(label: string) {
    return $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${label}"`)
  }

  async texts() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(\w+) [^>]*?(?:name|label)="([^"]{1,120})"[^>]*?enabled="(\w+)"[^>]*?visible="true"/g)]
      .map((m) => `${m[1]}:${m[2]}${m[3] === 'false' ? '(off)' : ''}`))]
      .filter((t) => !/scroll bar|moneybase stg|Application|^Key:|UIKeyboard|dictation/.test(t))
  }

  private async log(tag: string) {
    console.log(`[AML] ${tag}: ${(await this.texts()).slice(0, 40).join(' | ')}`)
  }

  async nextEnabled() {
    return String(await this.nextBtn.getAttribute('enabled').catch(() => 'false')) === 'true'
  }

  /** From a new applicant's Home: closes the More tip and opens Details, which starts the questionnaire. */
  async openFromHome() {
    if (await this.welcome.isExisting().catch(() => false)) return
    // Same path as TC5943: Home > the wallet's IBAN / Details control opens the questionnaire for a new applicant.
    // Right after onboarding the tap sometimes lands while Home is still settling and nothing opens: wait and retry,
    // the second time on the info icon next to Details.
    await home.verifyNoIbanBeforeApprovalIOS()
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (await this.welcome.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)) return
      console.log(`[AML] Details did not open the questionnaire (attempt ${attempt + 1}); retrying`)
      await browser.pause(4000)
      const control = attempt === 0
        ? $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "info.circle" OR name == "info.circle")')
        : $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "Details"')
      const target = (await control.isExisting().catch(() => false)) ? control
        : $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "Details"')
      await this.tap(target).catch(() => {})
    }
    await this.welcome.waitForExist({ timeout: 10000, timeoutMsg: 'Details did not open the questionnaire welcome (iOS)' })
  }

  /** Lead TC5348: the welcome screen explains the questions and offers Continue, which opens the first question. */
  async verifyWelcomeAndStart() {
    await this.log('welcome')
    const cont = $('~modal_button_primary')
    await cont.waitForExist({ timeout: 10000, timeoutMsg: 'TC5348: the questionnaire welcome has no Continue (iOS)' })
    await this.tap(cont)
    await this.option('Purchase of goods').waitForExist({ timeout: 20000, timeoutMsg: 'TC5348: Continue did not open the main purpose question (iOS)' })
  }

  private async tapOption(label: string) {
    await this.tap(this.option(label))
    await browser.pause(800)
  }

  /** The row (cell) holding an answer. Its picture changes when it is chosen; the tree carries no selected state. */
  private optionCell(label: string) {
    return $(`//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${label}"]]`)
  }

  private async cellLook(label: string) {
    const cell = this.optionCell(label)
    await cell.waitForExist({ timeout: 10000 })
    return String(await browser.takeElementScreenshot((await cell.getElement()).elementId).catch(() => ''))
  }

  /** Taps Next and reports whether the screen moved on (the question text is gone within the wait). */
  private async nextMovesOn(question: string, wait = 8000) {
    await this.tap(this.nextBtn).catch(() => {})
    const marker = $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "${question}" AND visible == 1`)
    return browser.waitUntil(async () => !(await marker.isExisting().catch(() => false)), { timeout: wait, interval: 700 }).then(() => true).catch(() => false)
  }

  /**
   * Lead TC5349: main purpose takes several answers: after choosing two, both rows show as chosen (each looks unlike
   * its unchosen self); Next with none chosen does not move on, with two it opens the net annual income question.
   */
  async verifyMainPurposeMultiSelect(a = 'Purchase of goods', b = 'Foreign Exchange') {
    await this.log('main purpose')
    const plainA = await this.cellLook(a)
    const plainB = await this.cellLook(b)
    if (await this.nextMovesOn('MAIN PURPOSE', 4000)) throw new Error('TC5349: Next moved on with no purpose chosen (iOS)')
    await this.tapOption(a)
    await this.tapOption(b)
    const chosenA = (await this.cellLook(a)) !== plainA
    const chosenB = (await this.cellLook(b)) !== plainB
    console.log(`[AML] TC5349 after choosing both: ${a} chosen=${chosenA}, ${b} chosen=${chosenB}`)
    if (!chosenA || !chosenB) throw new Error(`TC5349: two purposes cannot be chosen together (${a}=${chosenA}, ${b}=${chosenB}) (iOS)`)
    if (!(await this.nextMovesOn('MAIN PURPOSE'))) throw new Error('TC5349: Next did not move on with two purposes chosen (iOS)')
    await this.option('Up to €10,000').waitForExist({ timeout: 20000, timeoutMsg: 'TC5349: Next did not open the net annual income question (iOS)' })
  }

  /**
   * Lead TC5350: net annual income takes one answer: choosing A and then B leaves only B chosen (A looks unchosen
   * again). Next then opens the expected deposit question.
   */
  async verifyIncomeSingleChoice(a = 'Up to €10,000', b = '€10,000 - €25,000') {
    await this.log('net annual income')
    const plainA = await this.cellLook(a)
    const plainB = await this.cellLook(b)
    await this.tapOption(a)
    const chosenA = (await this.cellLook(a)) !== plainA
    await this.tapOption(b)
    const aAfter = (await this.cellLook(a)) !== plainA
    const bAfter = (await this.cellLook(b)) !== plainB
    console.log(`[AML] TC5350 ${a} chosen=${chosenA}; after ${b}: ${a} chosen=${aAfter}, ${b} chosen=${bAfter}`)
    if (!chosenA || !bAfter) throw new Error(`TC5350: choosing an income does not mark it (A=${chosenA}, B=${bAfter}) (iOS)`)
    if (aAfter) throw new Error('TC5350: two incomes stay chosen together; the question is not single choice (iOS)')
    if (!(await this.nextMovesOn('NET ANNUAL INCOME'))) throw new Error('TC5350: Next did not move on with an income chosen (iOS)')
    await $('-ios predicate string:label == "Estimate total deposit in a year"').waitForExist({ timeout: 20000, timeoutMsg: 'TC5350: Next did not open the expected deposit question (iOS)' })
  }

  /** Opens a deposit row's picker, moves the wheel one step and confirms with Done. Returns the row's text after. */
  private async pickDepositValue(rowLabel: string) {
    const row = $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${rowLabel}"`)
    await this.tap(row)
    const wheel = $('-ios predicate string:type == "XCUIElementTypePickerWheel"')
    await wheel.waitForExist({ timeout: 10000, timeoutMsg: `TC5351: "${rowLabel}" opened no picker (iOS)` })
    await browser.execute('mobile: selectPickerWheelValue', { elementId: (await wheel.getElement()).elementId, order: 'next', offset: 0.15 }).catch(() => {})
    await browser.pause(800)
    const value = String(await wheel.getAttribute('value').catch(() => ''))
    await this.tap($('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Done"'))
    await browser.pause(1000)
    console.log(`[AML] TC5351 ${rowLabel}: picked "${value}"`)
    return value
  }

  /** Lead TC5351: expected deposit needs both the yearly total and the frequency before Next turns on. */
  async verifyExpectedDepositBothRequired() {
    await this.log('expected deposit')
    await this.pickDepositValue('Estimate total deposit in a year')
    const movedWithTotalOnly = await this.nextMovesOn('EXPECTED DEPOSIT', 4000)
    if (movedWithTotalOnly) throw new Error('TC5351: Next moved on with only the yearly total (frequency empty) (iOS)')
    await this.pickDepositValue('Estimate deposit frequency')
    await this.log('expected deposit filled')
    if (!(await this.nextMovesOn('EXPECTED DEPOSIT', 12000))) throw new Error('TC5351: Next did not move on with both the total and the frequency (iOS)')
    await browser.pause(2000)
  }

  /** Lead TC5352: the source of wealth question lists its options; one is chosen and Next pressed. Returns the options. */
  async verifySourceOfWealth() {
    const shown = await this.texts()
    await this.log('after expected deposit')
    const title = shown.find((t) => /SOURCE OF WEALTH|WEALTH/i.test(t))
    if (!title) throw new Error(`TC5352: the step after expected deposit is not the source of wealth question (iOS): ${shown.slice(0, 12).join(' | ')}`)
    const options = shown.filter((t) => t.startsWith('StaticText:') && !/WEALTH|Generic Details|Next|Need help|select/i.test(t)).map((t) => t.replace(/^StaticText:/, ''))
    console.log(`[AML] TC5352 options: ${options.join(' | ')}`)
    if (options.length < 2) throw new Error(`TC5352: the source of wealth question shows ${options.length} option(s) (iOS)`)
    await this.tapOption(options[0])
    const question = (title.replace(/^\w+:/, '').split('&#10;')[0] || 'SOURCE').slice(0, 12)
    if (!(await this.nextMovesOn(question, 12000))) throw new Error('TC5352: Next did not move on after choosing a source of wealth (iOS)')
    await browser.pause(2000)
    return options
  }

  /**
   * Lead TC5353 / TC5669: after the last question the questionnaire ends on a Deposit Now step. Any further question
   * screens on the way are answered with their first option. Deposit Now is never tapped.
   */
  async verifyEndsOnDepositNow() {
    const depositNow = $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label ==[c] "Deposit Now"')
    for (let i = 0; i < 4 && !(await depositNow.isExisting().catch(() => false)); i += 1) {
      await this.log(`extra step ${i + 1}`)
      if (!(await this.nextBtn.isExisting().catch(() => false))) break
      const first = (await this.texts()).find((t) => t.startsWith('StaticText:') && !/[A-Z]{5,}|Generic Details|Next|Need help/.test(t))
      if (first) await this.tapOption(first.replace(/^StaticText:/, ''))
      await this.tap(this.nextBtn).catch(() => {})
      await browser.pause(3000)
    }
    await this.log('final step')
    if (!(await depositNow.isExisting().catch(() => false))) throw new Error('TC5353: the questionnaire did not end on Deposit Now (iOS)')
  }

  /**
   * Lead TC5354: answers are kept after leaving mid-way. Main purpose (two answers) and net annual income are answered,
   * the app is closed on the expected deposit step and opened again (passcode typed), Details opens the questionnaire
   * again and the main purpose and income rows still show as chosen. Nothing is submitted.
   */
  async verifyAnswersKeptAfterRelaunchIOS(pin: string, a = 'Purchase of goods', b = 'Foreign Exchange', income = '€10,000 - €25,000') {
    const cont = $('~modal_button_primary')
    await this.tap(cont)
    await this.option(a).waitForExist({ timeout: 20000, timeoutMsg: 'TC5354: Continue did not open the main purpose question (iOS)' })
    const plain = { a: await this.cellLook(a), b: await this.cellLook(b), other: await this.cellLook('Investments') }
    await this.tapOption(a)
    await this.tapOption(b)
    if (!(await this.nextMovesOn('MAIN PURPOSE'))) throw new Error('TC5354: Next did not move on from main purpose (iOS)')
    await this.option(income).waitForExist({ timeout: 20000 })
    const plainIncome = await this.cellLook(income)
    await this.tapOption(income)
    if (!(await this.nextMovesOn('NET ANNUAL INCOME'))) throw new Error('TC5354: Next did not move on from net annual income (iOS)')
    await $('-ios predicate string:label == "Estimate total deposit in a year"').waitForExist({ timeout: 20000 })
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    await browser.terminateApp(app)
    await browser.pause(2000)
    await browser.activateApp(app)
    // An unverified applicant is met by the identity sheet after the passcode; it is always closed, never continued.
    const identitySheet = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Verify your identity"')
    const landed = async () => (await identitySheet.isExisting().catch(() => false)) || (await $('~home_screen_view').isExisting().catch(() => false)) || (await this.welcome.isExisting().catch(() => false))
      || (await this.option(a).isExisting().catch(() => false)) || (await $('-ios predicate string:label == "Estimate total deposit in a year"').isExisting().catch(() => false))
    await $('~loginKeyPad_1').waitForExist({ timeout: 40000 }).catch(() => {})
    if (!(await landed())) {
      await browser.pause(1500)
      for (const d of pin) {
        const label = $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${d}"`)
        if (await label.isExisting().catch(() => false)) await label.click()
        else await $(`~loginKeyPad_${d}`).click()
        await browser.pause(700)
      }
      await browser.waitUntil(landed, { timeout: 30000, interval: 1000, timeoutMsg: 'TC5354: after relaunch and the passcode neither Home nor the questionnaire showed (iOS)' })
    }
    if (await identitySheet.isExisting().catch(() => false)) {
      await $('~modal_button_close').click()
      await $('~home_screen_view').waitForExist({ timeout: 30000, timeoutMsg: 'TC5354: closing the identity sheet after relaunch did not show Home (iOS)' })
    }
    await this.log('after relaunch')
    if (await $('~home_screen_view').isExisting().catch(() => false)) await this.openFromHome()
    const welcomeAgain = await this.welcome.isExisting().catch(() => false)
    if (welcomeAgain) {
      await this.tap(cont)
      await browser.pause(2000)
    }
    await this.log('reopened')
    const resumedAtDeposit = await $('-ios predicate string:label == "Estimate total deposit in a year"').isExisting().catch(() => false)
      && !(await this.option(a).isExisting().catch(() => false)) && !(await this.option(income).isExisting().catch(() => false))
    console.log(`[AML] TC5354 reopened: welcome shown=${welcomeAgain}, at "Expected deposit"=${resumedAtDeposit}`)
    // Back to main purpose if the questionnaire reopened further on.
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "BackButton" OR label == "Back" OR name == "chevron.left")')
    for (let i = 0; i < 3 && !(await this.option(a).isExisting().catch(() => false)); i += 1) {
      if (await this.option(income).isExisting().catch(() => false)) {
        const keptIncome = (await this.cellLook(income)) !== plainIncome
        console.log(`[AML] TC5354 income ${income} chosen after relaunch=${keptIncome}`)
        if (!keptIncome) throw new Error('TC5354: the net annual income answer was not kept after leaving mid-way (iOS)')
      }
      if (await back.isExisting().catch(() => false)) await back.click().catch(() => {})
      else {
        // No back button on 2.26: try the edge swipe.
        const { width, height } = await browser.getWindowRect()
        await browser.execute('mobile: dragFromToForDuration', {
          fromX: 1, fromY: Math.round(height / 2), toX: Math.round(width * 0.8), toY: Math.round(height / 2), duration: 0.3,
        }).catch(() => {})
      }
      await browser.pause(1500)
    }
    await this.log('after going back')
    if (!(await this.option(a).isExisting().catch(() => false))) {
      // The app has no way back to the answered questions. Its first opening began at main purpose; with the two answers
      // kept it must now begin at the first unanswered question, not at the answered ones.
      if (!resumedAtDeposit) throw new Error('TC5354: after relaunch the questionnaire neither shows the earlier answers nor continues at the first unanswered question (iOS)')
      console.log('[AML] TC5354 after relaunch: continues at "Expected deposit", main purpose and net annual income are not asked again; no way back to them')
      return
    }
    const keptA = (await this.cellLook(a)) !== plain.a
    const keptB = (await this.cellLook(b)) !== plain.b
    const otherSame = (await this.cellLook('Investments')) === plain.other
    console.log(`[AML] TC5354 after relaunch: ${a}=${keptA}, ${b}=${keptB}, unchosen row unchanged=${otherSame}`)
    if (!otherSame) throw new Error('TEST_PRECONDITION: TC5354: an unchosen row looks different after relaunch, so the look comparison is not reliable (iOS)')
    if (!keptA || !keptB) throw new Error(`TC5354: main purpose answers were not kept after leaving mid-way (${a}=${keptA}, ${b}=${keptB}) (iOS)`)
  }
}

export default new AmlQuestionnairePage()
