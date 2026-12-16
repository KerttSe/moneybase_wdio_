import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'
import { loginPage } from './LoginPage'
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
}

export default new WalletPromptPage()
