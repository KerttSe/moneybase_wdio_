import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'

/**
 * Deep links and web links on Android 2.28 (lead matrix "Deep Links" rows). The QA build (com.moneybase.qa) declares
 * moneybase://, https://stglive.moneybase.com (/reports, /open3dsoob) and https://mbistg.onelink.me/GOYt.
 * Links are opened the way a tapped link is: a VIEW intent with no package, so Android picks the handler.
 */
class DeepLinkPage extends BasePage {
  private readonly pkg = 'com.moneybase.qa'

  private async openAsTappedLinkAndroid(url: string) {
    await browser.execute('mobile: startActivity', { action: 'android.intent.action.VIEW', uri: url })
    await browser.pause(5000)
    return {
      pkg: String(await browser.getCurrentPackage().catch(() => '')),
      activity: String(await browser.getCurrentActivity().catch(() => '')),
    }
  }

  /**
   * Lead TC6104 (Android 2.28): a Moneybase web link (the staging OneLink https://mbistg.onelink.me/GOYt) tapped from
   * outside the app opens the Moneybase app, not the browser. Starts from the Android home screen, signed out.
   * The stglive.moneybase.com web link is only logged: on staging it opens in Chrome (its App Link is not verified).
   */
  /** Lead TC6104 (iOS 2.26): the Moneybase OneLink (https://mbistg.onelink.me/GOYt) opened by the system brings up the app on Welcome. */
  async verifyWebLinkOpensAppIOS(bundleId = 'com.moneybase.quality') {
    const welcome = $('~welcomeToMoneybase_screen')
    await welcome.waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    await browser.execute('mobile: pressButton', { name: 'home' })
    await browser.pause(2000)
    const before = Number(await browser.execute('mobile: queryAppState', { bundleId }).catch(() => 0))
    if (before === 4) throw new Error('TEST_PRECONDITION: the app is still in the foreground after Home (iOS)')
    // XCUIDevice openURL resolves universal links the way a tapped link does.
    await browser.execute('mobile: deepLink', { url: 'https://mbistg.onelink.me/GOYt' })
    await browser.pause(8000)
    const state = Number(await browser.execute('mobile: queryAppState', { bundleId }).catch(() => 0))
    const safari = Number(await browser.execute('mobile: queryAppState', { bundleId: 'com.apple.mobilesafari' }).catch(() => 0))
    console.log(`[TC6104] iOS https://mbistg.onelink.me/GOYt -> app state ${state}, Safari state ${safari}`)
    if (state !== 4) throw new Error(`TC6104: the Moneybase web link did not open the app (iOS app state ${state}, Safari ${safari})`)
    await welcome.waitForExist({ timeout: 15000, timeoutMsg: 'TC6104: the app opened but did not show its screen (Welcome, iOS)' })
  }

  async verifyWebLinkOpensAppAndroid() {
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const before = String(await browser.getCurrentPackage().catch(() => ''))
    if (before.includes('moneybase')) throw new Error(`TEST_PRECONDITION: the app is still in the foreground after Home (${before})`)
    const onelink = await this.openAsTappedLinkAndroid('https://mbistg.onelink.me/GOYt')
    console.log(`[TC6104] from ${before}: https://mbistg.onelink.me/GOYt -> ${onelink.pkg} ${onelink.activity}`)
    if (onelink.pkg !== this.pkg) throw new Error(`TC6104: the Moneybase web link opened ${onelink.pkg}, not the app`)
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC6104: the app opened but did not show its screen (Welcome)' })
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const stglive = await this.openAsTappedLinkAndroid('https://stglive.moneybase.com/reports')
    console.log(`[TC6104] https://stglive.moneybase.com/reports -> ${stglive.pkg} ${stglive.activity} (logged only)`)
    await browser.activateApp(this.pkg)
  }

