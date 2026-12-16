import { $, $$, browser } from '@wdio/globals'
import BasePage from './BasePage'
import { loginPage } from './LoginPage'
import { pngRegionStats } from '../helpers/pngStats'
import type { AuthData } from '../data/credentials'

/** The in-app Apple Wallet prompt some starts show before Home (iOS 2.26). Nothing is ever added to Apple Wallet. */
class WalletPromptPage extends BasePage {
  private get close() {
    return $('~applePayProposal_button_close')
  }

  private get getStarted() {
    return $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Get Started"')
  }

  async labels() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|TextView|NavigationBar) [^>]*?(?:label|name)="([^"]{1,120})"/g)].map((m) => m[1]))]
      .filter((l) => !/scroll bar/.test(l)).slice(0, 25)
  }

  /** Restarts the app and signs in with the passcode until the prompt shows (at most `starts` times). */
  async restartUntilPrompt(pin: string, starts = 3) {
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    for (let i = 1; i <= starts; i += 1) {
      await browser.terminateApp(app)
      await browser.pause(2000)
      await browser.activateApp(app)
      await $('~loginKeyPad_1').waitForExist({ timeout: 40000, timeoutMsg: 'The passcode keypad did not show after a restart (iOS)' })
      await browser.pause(1000)
      for (const d of pin) {
        await $(`~loginKeyPad_${d}`).click()
        await browser.pause(500)
      }
      const shown = await this.close.waitForExist({ timeout: 25000 }).then(() => true).catch(() => false)
      console.log(`[WalletPrompt] start ${i}: prompt shown=${shown}`)
      if (shown) return true
    }
    return false
  }

  /**
   * Lead TC5950: a user with no cards is asked to create one for Apple Wallet; Get Started opens the card order, which is
   * left at once, and no card is created.
   */
  async verifyNoCardsPromptIOS(pin: string) {
    if (!(await this.restartUntilPrompt(pin))) throw new Error('TC5950: no Apple Wallet prompt after three starts (iOS)')
    await browser.pause(1500)
    const prompt = await this.labels()
    console.log(`[WalletPrompt] TC5950 iOS: ${prompt.join(' | ')}`)
    if (!prompt.includes('Create a Card to add to your Apple Wallet')) throw new Error(`TC5950: the prompt does not ask to create a card: ${prompt.join(' | ')} (iOS)`)
    await this.getStarted.click()
    await this.close.waitForExist({ reverse: true, timeout: 15000, timeoutMsg: 'TC5950: Get Started did not leave the prompt (iOS)' })
    await browser.pause(4000)
    const next = await this.labels()
    console.log(`[WalletPrompt] TC5950 iOS after Get Started: ${next.join(' | ')}`)
    // The card order's first screen: "Select a Card" with Order, which is never tapped.
    if (!next.includes('Select a Card') || !next.includes('addCardDesign_button_order')) {
      throw new Error(`TC5950: Get Started did not open the card order: ${next.join(' | ')} (iOS)`)
    }
  }

  private byLabel(label: string) {
    return $(`-ios predicate string:label == "${label}"`)
  }

  /** Logs in and runs `look` on the prompt of the first login; what goes wrong in it is thrown after the login. */
  private async lookAtFirstLoginPrompt(auth: AuthData, tc: string, look: () => Promise<void>) {
    let shown = false
    let problem: Error | undefined
    loginPage.onIOSWalletPrompt = async () => {
      shown = true
      await browser.pause(1500)
      await look().catch((e: Error) => { problem = e })
    }
    try {
      await loginPage.loginFlow(auth)
    } finally {
      loginPage.onIOSWalletPrompt = undefined
    }
    if (problem) throw problem
    if (!shown) throw new Error(`${tc}: no Apple Wallet prompt after the first login (iOS)`)
  }

  /**
   * Lead TC5951: after the first login a user with one active card is offered that card for Apple Wallet, without a
   * choice of cards. On the same prompt TC5954's link is opened. Add to Apple Wallet is never tapped.
   */
  async readOneCardPromptIOS(auth: AuthData) {
    let prompt: string[] = []
    let info: string[] = []
    let where = ''
    await this.lookAtFirstLoginPrompt(auth, 'TC5951', async () => {
      prompt = await this.labels()
      console.log(`[WalletPrompt] TC5951 iOS: ${prompt.join(' | ')}`)
      const caps = browser.capabilities as Record<string, unknown>
      const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
      await this.byLabel('Learn more about Apple Pay').click()
      await browser.pause(8000)
      const active = await browser.execute('mobile: activeAppInfo') as { bundleId?: string }
      where = String(active?.bundleId ?? '')
      info = await this.labels()
      console.log(`[WalletPrompt] TC5954 iOS opened in ${where}: ${info.join(' | ')}`)
      if (where !== app) {
        await browser.activateApp(app)
        await browser.pause(3000)
        return
      }
      for (const label of ['Done', 'Close', 'close', 'Back']) {
        if (await this.close.isExisting().catch(() => false)) break
        if (await this.byLabel(label).isExisting().catch(() => false)) await this.byLabel(label).click().catch(() => {})
        await browser.pause(2000)
      }
    })
    return { prompt, info }
  }

  /**
   * Lead TC5952: after the first login a user with several active cards chooses the card to add: the cards are listed,
   * one is chosen already and tapping another one moves the choice to it. Add to Apple Wallet is never tapped.
   */
  async verifyChooseCardPromptIOS(auth: AuthData) {
    await this.lookAtFirstLoginPrompt(auth, 'TC5952', async () => {
      const prompt = await this.labels()
      console.log(`[WalletPrompt] TC5952 iOS: ${prompt.map((l) => l.replace(/\d{4,}/g, (d) => `..${d.slice(-2)}`)).join(' | ')}`)
      if (!prompt.includes('Choose a card to add')) throw new Error(`TC5952: the prompt offers no choice of cards: ${prompt.join(' | ')} (iOS)`)
      const rows = await $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Card **"').getElements()
      if (rows.length < 2) throw new Error(`TEST_PRECONDITION: TC5952 needs two or more cards, the prompt lists ${rows.length} (iOS)`)
      const places: { y: number; height: number }[] = []
      for (const row of rows) places.push(await browser.getElementRect(row.elementId))
      const { width, height } = await browser.getWindowRect()
      // The chosen card has a green mark at the right end of its row, the others an empty circle.
      const marks = async () => {
        const shot = Buffer.from(await browser.takeScreenshot(), 'base64')
        return places.map((place) => {
          const [x, y] = [width - 32, place.y + place.height]
          const [r, g] = pngRegionStats(shot, 2, [(x - 12) / width, (y - 12) / height, (x + 12) / width, (y + 12) / height]).mean
          return g > r + 40
        })
      }
      const before = await marks()
      await browser.execute('mobile: tap', { x: Math.round(width / 2), y: Math.round(places[1].y + places[1].height) })
      await browser.pause(1500)
      const after = await marks()
      console.log(`[WalletPrompt] TC5952 iOS ${rows.length} cards, chosen before: ${before.join('/')}, after tapping the second: ${after.join('/')}`)
      if (before.filter(Boolean).length !== 1 || !before[0]) throw new Error(`TC5952: the first card is not the only one chosen at the start: ${before.join('/')} (iOS)`)
      if (after.filter(Boolean).length !== 1 || !after[1]) throw new Error(`TC5952: tapping the second card did not choose it: ${after.join('/')} (iOS)`)
      if (!(await this.byLabel('Add to Apple Wallet').isExisting().catch(() => false))) throw new Error('TC5952: the prompt has no Add to Apple Wallet (iOS)')
    })
  }
}

export default new WalletPromptPage()