  /**
   * Lead TC6105 (Android 2.28): with "Open supported links" turned off for Moneybase (Android Settings > Apps >
   * Open by default), the same Moneybase web link no longer opens the app; it opens in the browser. The setting is
   * turned back on at the end. Signed out.
   */
  async verifyWebLinkWithSupportedLinksOffAndroid() {
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    const toggle = await this.openByDefaultToggleAndroid()
    const was = await toggle.getAttribute('checked')
    console.log(`[TC6105] Open supported links was ${was}`)
    if (was === 'true') await toggle.click()
    await browser.pause(1500)
    if ((await (await this.openByDefaultToggleAndroid()).getAttribute('checked')) !== 'false') throw new Error('TC6105: could not turn Open supported links off')
    try {
      await browser.execute('mobile: pressKey', { keycode: 3 })
      await browser.pause(2000)
      const off = await this.openAsTappedLinkAndroid('https://mbistg.onelink.me/GOYt')
      const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc)="([^"]{2,60})"/g)].map((m) => m[1]).slice(0, 12).join(' | ')
      console.log(`[TC6105] supported links off: https://mbistg.onelink.me/GOYt -> ${off.pkg} ${off.activity}; ${texts}`)
      if (off.pkg === this.pkg) throw new Error('TC6105: the web link still opened the app with Open supported links off')
    } finally {
      const t = await this.openByDefaultToggleAndroid()
      if ((await t.getAttribute('checked')) === 'false') await t.click()
      await browser.pause(1000)
      console.log(`[TC6105] Open supported links restored: ${await (await this.openByDefaultToggleAndroid()).getAttribute('checked')}`)
      await browser.activateApp(this.pkg)
    }
  }

  /**
   * Lead TC5611 (Android 2.28): moneybase://portfolio tapped outside the app (not from a Storyly story) only brings the
   * app forward: it stays on the screen it was on (Welcome signed out, Home logged in) and opens no portfolio screen.
   */
  /** Lead TC5611 (iOS 2.26): moneybase://portfolio opened from outside only brings the app forward on the screen it was on. */
  async verifyExternalPortfolioLinkDoesNothingIOS(bundleId = 'com.moneybase.quality') {
    const welcome = $('-ios predicate string:name == "welcomeToMoneybase_screen" OR name == "register_screen"')
    const home = $('~home_screen_view')
    await browser.waitUntil(async () => (await welcome.isExisting().catch(() => false)) || (await home.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TEST_PRECONDITION: neither Welcome nor Home is shown (iOS)',
    })
    const start = (await welcome.isExisting().catch(() => false)) ? 'Welcome' : 'Home'
    const startEl = start === 'Welcome' ? welcome : home
    await browser.execute('mobile: pressButton', { name: 'home' })
    await browser.pause(2000)
    await browser.execute('mobile: deepLink', { url: 'moneybase://portfolio', bundleId })
    await browser.pause(3000)
    // iOS may ask "Open in moneybase stg?" first; accept only that system prompt.
    const open = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Open"')
    if (await open.isExisting().catch(() => false)) { await open.click(); await browser.pause(3000) }
    const state = Number(await browser.execute('mobile: queryAppState', { bundleId }).catch(() => 0))
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/(?:name|label)="([^"]{2,60})"/g)].map((m) => m[1]).slice(0, 14).join(' | ')
    console.log(`[TC5611] iOS from ${start}: moneybase://portfolio -> app state ${state}; ${texts}`)
    if (state !== 4) throw new Error(`TC5611: moneybase://portfolio did not bring the app forward (iOS app state ${state})`)
    if (!(await startEl.isExisting().catch(() => false))) throw new Error(`TC5611: moneybase://portfolio moved the app away from ${start} (iOS): ${texts}`)
    const portfolio = $('-ios predicate string:name CONTAINS[c] "portfolio" OR label CONTAINS[c] "Portfolio Performance"')
    if (await portfolio.isExisting().catch(() => false)) throw new Error(`TC5611: moneybase://portfolio opened a portfolio screen (iOS): ${texts}`)
  }

  async verifyExternalPortfolioLinkDoesNothingAndroid() {
    const welcome = $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]')
    const home = $('//*[@resource-id="home_screen" or contains(@resource-id,"dashboardContainer")]')
    await browser.waitUntil(async () => (await welcome.isExisting().catch(() => false)) || (await home.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TEST_PRECONDITION: neither Welcome nor Home is shown',
    })
    const start = (await welcome.isExisting().catch(() => false)) ? 'Welcome' : 'Home'
    const startEl = start === 'Welcome' ? welcome : home
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const opened = await this.openAsTappedLinkAndroid('moneybase://portfolio')
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc|resource-id)="([^"]{2,60})"/g)].map((m) => m[1]).filter((t) => !t.startsWith('com.moneybase.qa:id/')).slice(0, 14).join(' | ')
    console.log(`[TC5611] from ${start}: moneybase://portfolio -> ${opened.pkg} ${opened.activity}; ${texts}`)
    if (opened.pkg !== this.pkg) throw new Error(`TC5611: moneybase://portfolio did not bring the app forward (${opened.pkg})`)
    if (!(await startEl.isDisplayed().catch(() => false))) throw new Error(`TC5611: moneybase://portfolio moved the app away from ${start}: ${texts}`)
    const portfolio = $('//*[contains(@resource-id,"portfolio") or contains(@text,"Portfolio Performance") or contains(@resource-id,"invest_screen")]')
    if (await portfolio.isExisting().catch(() => false)) throw new Error(`TC5611: moneybase://portfolio opened a portfolio screen: ${texts}`)
  }

  /**
   * Lead TC5601 (Android 2.28): a Moneybase web link with an /invest/instrument/ path is not an app link (the app
   * claims only /reports and /open3dsoob on stglive.moneybase.com), so tapping it does not open the app or Instrument
   * details; it stays in the browser. Starts from the Android home screen.
   */
  /** Lead TC5601 (iOS 2.26): a Moneybase web link with an /invest/instrument/ path stays in Safari; the app does not open. */
  async verifyInvestInstrumentWebPathNotOpenedIOS(url = 'https://stglive.moneybase.com/invest/instrument/AAPL', bundleId = 'com.moneybase.quality') {
    await browser.execute('mobile: terminateApp', { bundleId }).catch(() => {})
    await browser.pause(1500)
    await browser.execute('mobile: deepLink', { url, bundleId: 'com.apple.mobilesafari' })
    await browser.pause(8000)
    const app = Number(await browser.execute('mobile: queryAppState', { bundleId }).catch(() => 0))
    const safari = Number(await browser.execute('mobile: queryAppState', { bundleId: 'com.apple.mobilesafari' }).catch(() => 0))
    console.log(`[TC5601] iOS ${url}: moneybase app state ${app}, Safari state ${safari}`)
    if (app === 4) throw new Error('TC5601: the /invest/instrument/ web link opened the app (iOS)')
    if (safari !== 4) throw new Error(`TC5601: the web link did not stay in Safari (iOS Safari state ${safari})`)
    await browser.execute('mobile: activateApp', { bundleId }).catch(() => {})
  }

  async verifyInvestInstrumentWebPathNotOpenedAndroid(url = 'https://stglive.moneybase.com/invest/instrument/AAPL') {
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen") or @resource-id="home_screen"]').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: the app did not start' })
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const opened = await this.openAsTappedLinkAndroid(url)
    console.log(`[TC5601] ${url} -> ${opened.pkg} ${opened.activity}`)
    if (opened.pkg === this.pkg) {
      const details = $('//*[contains(@resource-id,"instrument") or contains(@resource-id,"Instrument")]')
      if (await details.isExisting().catch(() => false)) throw new Error('TC5601: the /invest/instrument/ web link opened Instrument details')
      throw new Error('TC5601: the /invest/instrument/ web link opened the app')
    }
    await browser.activateApp(this.pkg)
  }

  /**
   * Lead TC5602 (Android 2.28): an instrument link with an unknown code (moneybase://instrument?code=...) is handled:
   * the app comes forward and stays alive on its screen (Welcome signed out; Home or an error message logged in),
   * with no crash and no empty Instrument details.
   */
  /** Lead TC5602 (iOS 2.26): moneybase://instrument with an unknown code keeps the app in front, on its screen or with a message. */
  async verifyUnknownInstrumentLinkHandledIOS(code = 'ZZZZ_UNKNOWN', bundleId = 'com.moneybase.quality') {
    const welcome = $('-ios predicate string:name == "welcomeToMoneybase_screen" OR name == "register_screen"')
    const home = $('~home_screen_view')
    await browser.waitUntil(async () => (await welcome.isExisting().catch(() => false)) || (await home.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TEST_PRECONDITION: neither Welcome nor Home is shown (iOS)',
    })
    const start = (await welcome.isExisting().catch(() => false)) ? 'Welcome' : 'Home'
    await browser.execute('mobile: pressButton', { name: 'home' })
    await browser.pause(2000)
    const url = `moneybase://instrument?code=${code}`
    await browser.execute('mobile: deepLink', { url, bundleId })
    await browser.pause(3000)
    const open = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Open"')
    if (await open.isExisting().catch(() => false)) { await open.click(); await browser.pause(3000) }
    await browser.pause(5000)
    const state = Number(await browser.execute('mobile: queryAppState', { bundleId }).catch(() => 0))
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/(?:name|label)="([^"]{2,60})"/g)].map((m) => m[1]).slice(0, 16).join(' | ')
    console.log(`[TC5602] iOS from ${start}: ${url} -> app state ${state} after 8 s; ${texts}`)
    if (state !== 4) throw new Error(`TC5602: the app did not stay in the foreground after the unknown instrument link (iOS app state ${state})`)
    const onStart = start === 'Welcome' ? await welcome.isExisting().catch(() => false) : await home.isExisting().catch(() => false)
    const message = await $('-ios predicate string:label CONTAINS[c] "not found" OR label CONTAINS[c] "Something went wrong" OR label CONTAINS[c] "not available" OR label CONTAINS[c] "unavailable"').isExisting().catch(() => false)
    if (!onStart && !message) throw new Error(`TC5602: after the unknown instrument link the app is neither on ${start} nor showing a message (iOS): ${texts}`)
  }

  /**
   * Lead TC5599 (iOS 2.26): logged in, moneybase://instrument?code=AAPL opened from outside the app brings the app forward
   * on the Instrument details of that code (its ticker or name, and a Buy action). Buy is only checked, never tapped.
   */
  async verifyInstrumentLinkOpensDetailsIOS(pin: string, code = 'AAPL', name = 'Apple', bundleId = 'com.moneybase.quality') {
    await $('~home_screen_view').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Home is not shown before the link (iOS)' })
    await browser.execute('mobile: pressButton', { name: 'home' })
    await browser.pause(2000)
    const url = `moneybase://instrument?code=${code}`
    await browser.execute('mobile: deepLink', { url, bundleId })
    await browser.pause(3000)
    const open = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Open"')
    if (await open.isExisting().catch(() => false)) { await open.click(); await browser.pause(3000) }
    // Coming back from the background may ask for the passcode first.
    if (await $('~loginKeyPad_1').isExisting().catch(() => false)) {
      for (const d of pin) await $(`~loginKeyPad_${d}`).click()
      await browser.pause(3000)
    }
    const ticker = $(`-ios predicate string:label == "${code}" OR label BEGINSWITH "${code} " OR label CONTAINS "${name}"`)
    const buy = $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND (label == "Buy" OR name CONTAINS[c] "button_buy")')
    let found = false
    await browser.waitUntil(async () => {
      found = (await ticker.isExisting().catch(() => false)) && (await buy.isExisting().catch(() => false))
      return found
    }, { timeout: 30000, interval: 1000 }).catch(() => {})
    const state = Number(await browser.execute('mobile: queryAppState', { bundleId }).catch(() => 0))
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/(?:name|label)="([^"]{2,60})"/g)].map((m) => m[1]).slice(0, 24).join(' | ')
    console.log(`[TC5599] iOS ${url} -> app state ${state}; ${texts}`)
    if (state !== 4) throw new Error(`TC5599: the app did not come forward after the instrument link (iOS app state ${state})`)
    if (!found) throw new Error(`TC5599: the instrument link did not open the ${code} Instrument details with Buy (iOS): ${texts}`)
  }

  async verifyUnknownInstrumentLinkHandledAndroid(code = 'ZZZZ_UNKNOWN') {
    const welcome = $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]')
    const home = $('//*[@resource-id="home_screen" or contains(@resource-id,"dashboardContainer")]')
    await browser.waitUntil(async () => (await welcome.isExisting().catch(() => false)) || (await home.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TEST_PRECONDITION: neither Welcome nor Home is shown',
    })
    const start = (await welcome.isExisting().catch(() => false)) ? 'Welcome' : 'Home'
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const url = `moneybase://instrument?code=${code}`
    const opened = await this.openAsTappedLinkAndroid(url)
    await browser.pause(3000)
    const pkgLater = String(await browser.getCurrentPackage().catch(() => ''))
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc|resource-id)="([^"]{2,60})"/g)].map((m) => m[1]).filter((t) => !t.startsWith('com.moneybase.qa:id/')).slice(0, 16).join(' | ')
    console.log(`[TC5602] from ${start}: ${url} -> ${opened.pkg} ${opened.activity}; 8 s later ${pkgLater}; ${texts}`)
    if (opened.pkg !== this.pkg || pkgLater !== this.pkg) throw new Error(`TC5602: the app did not stay in the foreground after the unknown instrument link (${opened.pkg} -> ${pkgLater})`)
    const onStart = start === 'Welcome' ? await welcome.isDisplayed().catch(() => false) : await home.isDisplayed().catch(() => false)
    const message = await $('//*[contains(@text,"not found") or contains(@text,"Something went wrong") or contains(@text,"not available") or contains(@text,"unavailable")]').isExisting().catch(() => false)
    if (!onStart && !message) throw new Error(`TC5602: after the unknown instrument link the app is neither on ${start} nor showing a message: ${texts}`)
  }

  /** Android Settings "Open by default" for the app; returns its "Open supported links" switch. */
  private get storyViewerAndroid() {
    return $('//*[contains(@resource-id,"st_close_button") or @content-desc="Close Story" or contains(@resource-id,"st_header_pager_view")]')
  }

  private async closeStoryAndroid() {
    if (await this.storyViewerAndroid.isExisting().catch(() => false)) {
      await $('//*[contains(@resource-id,"st_close_button") or @content-desc="Close Story"]').click().catch(() => browser.back())
      await this.storyViewerAndroid.waitForExist({ reverse: true, timeout: 8000 }).catch(() => {})
    }
  }

  /** Lead TC5605 (Android 2.28): moneybase://storyly?g=1 opened while logged in opens the story over Home. */
  async verifyStorylyLinkOpensStoryAndroid(url = 'moneybase://storyly?g=1') {
    const where = await this.openAsTappedLinkAndroid(url)
    const opened = await this.storyViewerAndroid.waitForExist({ timeout: 20000 }).then(() => true).catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc)="([^"]{2,60})"/g)].map((m) => m[1])
    console.log(`[DeepLink] TC5605 ${url} logged in -> ${where.pkg} ${where.activity}; story open=${opened}; ${[...new Set(texts)].slice(0, 12).join(' | ')}`)
    await this.closeStoryAndroid()
    if (!where.pkg.includes('moneybase')) throw new Error(`TC5605: ${url} did not open the app (${where.pkg})`)
    if (!opened) throw new Error(`TC5605: ${url} did not open the story (Android)`)
  }

  /**
   * Lead TC5610 (Android 2.28): a link opened while logged out (moneybase://storyly?g=1 on Welcome) is routed after the
   * login completes: the story opens once Home is reached. `login` runs the normal login without restarting the app.
   */
  async verifyLinkWhileLoggedOutRoutesAfterLoginAndroid(login: () => Promise<void>, url = 'moneybase://storyly?g=1') {
    const welcome = $('//*[contains(@resource-id,"welcomeToMoneybase_screen") or contains(@resource-id,"welcomeToMoneybase_button_signIn")]')
    await welcome.waitForExist({ timeout: 40000, timeoutMsg: 'TC5610: the session does not start logged out on Welcome' })
    const where = await this.openAsTappedLinkAndroid(url)
    const loggedOut = await welcome.isExisting().catch(() => false) || await $('//*[contains(@resource-id,"login") or @text="Mobile Number"]').isExisting().catch(() => false)
    console.log(`[DeepLink] TC5610 ${url} while logged out -> ${where.pkg} ${where.activity}; still on the login side=${loggedOut}`)
    if (!where.pkg.includes('moneybase')) throw new Error(`TC5610: ${url} did not open the app while logged out (${where.pkg})`)
    await login()
    const opened = await this.storyViewerAndroid.waitForExist({ timeout: 25000 }).then(() => true).catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc)="([^"]{2,60})"/g)].map((m) => m[1])
    console.log(`[DeepLink] TC5610 after login: story open=${opened}; ${[...new Set(texts)].slice(0, 12).join(' | ')}`)
    await this.closeStoryAndroid()
    if (!opened) throw new Error(`TC5610: ${url} opened while logged out was not routed to the story after login (Android)`)
  }

  private async openByDefaultToggleAndroid() {
    const sw = $('//*[@text="Open supported links"]/ancestor::*[.//android.widget.Switch or .//*[@checkable="true"]][1]//*[@checkable="true"]')
    if (!(await sw.isExisting().catch(() => false))) {
      await browser.execute('mobile: startActivity', { action: 'android.settings.APP_OPEN_BY_DEFAULT_SETTINGS', uri: `package:${this.pkg}` })
      await browser.pause(3000)
    }
    await sw.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Android Open by default settings show no Open supported links switch' })
    return sw
  }
}

export default new DeepLinkPage()
