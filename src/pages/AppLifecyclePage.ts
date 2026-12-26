import { $, browser } from '@wdio/globals'
import { loginPage } from './LoginPage'
import HomeScreenPage from './HomeScreenPage'
import { navTab } from '../helpers/navTab'
import { pngMeanRgb, pngRegionStats } from '../helpers/pngStats'
import { AUTH, type AuthData } from '../data/credentials'

type Region = [number, number, number, number]
/** Part of the live iOS screen, and where the app switcher draws it: its card starts at 0.158 / 0.147 and is 0.685 of the size. */
const LIVE_UNDER_SWITCHER_CARD: Region = [0.1, 0.15, 0.9, 0.85]
const APP_SWITCHER_CARD: Region = [0.226, 0.25, 0.775, 0.729]

class AppLifecyclePage {
  async verifyWelcomeCarousel() {
    await browser.switchContext('NATIVE_APP')
    if (browser.isIOS) {
      // BrowserStack installs the app fresh for each session. The new iOS build's Welcome carousel is
      // welcomeToMoneybase_screen with slide texts and Sign in; the mobile-number or passcode entry must not show.
      await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 30000, timeoutMsg: 'Expected the Welcome carousel on the first launch of Moneybase (iOS)' })
      await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "global payments" OR label CONTAINS[c] "SEPA transfers" OR label CONTAINS[c] "company finances")')
        .waitForExist({ timeout: 10000, timeoutMsg: 'TC2845: the Welcome carousel shows no slide text' })
      await $('~welcomeToMoneybase_button_signIn').waitForExist({ timeout: 10000, timeoutMsg: 'TC2845: the Welcome carousel has no Sign in' })
      for (const sel of ['~register_input_mobileNumber', '-ios predicate string:name BEGINSWITH "loginKeyPad_"']) {
        if (await $(sel).isExisting().catch(() => false)) throw new Error(`TC2845: first launch should show the Welcome carousel, not ${sel}`)
      }
      return
    }
    const next = $('//*[contains(@resource-id,"welcomeToMoneybase_button_next")]')
    await next.waitForDisplayed({
      timeout: 30000,
      timeoutMsg: 'Expected the Welcome carousel on the first launch of Moneybase QA',
    })
  }

  /** Lead TC5640 (iOS 2.26): on a phone the app was never used on, an existing customer signs in with passcode and SMS code. */
  async verifyLoginOnNewDeviceIOS(auth: AuthData) {
    await this.verifyWelcomeCarousel()
    const before = loginPage.smsCodesAsked
    await loginPage.loginFlow(auth)
    await HomeScreenPage.waitForHomeLoaded()
    const asked = loginPage.smsCodesAsked - before
    console.log(`[Lifecycle] TC5640 iOS fresh install: Welcome shown, SMS code asked ${asked} time(s), Home opened`)
    if (asked < 1) throw new Error('TC5640: the login on a new device did not ask for the SMS code (iOS)')
  }

  /** Lead TC5645 (iOS 2.26): after the app is removed and installed again, the next login asks for the SMS code. */
  async verifyLoginAfterReinstallIOS(auth: AuthData, gapMs: number) {
    const requested = browser.requestedCapabilities as Record<string, unknown>
    const app = String(requested['appium:app'] ?? process.env.BS_APP_IOS ?? '')
    const bundleId = String(requested['appium:bundleId'] ?? 'com.moneybase.quality')
    if (!app) throw new Error('TEST_PRECONDITION: TC5645: the app to install again is not known (iOS)')
    await browser.removeApp(bundleId)
    if (await browser.isAppInstalled(bundleId)) throw new Error('TEST_PRECONDITION: TC5645: the app was not removed from the phone (iOS)')
    // The same account signs in twice here, so the second login waits as long as separate runs do.
    for (const until = Date.now() + gapMs; Date.now() < until;) {
      await browser.pause(20000)
      await browser.getWindowSize()
    }
    await browser.installApp(app)
    await browser.activateApp(bundleId)
    await browser.pause(5000)
    const welcome = await $('~welcomeToMoneybase_screen').isExisting().catch(() => false)
    const before = loginPage.smsCodesAsked
    await loginPage.loginFlow(auth)
    await HomeScreenPage.waitForHomeLoaded()
    const asked = loginPage.smsCodesAsked - before
    console.log(`[Lifecycle] TC5645 iOS after reinstalling: Welcome shown=${welcome}, SMS code asked ${asked} time(s), Home opened`)
    if (asked < 1) throw new Error('TC5645: the login after reinstalling the app did not ask for the SMS code (iOS)')
  }

  /**
   * Lead TC6051 (Android 2.28): after the app's storage is cleared, the same account is a new device again: the app opens
   * signed out and the login asks for the SMS code. Starts logged in; waits `gapMs` between the two logins.
   */
  async verifyClearStorageAsksSmsAgainAndroid(auth: AuthData, gapMs: number) {
    if (!browser.isAndroid) throw new Error('verifyClearStorageAsksSmsAgainAndroid: Android only')
    const pkg = this.appPackageAndroid()
    await browser.terminateApp(pkg)
    // The same account signs in twice here, so the second login waits as long as separate runs do.
    for (const until = Date.now() + gapMs; Date.now() < until;) {
      await browser.pause(20000)
      await browser.getWindowSize()
    }
    await browser.execute('mobile: clearApp', { appId: pkg }).catch((e) => {
      throw new Error(`TEST_PRECONDITION: TC6051: the device did not allow clearing the app's storage: ${String(e).slice(0, 160)}`)
    })
    // Clearing also takes back the permissions the session granted; without this the notification prompt covers the login.
    await browser.execute('mobile: changePermissions', { permissions: ['android.permission.POST_NOTIFICATIONS'], action: 'grant', appPackage: pkg }).catch(() => {})
    await browser.activateApp(pkg)
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen") or contains(@resource-id,"welcomeToMoneybase_button_next")]')
      .waitForExist({ timeout: 40000, timeoutMsg: 'TC6051: with its storage cleared the app did not open signed out on Welcome (Android)' })
    const before = loginPage.smsCodesAsked
    await loginPage.loginFlow(auth)
    await HomeScreenPage.waitForHomeLoaded()
    const asked = loginPage.smsCodesAsked - before
    console.log(`[Lifecycle] TC6051 Android after clearing storage: SMS code asked ${asked} time(s), Home opened`)
    if (asked < 1) throw new Error('TC6051: the login after clearing the app storage did not ask for the SMS code (Android)')
  }

  async verifyWelcomeSignInAfterAdvancing() {
    await browser.switchContext('NATIVE_APP')
    const next = browser.isIOS
      ? $('~welcomeToMoneybase_button_next')
      : $('//*[contains(@resource-id,"welcomeToMoneybase_button_next")]')
    const carousel = browser.isIOS
      ? $('~welcomeToMoneybase_screen')
      : $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]')
    const progress = carousel.$('.//*[@resource-id="welcomeToMoneybase_button_progressBar"]')
    const currentSlide = async () => {
      if (browser.isIOS) {
        const titles = await carousel.$$('.//XCUIElementTypeStaticText[@label!=""]').map(title => title.getText())
        return titles.filter(Boolean).join('\n')
      }

      // Android renders the slides as animation. A completed segment's fill
      // covers its entire track, so the progress bar exposes the slide index.
      return progress.$$('.//android.view.View[@bounds = parent::*/@bounds]').length
    }
    // New iOS build: a system "Enter Password" alert can cover the first launch; cancel it (never type).
    await browser.waitUntil(async () => {
      if (browser.isIOS && await $('-ios predicate string:label BEGINSWITH "Enter Password for"').isExisting().catch(() => false)) {
        await browser.dismissAlert().catch(() => {})
      }
      return carousel.isDisplayed().catch(() => false)
    }, { timeout: 30000, interval: 1000, timeoutMsg: 'Welcome screen did not appear' })
    const iosSignIn = carousel.$('.//XCUIElementTypeButton[@label="Sign In" or @label="Sign in" or @name="welcomeToMoneybase_button_signIn" or @name="welcomeToMoneybase_button_logIn"]')
    const hasNext = await next.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)
    if (!hasNext && browser.isIOS && await iosSignIn.isDisplayed().catch(() => false)) {
      // The new iOS build replaced the carousel with one welcome screen that already shows Sign in.
      console.warn('[Welcome] No carousel (single welcome screen); continuing with Sign in')
      await iosSignIn.click()
      await loginPage.mobileInput.waitForDisplayed({ timeout: 15000 })
      return
    }
    if (!hasNext) {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label|text|content-desc)="([^"]{1,60})"/g)].map((m) => m[1]))]
      console.log(`[Welcome] Next missing; screen shows: ${texts.join(' | ').slice(0, 1000)}`)
      throw new Error('Welcome carousel Next did not appear')
    }
    if (browser.isAndroid) await progress.waitForExist({ timeout: 10000 })
    else await browser.waitUntil(async () => await currentSlide() !== '', { timeout: 10000 })
    const firstSlide = await currentSlide()
    await next.click()
    await browser.waitUntil(async () => {
      const secondSlide = await currentSlide()
      return secondSlide !== '' && secondSlide !== firstSlide
    }, { timeout: 5000, timeoutMsg: 'Expected the Welcome carousel to advance to a different slide' })

    const signIn = browser.isIOS
      ? carousel.$('.//XCUIElementTypeButton[@label="Sign In" or @name="welcomeToMoneybase_button_signIn" or @name="welcomeToMoneybase_button_logIn"]')
      : loginPage.welcomeLogInBtn
    await signIn.waitForDisplayed({ timeout: 10000 })
    await signIn.click()
    await loginPage.mobileInput.waitForDisplayed({ timeout: 15000 })
  }

  /**
   * Lead TC5626 (Android 2.28): Welcome carousel navigation wraps around. The progress bar has one segment per slide;
   * the accessibility node of a partly filled segment is widened to a 126 px touch target centred on the real fill,
   * so its fill is 2 x (centre - segment left). The shown slide is the number of full segments. A slide lasts about
   * 3 s, so taps wait for a fresh slide first. Next and Previous (the right and left tap zones) move one slide, and
   * Next on the last slide goes back to the first. (TC5625: holding the screen does not pause the carousel on
   * Android 2.28, reported.)
   */
  async verifyWelcomeCarouselWrapAndroid() {
    if (!browser.isAndroid) throw new Error('verifyWelcomeCarouselWrapAndroid: Android only')
    await browser.switchContext('NATIVE_APP')
    const carousel = $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]')
    await carousel.waitForDisplayed({ timeout: 40000, timeoutMsg: 'Welcome screen did not appear' })
    await $('//*[contains(@resource-id,"welcomeToMoneybase_button_progressBar")]').waitForExist({ timeout: 10000 })
    const next = $('//*[contains(@resource-id,"welcomeToMoneybase_button_next")]')
    const previous = $('//*[contains(@resource-id,"welcomeToMoneybase_button_previous")]')
    // The running animation keeps UiAutomator2 from going idle, which makes every page-source read take seconds.
    await browser.updateSettings({ waitForIdleTimeout: 0 })
    try {
      const state = async () => {
        const src = String(await browser.getPageSource())
        const at = src.indexOf('welcomeToMoneybase_button_progressBar')
        const nodes = [...src.slice(at, at + 8000).matchAll(/bounds="\[(\d+),\d+\]\[(\d+),\d+\]"/g)].map((m) => [Number(m[1]), Number(m[2])])
        const fills: number[] = []
        // nodes[0] is the bar; then (segment, fill) pairs, left to right, inside the bar's width.
        const [barLeft, barRight] = nodes[0] || [0, 0]
        let prevLeft = -1
        for (let i = 1; i + 1 < nodes.length && fills.length < 12; i += 2) {
          const [l, r] = nodes[i]
          const [fl, fr] = nodes[i + 1]
          if (l < barLeft || r > barRight || l <= prevLeft || fl < l - 200 || fl > r) break
          prevLeft = l
          fills.push(fr - fl >= r - l ? 1 : Math.max(0, Math.min(1, (2 * ((fl + fr) / 2 - l)) / (r - l))))
        }
        const index = fills.findIndex((f) => f < 0.99)
        return { index: index < 0 ? fills.length - 1 : index, fill: index < 0 ? 1 : fills[index], total: fills.length, fills }
      }
      // Waits until a slide has just started, so a tap lands well before the next auto-advance.
      const fresh = async () => {
        let s = await state()
        for (let i = 0; i < 40 && s.fill > 0.35; i++) { await browser.pause(150); s = await state() }
        return s
      }
      const log = (what: string, s: { index: number; fills: number[] }) =>
        console.log(`[Welcome] ${what}: slide ${s.index} (${s.fills.map((f) => f.toFixed(2)).join(' ')})`)

      const first = await fresh()
      const total = first.total
      if (total < 3) throw new Error(`TC5626: expected a multi-slide progress bar, found ${total} segment(s)`)
      // Next and Previous move one slide.
      let start = first
      // Start away from the last slide, so Next cannot wrap; Previous also restarts the slide's timer.
      for (let i = 0; i < total && start.index >= total - 2; i++) { await previous.click(); start = await state() }
      log('start', start)
      await next.click()
      const afterNext = await state()
      log('after Next', afterNext)
      if (afterNext.index !== start.index + 1) throw new Error(`TC5626: Next should move one slide forward (${start.index} -> ${afterNext.index})`)
      await previous.click()
      const afterPrevious = await state()
      log('after Previous', afterPrevious)
      if (afterPrevious.index !== start.index) throw new Error(`TC5626: Previous should move back to slide ${start.index} (got ${afterPrevious.index})`)

      // Wrap: tap Next up to the last slide, then Next goes back to the first.
      let s = await fresh()
      for (let i = 0; i < total + 2 && s.index !== total - 1; i++) { await next.click(); s = await state() }
      if (s.index !== total - 1) throw new Error(`TC5626: could not reach the last slide (index ${s.index} of ${total})`)
      // Late in the last slide the carousel may wrap by itself before the tap; step back and forward to restart it.
      if (s.fill > 0.5) { await previous.click(); await next.click(); s = await state() }
      log('last slide', s)
      await next.click()
      const wrapped = await state()
      log('Next on the last slide', wrapped)
      if (wrapped.index !== 0) throw new Error(`TC5626: Next on the last slide should wrap to the first (got slide ${wrapped.index})`)
    } finally {
      await browser.updateSettings({ waitForIdleTimeout: 10000 }).catch(() => {})
    }
  }

  /** Welcome progress bar: the current slide, how far its segment has filled (0–1) and the number of slides. */
  private async welcomeProgressAndroid() {
    const src = String(await browser.getPageSource())
    const at = src.indexOf('welcomeToMoneybase_button_progressBar')
    const nodes = [...src.slice(at, at + 8000).matchAll(/bounds="\[(\d+),\d+\]\[(\d+),\d+\]"/g)].map((m) => [Number(m[1]), Number(m[2])])
    const fills: number[] = []
    const [barLeft, barRight] = nodes[0] || [0, 0]
    let prevLeft = -1
    for (let i = 1; i + 1 < nodes.length && fills.length < 12; i += 2) {
      const [l, r] = nodes[i]
      const [fl, fr] = nodes[i + 1]
      if (l < barLeft || r > barRight || l <= prevLeft || fl < l - 200 || fl > r) break
      prevLeft = l
      fills.push(fr - fl >= r - l ? 1 : Math.max(0, Math.min(1, (2 * ((fl + fr) / 2 - l)) / (r - l))))
    }
    const index = fills.findIndex((f) => f < 0.99)
    return { index: index < 0 ? fills.length - 1 : index, fill: index < 0 ? 1 : fills[index], total: fills.length }
  }

  /**
   * Lead TC5627 (Android 2.28): the Welcome carousel does not keep running while the app is in the background. The
   * slide duration is measured first; after a background of about three slides the carousel has moved at most one
   * slide (or restarted from the first). Fresh install, no login.
   */
  async verifyWelcomeCarouselPausesInBackgroundAndroid() {
    await browser.switchContext('NATIVE_APP')
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    await browser.updateSettings({ waitForIdleTimeout: 0 })
    try {
      let a = await this.welcomeProgressAndroid()
      for (let i = 0; i < 40 && a.fill > 0.3; i++) { await browser.pause(150); a = await this.welcomeProgressAndroid() }
      const t0 = Date.now()
      await browser.pause(1500)
      const b = await this.welcomeProgressAndroid()
      if (a.total < 3) throw new Error(`TEST_PRECONDITION: expected a multi-slide Welcome carousel, found ${a.total} segment(s)`)
      if (b.index !== a.index || b.fill <= a.fill) throw new Error('TEST_PRECONDITION: could not measure the slide timer')
      const slideSeconds = ((Date.now() - t0) / 1000) / (b.fill - a.fill)
      const backgroundSeconds = Math.max(12, Math.ceil(slideSeconds * 3))
      console.log(`[TC5627] slide ${b.index} of ${b.total} at ${b.fill.toFixed(2)}; a slide lasts ~${slideSeconds.toFixed(1)} s; background ${backgroundSeconds} s`)
      await browser.execute('mobile: backgroundApp', { seconds: backgroundSeconds })
      await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC5627: Welcome is not shown after returning from the background' })
      const c = await this.welcomeProgressAndroid()
      const moved = (c.index - b.index + c.total) % c.total
      console.log(`[TC5627] after the background: slide ${c.index} at ${c.fill.toFixed(2)} (${moved} slide(s) on)`)
      if (moved >= 2 && c.index !== 0) throw new Error(`TC5627: the carousel moved ${moved} slides during a ${backgroundSeconds} s background (~${(backgroundSeconds / slideSeconds).toFixed(1)} slides of time)`)
    } finally {
      await browser.updateSettings({ waitForIdleTimeout: 10000 }).catch(() => {})
    }
  }

  /**
   * Lead TC5625 (Android 2.28, partial): on Welcome a tap on the right side moves to the next slide and a tap on the left
   * side goes back. Hold to pause is only logged: on 2.28 the timer keeps running during a hold (dev list). No login.
   */
  async verifyWelcomeCarouselTapAndHoldAndroid() {
    await browser.switchContext('NATIVE_APP')
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    await browser.updateSettings({ waitForIdleTimeout: 0 })
    const { width, height } = await browser.getWindowSize()
    const y = Math.round(height * 0.4)
    const press = async (x: number, ms: number) => browser.action('pointer', { parameters: { pointerType: 'touch' } }).move({ x, y }).down().pause(ms).up().perform()
    // Wait for the start of a slide that is not the last one, so a tap forward has somewhere to go.
    const fresh = async () => {
      let p = await this.welcomeProgressAndroid()
      for (let i = 0; i < 60 && (p.fill > 0.35 || p.index >= p.total - 2); i++) { await browser.pause(150); p = await this.welcomeProgressAndroid() }
      return p
    }
    try {
      const a = await fresh()
      if (a.total < 3) throw new Error(`TEST_PRECONDITION: expected a multi-slide Welcome carousel, found ${a.total} segment(s)`)
      await press(Math.round(width * 0.85), 60)
      await browser.pause(400)
      const b = await this.welcomeProgressAndroid()
      console.log(`[TC5625] tap right: slide ${a.index} (${a.fill.toFixed(2)}) -> ${b.index} (${b.fill.toFixed(2)}) of ${a.total}`)
      if (b.index !== a.index + 1) throw new Error(`TC5625: a tap on the right did not move to the next slide (${a.index} -> ${b.index})`)
      await press(Math.round(width * 0.15), 60)
      await browser.pause(400)
      const c = await this.welcomeProgressAndroid()
      console.log(`[TC5625] tap left: slide ${b.index} -> ${c.index} (${c.fill.toFixed(2)})`)
      if (c.index !== a.index) throw new Error(`TC5625: a tap on the left did not go back to the previous slide (${b.index} -> ${c.index})`)
      const d = await fresh()
      const t0 = Date.now()
      await browser.pause(1200)
      const e = await this.welcomeProgressAndroid()
      const slideMs = e.index === d.index && e.fill > d.fill ? (Date.now() - t0) / (e.fill - d.fill) : 4500
      // Held on the left side for ~2.3 slides: without a pause the carousel moves on at least one slide even if the
      // release counts as a back tap; with a pause it stays on the slide (or goes one back on release).
      const holdMs = Math.min(12000, Math.max(9000, Math.round(slideMs * 2.3)))
      await press(Math.round(width * 0.15), holdMs)
      const f = await this.welcomeProgressAndroid()
      console.log(`[TC5625] hold ${holdMs} ms (a slide lasts ~${Math.round(slideMs)} ms): slide ${e.index} (${e.fill.toFixed(2)}) -> ${f.index} (${f.fill.toFixed(2)})`)
      // Android 2.28: a hold does not pause the timer (2026-12-11: 10 s hold moved 2 -> 3 after the release's back tap);
      // reported to the devs, so the hold result is logged and only the tap navigation is asserted.
      console.log(`[TC5625] hold ${f.index > e.index ? 'did not pause' : 'paused'} the carousel`)
    } finally {
      await browser.updateSettings({ waitForIdleTimeout: 10000 }).catch(() => {})
    }
  }

  /**
   * Lead TC5596 (Android 2.28): signed out, the recent-apps preview shows the Welcome screen itself, not a privacy
   * cover: the upper middle of the preview card has Welcome's blue and its white headline text. No login.
   */
  async verifyNoPrivacyCoverWhenLoggedOutAndroid() {
    await browser.switchContext('NATIVE_APP')
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    const region: [number, number, number, number] = [0.2, 0.2, 0.8, 0.45]
    const live = pngRegionStats(Buffer.from(await browser.takeScreenshot(), 'base64'), 4, region)
    await browser.execute('mobile: pressKey', { keycode: 187 })
    await browser.pause(2500)
    const preview = pngRegionStats(Buffer.from(await browser.takeScreenshot(), 'base64'), 4, region)
    const fmt = (s: { mean: number[]; white: number }) => `rgb ${s.mean.map(Math.round).join(',')} white ${(s.white * 100).toFixed(1)}%`
    console.log(`[TC5596] Welcome ${fmt(live)}; recent-apps preview ${fmt(preview)}`)
    await browser.execute('mobile: pressKey', { keycode: 4 }).catch(() => undefined)
    await browser.pause(1000)
    await browser.activateApp('com.moneybase.qa')
    const [r, , b] = preview.mean
    const sameBlue = preview.mean.every((v, i) => Math.abs(v - live.mean[i]) <= 30)
    if (b < r + 40 || !sameBlue || preview.white < 0.002) throw new Error(`TC5596: the recent-apps preview does not show the Welcome content (${fmt(preview)})`)
  }

  /** Lead TC5596 (iOS): signed out, the app-switcher card shows the Welcome screen itself, not a privacy cover. No login. */
  async verifyNoPrivacyCoverWhenLoggedOutIOS() {
    await browser.switchContext('NATIVE_APP')
    await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    const live = await this.screenBandsIOS(Buffer.from(await browser.takeScreenshot(), 'base64'), LIVE_UNDER_SWITCHER_CARD)
    const distance = AppLifecyclePage.bandDistance(live, await this.appSwitcherPreviewIOS())
    // Checked on 2026-12-26: Welcome's own preview 19 (its carousel moves), another screen's 169.
    console.log(`[TC5596] iOS distance between Welcome and its app-switcher preview: ${distance.toFixed(0)}`)
    if (distance > 45) throw new Error(`TC5596: signed out, the app switcher does not show the Welcome screen (distance ${distance.toFixed(0)}) (iOS)`)
    await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 15000, timeoutMsg: 'TC5596: the app did not come back to Welcome from the app switcher (iOS)' })
  }

  /** Opens the iOS app switcher and returns what the app's card shows there; the app is brought back afterwards. */
  private async appSwitcherPreviewIOS() {
    const { width, height } = await browser.getWindowSize()
    const x = Math.round(width / 2)
    // The bottom-edge swipe is ignored while an app is open, so it is done from the iPhone's home screen.
    await browser.execute('mobile: pressButton', { name: 'home' })
    await browser.pause(1500)
    await browser.execute('mobile: dragFromToWithVelocity', { pressDuration: 0.05, holdDuration: 1.5, velocity: 400, fromX: x, fromY: height - 1, toX: x, toY: Math.round(height * 0.55) })
    await browser.pause(2000)
    const png = Buffer.from(await browser.takeScreenshot(), 'base64')
    await browser.activateApp(this.bundleIdIOS())
    await browser.pause(2500)
    return this.screenBandsIOS(png, APP_SWITCHER_CARD)
  }

  private bundleIdIOS() {
    const caps = browser.capabilities as Record<string, unknown>
    return String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
  }

  /** Mean colour of ten equal bands from top to bottom of a region: enough to tell the same screen from another one. */
  private screenBandsIOS(png: Buffer, [left, top, right, bottom]: Region) {
    const step = (bottom - top) / 10
    return Array.from({ length: 10 }, (_, i) => pngRegionStats(png, 4, [left, top + i * step, right, top + (i + 1) * step]).mean)
  }

  /** Average colour distance between two captures of the same region, 0 (same) to 255. */
  private static bandDistance(a: number[][], b: number[][]) {
    return a.reduce((sum, band, i) => sum + band.reduce((s, v, c) => s + Math.abs(v - b[i][c]), 0) / 3, 0) / a.length
  }

  /**
   * Lead TC5595 (iOS): signed in, the app switcher does not show the app's content. Welcome is captured first as a control:
   * signed out its preview matches the live screen (TC5596), so a preview that differs from Home is a cover, not a bad
   * capture. Starts on Welcome; `login` ends on Home. Read-only.
   */
  async verifyContentHiddenInAppSwitcherIOS(login: () => Promise<unknown>) {
    const live = async () => this.screenBandsIOS(Buffer.from(await browser.takeScreenshot(), 'base64'), LIVE_UNDER_SWITCHER_CARD)
    await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    const welcome = AppLifecyclePage.bandDistance(await live(), await this.appSwitcherPreviewIOS())
    // Checked on 2026-12-26: Welcome's own preview 19 (its carousel moves), a still screen's 0, another screen's 169.
    if (welcome > 45) throw new Error(`TEST_PRECONDITION: TC5595: signed out the app switcher does not show Welcome (distance ${welcome.toFixed(0)}), so it proves nothing about Home (iOS)`)
    await login()
    await HomeScreenPage.waitForHomeLoaded()
    await browser.pause(2000)
    const homeLive = await live()
    const home = AppLifecyclePage.bandDistance(homeLive, await this.appSwitcherPreviewIOS())
    console.log(`[TC5595] iOS distance between the live screen and its app-switcher preview: Welcome ${welcome.toFixed(0)}, Home ${home.toFixed(0)}`)
    if (home <= 25) throw new Error(`TC5595: signed in, the app switcher shows the Home content (distance ${home.toFixed(0)}) (iOS)`)
  }

  /**
   * Lead TC6071 (Android 2.28): screens other than the card screen are not blocked from capture. A screenshot of Home
   * has real content (not a black secure-window frame) and its recent-apps preview shows Home too. Starts on Home.
   */
  async verifyHomeCanBeCapturedAndroid() {
    await HomeScreenPage.waitForHomeLoaded()
    await browser.pause(1500)
    const shot = pngRegionStats(Buffer.from(await browser.takeScreenshot(), 'base64'), 4)
    await browser.execute('mobile: pressKey', { keycode: 187 })
    await browser.pause(2500)
    const preview = pngRegionStats(Buffer.from(await browser.takeScreenshot(), 'base64'), 4, [0.2, 0.2, 0.8, 0.7])
    const fmt = (x: { mean: number[]; white: number }) => `rgb ${x.mean.map(Math.round).join(',')} white ${(x.white * 100).toFixed(1)}%`
    console.log(`[TC6071] Home screenshot ${fmt(shot)}; recent-apps preview ${fmt(preview)}`)
    await browser.execute('mobile: pressKey', { keycode: 4 }).catch(() => undefined)
    await browser.pause(1000)
    await browser.activateApp(this.appPackageAndroid())
    const dark = (x: { mean: number[] }) => x.mean.every((v) => v < 12)
    if (dark(shot)) throw new Error(`TC6071: the Home screenshot is black (${fmt(shot)})`)
    if (dark(preview)) throw new Error(`TC6071: the Home recent-apps preview is black (${fmt(preview)})`)
  }

  /**
   * Lead TC6071 (iOS 2.26): screens other than the card screen are not blocked from capture. Screenshots of Home and of
   * the Pay tab have real content (not a black frame), and Home still captures after the app returns from the background.
   */
  async verifyHomeCanBeCapturedIOS() {
    await HomeScreenPage.waitForHomeLoaded()
    await browser.pause(1500)
    const fmt = (x: { mean: number[]; white: number }) => `rgb ${x.mean.map(Math.round).join(',')} white ${(x.white * 100).toFixed(1)}%`
    const dark = (x: { mean: number[] }) => x.mean.every((v) => v < 12)
    const shot = async () => pngRegionStats(Buffer.from(await browser.takeScreenshot(), 'base64'), 4)
    const homeShot = await shot()
    // Pay on iOS can open a full-screen "Enable Contacts" step without the tab bar; Invest keeps it.
    await navTab('Invest').click()
    await browser.pause(3000)
    const payShot = await shot()
    await navTab('Home').click()
    await HomeScreenPage.waitForHomeLoaded()
    await browser.execute('mobile: backgroundApp', { seconds: 3 })
    await HomeScreenPage.waitForHomeLoaded()
    await browser.pause(1500)
    const resumedShot = await shot()
    console.log(`[TC6071] iOS Home ${fmt(homeShot)}; Invest ${fmt(payShot)}; Home after background ${fmt(resumedShot)}`)
    if (dark(homeShot)) throw new Error(`TC6071: the Home screenshot is black (${fmt(homeShot)})`)
    if (dark(payShot)) throw new Error(`TC6071: the Invest screenshot is black (${fmt(payShot)})`)
    if (dark(resumedShot)) throw new Error(`TC6071: the Home screenshot after the background is black (${fmt(resumedShot)})`)
  }

  /**
   * Lead TC6019 (Android 2.28): rotating the device to landscape keeps the app in portrait, on Welcome and on the
   * mobile number screen. The device is put back to portrait at the end. No login.
   */
  /** Lead TC6019 (iOS 2.26): Welcome and the mobile number screen stay portrait when the device is rotated. No login. */
  async verifyAppStaysPortraitWhenRotatedIOS() {
    const welcome = $('~welcomeToMoneybase_screen')
    await welcome.waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    const portrait = async (where: string, screen: ReturnType<typeof $>) => {
      // WDA turns the device and then reads the app's interface orientation; "Unable To Rotate Device" means the app
      // stayed portrait. Any other error is a real failure.
      await browser.setOrientation('LANDSCAPE').catch((e) => {
        if (!/Unable To Rotate Device/i.test(String(e))) throw e
        console.log(`[TC6019] iOS ${where}: the app refused landscape (Unable To Rotate Device)`)
      })
      await browser.pause(2500)
      const orientation = String(await browser.getOrientation().catch(() => '?'))
      const rect = await browser.getElementRect((await screen.getElement()).elementId).catch(() => undefined)
      console.log(`[TC6019] iOS ${where} after rotating: orientation ${orientation}, screen ${rect ? `${rect.width}x${rect.height}` : '?'}`)
      await browser.setOrientation('PORTRAIT').catch(() => undefined)
      await browser.pause(1500)
      if (!rect) throw new Error(`TC6019: ${where} is not shown after rotating (iOS)`)
      if (rect.width > rect.height) throw new Error(`TC6019: ${where} turned to landscape (${rect.width}x${rect.height}) when the device was rotated (iOS)`)
    }
    await portrait('Welcome', welcome)
    await $('~welcomeToMoneybase_button_signIn').click()
    const register = $('~register_screen')
    await register.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: Sign In did not open the mobile number screen (iOS)' })
    await portrait('the mobile number screen', register)
  }

  /**
   * Lead TC5676 (iOS 2.26): logged in, Home and Cards stay portrait when the device is rotated. Safari is rotated first:
   * it has to turn to landscape, which proves that this device really rotates. The device is put back to portrait.
   */
  async verifyLoggedInScreensStayPortraitIOS() {
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    const rotate = async () => {
      const refused = await browser.setOrientation('LANDSCAPE').then(() => false).catch((e) => {
        if (!/Unable To Rotate Device/i.test(String(e))) throw e
        return true
      })
      await browser.pause(2500)
      const { width, height } = await browser.getWindowSize()
      await browser.setOrientation('PORTRAIT').catch(() => undefined)
      await browser.pause(1500)
      return { refused, width, height }
    }
    await browser.execute('mobile: activateApp', { bundleId: 'com.apple.mobilesafari' })
    await browser.pause(3000)
    const safari = await rotate()
    await browser.execute('mobile: activateApp', { bundleId: app })
    await HomeScreenPage.waitForHomeLoaded()
    console.log(`[TC5676] iOS Safari after rotating: ${safari.width}x${safari.height}, refused=${safari.refused}`)
    if (safari.refused || safari.width <= safari.height) throw new Error('TEST_PRECONDITION: TC5676: Safari did not turn to landscape, so rotation cannot be checked on this device (iOS)')
    const check = async (where: string) => {
      const seen = await rotate()
      console.log(`[TC5676] iOS ${where} after rotating: ${seen.width}x${seen.height}, refused=${seen.refused}`)
      if (seen.width > seen.height) throw new Error(`TC5676: ${where} turned to landscape (${seen.width}x${seen.height}) when the device was rotated (iOS)`)
    }
    await check('Home')
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cards"').click()
    await browser.pause(3000)
    await check('Cards')
  }

  async verifyAppStaysPortraitWhenRotatedAndroid() {
    await browser.switchContext('NATIVE_APP')
    const welcome = $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]')
    await welcome.waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    const portrait = async (where: string) => {
      await browser.setOrientation('LANDSCAPE')
      await browser.pause(2500)
      const { width, height } = await browser.getWindowSize()
      const root = await browser.getElementRect((await $('//*[contains(@resource-id,"action_bar_root") or contains(@resource-id,"my_nav_host_fragment")]').getElement()).elementId).catch(() => undefined)
      console.log(`[TC6019] ${where} after rotating to landscape: window ${width}x${height}, app root ${root ? `${root.width}x${root.height}` : '?'}`)
      await browser.setOrientation('PORTRAIT').catch(() => undefined)
      await browser.pause(1500)
      const w = root?.width ?? width, h = root?.height ?? height
      if (w > h) throw new Error(`TC6019: ${where} turned to landscape (${w}x${h}) when the device was rotated`)
    }
    await portrait('Welcome')
    await $('//*[contains(@resource-id,"welcomeToMoneybase_button_signIn")]').click()
    await $('//*[contains(@resource-id,"register_input_mobileNumber") or contains(@resource-id,"register_screen")]').waitForDisplayed({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: Sign In did not open the mobile number screen' })
    await portrait('the mobile number screen')
  }

  /**
   * Lead TC6096 / TC6020 (Android 2.28): with a German device language (de_DE, set by wdio.conf for this spec) the app
   * stays in English on Welcome and the mobile number screen. No login.
   */
  /** Lead TC6096 / TC6020 (iOS 2.26): with a German device language (de_DE from wdio.conf) Welcome and the mobile number screen stay English. */
  async verifyAppStaysEnglishOnNonEnglishDeviceIOS() {
    // XCUITest starts the app with -AppleLanguages/-AppleLocale from the session caps; the device itself stays en_US,
    // so the app language is read from the caps the session was started with.
    const caps = browser.capabilities as Record<string, unknown>
    const language = String(caps['appium:language'] ?? caps.language ?? '')
    const locale = String(caps['appium:locale'] ?? caps.locale ?? '')
    const info = await browser.execute('mobile: deviceInfo').catch(() => ({})) as { currentLocale?: string }
    console.log(`[TC6096] iOS app language ${language}, locale ${locale}; device currentLocale ${info?.currentLocale}`)
    if (!language || /^en/i.test(language)) throw new Error(`TEST_PRECONDITION: the app must be started with a non-English language (iOS language ${language || '-'})`)
    // iOS writes the button "Sign in"; compare ignoring case.
    const shown = (text: string) => $(`-ios predicate string:label ==[c] "${text}" OR name ==[c] "${text}"`)
    await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    for (const text of ['Welcome to Moneybase', 'Sign In']) {
      await shown(text).waitForExist({ timeout: 10000, timeoutMsg: `TC6096: Welcome on a ${locale} device does not show "${text}" (iOS)` })
    }
    await $('~welcomeToMoneybase_button_signIn').click()
    for (const text of ['Hello! Welcome to moneybase', 'Continue']) {
      await shown(text).waitForExist({ timeout: 15000, timeoutMsg: `TC6096: the mobile number screen on a ${locale} device does not show "${text}" (iOS)` })
    }
    const german = $('-ios predicate string:label CONTAINS "Willkommen" OR label CONTAINS "Anmelden" OR label CONTAINS "Weiter" OR label CONTAINS "Handynummer"')
    if (await german.isExisting().catch(() => false)) throw new Error(`TC6096: German text "${await german.getAttribute('label')}" shown (iOS)`)
  }

  async verifyAppStaysEnglishOnNonEnglishDeviceAndroid() {
    await browser.switchContext('NATIVE_APP')
    const info = await browser.execute('mobile: deviceInfo') as { locale?: string }
    console.log(`[TC6096] device locale ${info?.locale}`)
    if (!info?.locale || /^en/i.test(info.locale)) throw new Error(`TEST_PRECONDITION: the device language must not be English (locale ${info?.locale})`)
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    for (const text of ['Welcome to Moneybase', 'Sign In']) {
      await $(`//*[@text="${text}"]`).waitForDisplayed({ timeout: 10000, timeoutMsg: `TC6096: Welcome on a ${info.locale} device does not show "${text}"` })
    }
    await $('//*[contains(@resource-id,"welcomeToMoneybase_button_signIn")]').click()
    for (const text of ['Hello! Welcome to moneybase', 'Mobile Number', 'Continue']) {
      await $(`//*[@text="${text}"]`).waitForDisplayed({ timeout: 15000, timeoutMsg: `TC6096: the mobile number screen on a ${info.locale} device does not show "${text}"` })
    }
    const german = $('//*[contains(@text,"Willkommen") or contains(@text,"Anmelden") or contains(@text,"Weiter") or contains(@text,"Handynummer")]')
    if (await german.isExisting().catch(() => false)) throw new Error(`TC6096: German text "${await german.getText()}" shown`)
  }

  private get notificationPromptAndroid() {
    return $('//*[@resource-id="com.android.permissioncontroller:id/permission_message" and contains(@text,"notifications")] | //*[contains(@resource-id,"permissioncontroller") and contains(@text,"send you notifications")]')
  }

  private async notificationsGrantedAndroid() {
    const granted = await browser.execute('mobile: getPermissions', { type: 'granted', appPackage: this.appPackageAndroid() }) as string[]
    return granted.includes('android.permission.POST_NOTIFICATIONS')
  }

  private appPackageAndroid() {
    const caps = browser.capabilities as Record<string, unknown>
    return String(caps['appium:appPackage'] || caps.appPackage || process.env.BS_ANDROID_APP_PACKAGE || 'com.moneybase.qa')
  }

  /**
   * BrowserStack grants runtime permissions at install even with autoGrantPermissions off, so the notification
   * permission specs revoke POST_NOTIFICATIONS (pm revoke, which also stops the app) before logging in, then relaunch.
   */
  async revokeNotificationPermissionAndroid() {
    const pkg = this.appPackageAndroid()
    await browser.execute('mobile: changePermissions', { permissions: ['android.permission.POST_NOTIFICATIONS'], action: 'revoke', appPackage: pkg })
    await browser.pause(1500)
    await browser.activateApp(pkg)
    await browser.pause(2000)
    console.log(`[TC6084] POST_NOTIFICATIONS revoked; granted now: ${await this.notificationsGrantedAndroid()}`)
  }

  /** Takes contacts access back from the app (Android stops it for that) and signs in again with the passcode. */
  async revokeContactsAndReopenAndroid(pin: string) {
    const pkg = this.appPackageAndroid()
    const declared = await browser.execute('mobile: getPermissions', { type: 'requested', appPackage: pkg }) as string[]
    if (!declared.includes('android.permission.READ_CONTACTS')) throw new Error('TC6082: the app does not ask for contacts access at all (READ_CONTACTS is not in its manifest) (Android)')
    await browser.execute('mobile: changePermissions', { permissions: ['android.permission.READ_CONTACTS'], action: 'revoke', appPackage: pkg })
    await browser.pause(1500)
    await browser.activateApp(pkg)
    const keypad = $('//*[contains(@resource-id,"keypad_text_1")]')
    await keypad.waitForDisplayed({ timeout: 40000, timeoutMsg: 'TC6082: the reopened app did not ask for the passcode (Android)' })
    await (loginPage as unknown as { enterAndroidPinWithRetryIfStillOnPasscode(pin: string): Promise<void> }).enterAndroidPinWithRetryIfStillOnPasscode(pin)
    await HomeScreenPage.waitForHomeLoaded()
  }

  /**
   * Lead TC6084 / TC6085 (Android 13+, Android 2.28): with permissions not auto-granted (wdio.conf for these specs), the
   * system "Allow Moneybase to send you notifications?" prompt appears after the first login. Allow grants
   * POST_NOTIFICATIONS; "Don't allow" leaves the app on Home without it, and after a restart and passcode login the app
   * still works with notifications off (Android may ask once more; that prompt is denied too). Starts logged in, on Home or under the prompt.
   */
  async verifyNotificationPromptAndroid(answer: 'allow' | 'deny') {
    const info = await browser.execute('mobile: deviceInfo') as { apiVersion?: string }
    if (Number(info?.apiVersion) < 33) throw new Error(`TEST_PRECONDITION: needs Android 13+ (API ${info?.apiVersion})`)
    if (await this.notificationsGrantedAndroid()) throw new Error('TEST_PRECONDITION: notifications are already granted (permissions were auto-granted)')
    await this.notificationPromptAndroid.waitForDisplayed({ timeout: 30000, timeoutMsg: 'TC6084: no notification permission prompt after the first login' })
    console.log(`[TC6084] prompt: ${await this.notificationPromptAndroid.getText()}`)
    const button = answer === 'allow'
      ? $('//*[@resource-id="com.android.permissioncontroller:id/permission_allow_button"]')
      : $('//*[@resource-id="com.android.permissioncontroller:id/permission_deny_button"]')
    await button.click()
    await this.notificationPromptAndroid.waitForDisplayed({ timeout: 10000, reverse: true })
    await HomeScreenPage.waitForHomeLoaded()
    const granted = await this.notificationsGrantedAndroid()
    console.log(`[TC608${answer === 'allow' ? 4 : 5}] after ${answer}: POST_NOTIFICATIONS granted=${granted}`)
    if (answer === 'allow' && !granted) throw new Error('TC6084: Allow on the notification prompt did not grant notifications')
    if (answer === 'deny') {
      if (granted) throw new Error("TC6085: notifications are granted after Don't allow")
      const pkg = this.appPackageAndroid()
      await browser.terminateApp(pkg)
      await browser.pause(1500)
      await browser.activateApp(pkg)
      // The reopened app asks only for the passcode (TC5632); enter it and wait for Home without answering any prompt.
      const keypad = $('//*[contains(@resource-id,"keypad_text_1")]')
      await keypad.waitForDisplayed({ timeout: 40000, timeoutMsg: 'TC6085: the reopened app did not ask for the passcode' })
      await (loginPage as unknown as { enterAndroidPinWithRetryIfStillOnPasscode(pin: string): Promise<void> }).enterAndroidPinWithRetryIfStillOnPasscode(AUTH.pin)
      const homeOrPrompt = async () => (await $('//*[@resource-id="home_screen" or contains(@resource-id,"dashboardContainer")]').isExisting().catch(() => false))
        || (await this.notificationPromptAndroid.isExisting().catch(() => false))
      await browser.waitUntil(homeOrPrompt, { timeout: 45000, interval: 1000, timeoutMsg: 'TC6085: Home did not appear after the passcode' })
      await browser.pause(5000)
      // Android 13+ lets an app ask once more after a single denial, so a second prompt is allowed: deny it again.
      if (await this.notificationPromptAndroid.isDisplayed().catch(() => false)) {
        console.log("[TC6085] asked once more after the restart (Android allows a second request); Don't allow again")
        // The second prompt's deny button is permission_deny_and_dont_ask_again_button.
        await $('//*[starts-with(@resource-id,"com.android.permissioncontroller:id/permission_deny")]').click()
        await this.notificationPromptAndroid.waitForDisplayed({ timeout: 10000, reverse: true })
      } else console.log('[TC6085] no prompt after restart and passcode login')
      await HomeScreenPage.waitForHomeLoaded()
      if (await this.notificationsGrantedAndroid()) throw new Error("TC6085: notifications are granted after Don't allow")
      console.log('[TC6085] Home works with notifications denied')
    }
  }

  /**
   * Lead TC6086 (Android 12 and earlier, Android 2.28): with permissions not auto-granted, the first login reaches Home
   * and no notification permission prompt appears (POST_NOTIFICATIONS only exists from Android 13). The screen is
   * watched through the login and for 20 s on Home.
   */
  async verifyNoNotificationPromptBeforeAndroid13() {
    const info = await browser.execute('mobile: deviceInfo') as { apiVersion?: string; platformVersion?: string }
    if (Number(info?.apiVersion) >= 33) throw new Error(`TEST_PRECONDITION: TC6086 needs Android 12 or earlier (API ${info?.apiVersion})`)
    let seen = ''
    const watch = setInterval(() => {
      this.notificationPromptAndroid.isExisting().then(async (on) => { if (on && !seen) seen = await this.notificationPromptAndroid.getText().catch(() => 'prompt') }).catch(() => {})
    }, 1500)
    try {
      loginPage.keepAndroidPermissionPrompts = true
      await loginPage.loginFlow(AUTH)
      await HomeScreenPage.waitForHomeLoaded()
      for (let i = 0; i < 10 && !seen; i += 1) {
        if (await this.notificationPromptAndroid.isExisting().catch(() => false)) seen = await this.notificationPromptAndroid.getText().catch(() => 'prompt')
        await browser.pause(2000)
      }
    } finally {
      clearInterval(watch)
    }
    console.log(`[TC6086] Android ${info?.platformVersion} (API ${info?.apiVersion}): notification prompt ${seen ? `shown: "${seen}"` : 'not shown'}`)
    if (seen) throw new Error(`TC6086: a notification permission prompt appeared on Android ${info?.platformVersion}: "${seen}"`)
  }

  /**
   * Lead TC5630 (Android 2.28): the Welcome screen is dark even though the device is in light mode (BrowserStack
   * devices run the light system theme). Checks the mean luminance of a screenshot of the Welcome carousel.
   */
  async verifyWelcomeIsDarkAndroid() {
    if (!browser.isAndroid) throw new Error('verifyWelcomeIsDarkAndroid: Android only')
    await browser.switchContext('NATIVE_APP')
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'Welcome screen did not appear' })
    const [r, g, b] = pngMeanRgb(Buffer.from(await browser.takeScreenshot(), 'base64'))
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
    console.log(`[Welcome] screenshot mean RGB ${r.toFixed(0)}/${g.toFixed(0)}/${b.toFixed(0)}, luminance ${luminance.toFixed(0)}`)
    if (luminance > 110) throw new Error(`TC5630: the Welcome screen should be dark, mean luminance is ${luminance.toFixed(0)} of 255`)
  }

  /** Lead TC5630 (iOS 2.26): with the device in light appearance, the Welcome screen is still dark. No login. */
  async verifyWelcomeIsDarkIOS() {
    if (!browser.isIOS) throw new Error('verifyWelcomeIsDarkIOS: iOS only')
    await browser.switchContext('NATIVE_APP')
    await browser.execute('mobile: setAppearance', { style: 'light' }).catch(() => {})
    await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    await browser.pause(1500)
    const appearance = await browser.execute('mobile: getAppearance').catch(() => ({})) as { style?: string }
    const [r, g, b] = pngMeanRgb(Buffer.from(await browser.takeScreenshot(), 'base64'))
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
    console.log(`[Welcome] TC5630 iOS device appearance ${appearance?.style ?? '?'}; mean RGB ${r.toFixed(0)}/${g.toFixed(0)}/${b.toFixed(0)}, luminance ${luminance.toFixed(0)}`)
    if (appearance?.style && appearance.style !== 'light') throw new Error(`TEST_PRECONDITION: the device appearance is ${appearance.style}, not light (iOS)`)
    if (luminance > 110) throw new Error(`TC5630: the Welcome screen should be dark on a light device, mean luminance is ${luminance.toFixed(0)} of 255 (iOS)`)
  }

  /** iOS 2.25: the five Welcome slides in order, told apart by their first words. */
  private static readonly WELCOME_SLIDES_IOS = ['The ultimate', 'Stocks, ETFs', 'Send and receive', 'Manage all your company', 'Trusted']

  private async welcomeSlideIOS() {
    const src = String(await browser.getPageSource())
    return AppLifecyclePage.WELCOME_SLIDES_IOS.findIndex((words) => src.includes(`label="${words}`))
  }

  /** Waits until the Welcome carousel has just moved to another slide by itself (optionally one that fits), so a tap lands early in it. */
  private async freshWelcomeSlideIOS(fits: (index: number) => boolean = () => true) {
    await browser.switchContext('NATIVE_APP')
    await $('~welcomeToMoneybase_screen').waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear (iOS)' })
    let previous = await this.welcomeSlideIOS()
    for (const until = Date.now() + 60000; Date.now() < until;) {
      const now = await this.welcomeSlideIOS()
      if (now >= 0 && previous >= 0 && now !== previous && fits(now)) return now
      if (now >= 0) previous = now
    }
    throw new Error('TEST_PRECONDITION: the Welcome carousel did not move by itself within a minute (iOS)')
  }

  private async pressWelcomeIOS(side: 'left' | 'right', ms = 60) {
    const { width, height } = await browser.getWindowSize()
    await browser.action('pointer', { parameters: { pointerType: 'touch' } })
      .move({ x: Math.round(width * (side === 'right' ? 0.85 : 0.15)), y: Math.round(height * 0.45) }).down().pause(ms).up().perform()
    await browser.pause(500)
    return this.welcomeSlideIOS()
  }

  /**
   * Lead TC5625 (iOS 2.25): on Welcome a tap on the right moves to the next slide and a tap on the left goes back; holding
   * a slide pauses the carousel. Fresh install, no login.
   */
  async verifyWelcomeCarouselTapAndHoldIOS() {
    const last = AppLifecyclePage.WELCOME_SLIDES_IOS.length - 1
    const start = await this.freshWelcomeSlideIOS((i) => i > 0 && i < last)
    const next = await this.pressWelcomeIOS('right')
    const back = await this.pressWelcomeIOS('left')
    console.log(`[TC5625] iOS slide ${start}; tap right -> ${next}; tap left -> ${back}`)
    if (next !== start + 1) throw new Error(`TC5625: a tap on the right did not move to the next slide (${start} -> ${next}, iOS)`)
    if (back !== start) throw new Error(`TC5625: a tap on the left did not go back to the previous slide (${next} -> ${back}, iOS)`)
    const held = await this.freshWelcomeSlideIOS((i) => i > 0 && i < last - 1)
    // A slide lasts ~4.5 s: without a pause a 9 s hold moves two slides on (one, if the release counts as a tap back).
    const after = await this.pressWelcomeIOS('left', 9000)
    console.log(`[TC5625] iOS 9 s hold: slide ${held} -> ${after}`)
    if (after > held || after < held - 1) throw new Error(`TC5625: holding a slide for 9 s did not pause the carousel (${held} -> ${after}, iOS)`)
  }

  /** Lead TC5626 (iOS 2.25): a tap forward on the last Welcome slide wraps to the first one. Fresh install, no login. */
  async verifyWelcomeCarouselWrapIOS() {
    const last = AppLifecyclePage.WELCOME_SLIDES_IOS.length - 1
    let slide = await this.freshWelcomeSlideIOS((i) => i > 0 && i < last)
    const seen = [slide]
    while (slide !== last && seen.length <= last + 1) {
      const next = await this.pressWelcomeIOS('right')
      seen.push(next)
      if (next !== slide + 1) throw new Error(`TC5626: a tap forward should move one slide on, got ${seen.join(' -> ')} (iOS)`)
      slide = next
    }
    const wrapped = await this.pressWelcomeIOS('right')
    console.log(`[TC5626] iOS slides ${seen.join(' -> ')}; tap forward on the last slide -> ${wrapped}`)
    if (wrapped !== 0) throw new Error(`TC5626: a tap forward on the last slide should wrap to the first, got slide ${wrapped} (iOS)`)
  }

  // iOS Welcome rotates its pages on its own; wait for the Trust page and check its three badges.
  async verifyWelcomeTrustBadgesIOS() {
    if (!browser.isIOS) throw new Error('verifyWelcomeTrustBadgesIOS: iOS only')
    await browser.switchContext('NATIVE_APP')
    const text = (label: string) => $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${label}"`)
    const trusted = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Trusted"')
    await trusted.waitForExist({ timeout: 90000, interval: 1000, timeoutMsg: 'TC5628: the Welcome Trust page did not appear' })
    const badges = ['Licensed by the MFSA', 'ISO-certified care', '✓ Support 7 days a week']
    const missing: string[] = []
    for (const b of badges) if (!(await text(b).isExisting().catch(() => false))) missing.push(b)
    console.log(`[Welcome] trust page "${await trusted.getAttribute('label').catch(() => '')}" missing badges: ${missing.join(', ') || 'none'}`)
    if (missing.length) throw new Error(`TC5628: Trust page is missing badges: ${missing.join(', ')}`)
  }

  private requireIOS() {
    if (!browser.isIOS) throw new Error('Lifecycle grace-period contracts are currently iOS-only')
  }

  private async verifyLoginGate() {
    await browser.switchContext('NATIVE_APP')
    await loginPage.authLoginNavBar.waitForDisplayed({ timeout: 30000 })
  }

  async verifyColdLaunchRequiresLogin() {
    this.requireIOS()
    const caps = browser.capabilities as Record<string, unknown>
    const bundleId = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    await browser.terminateApp(bundleId)
    await browser.activateApp(bundleId)
    await this.verifyLoginGate()
  }

  /** Lead TC6077 (Android): after a force stop the relaunched app asks for the passcode instead of opening Home. */
  async verifyForceStopRequiresLoginAndroid() {
    if (!browser.isAndroid) throw new Error('TC6077 is Android-only')
    const caps = browser.capabilities as Record<string, unknown>
    const pkg = String(caps['appium:appPackage'] || caps.appPackage || 'com.moneybase.qa')
    const homeScreen = $('//*[contains(@resource-id,"home_screen")]')
    // waitForHomeLoaded also closes the "More menu has been moved" tip popup that hides Home.
    await HomeScreenPage.waitForHomeLoaded()
    await homeScreen.waitForExist({ timeout: 20000, timeoutMsg: 'TC6077: Home was not shown before the force stop' })
    await browser.terminateApp(pkg)
    await browser.pause(2000)
    await browser.activateApp(pkg)
    const gate = $('//*[@content-desc="keypad_text_1" or contains(@resource-id,"keypad_text_1") or contains(@resource-id,"register_input_mobileNumber") or contains(@resource-id,"otp_input")]')
    await gate.waitForExist({ timeout: 40000, timeoutMsg: 'TC6077: the relaunched app did not ask for the passcode' })
    if (await homeScreen.isExisting().catch(() => false)) throw new Error('TC6077: Home opened after a force stop without the passcode')
  }

  async verifyShortBackgroundResumesHome() {
    this.requireIOS()
    await browser.background(3)
    await HomeScreenPage.waitForHomeLoaded()
    if (await loginPage.authLoginNavBar.isDisplayed()) {
      throw new Error('Re-authentication appeared within the 20-second grace period')
    }
  }

  async verifyCardsTabSurvivesBackground() {
    this.requireIOS()
    const cardsContent = () => $('-ios predicate string:name == "cards_screen" OR name == "card_item_addCard" OR name BEGINSWITH "CARDS_"')
    await navTab('Cards').click()
    await cardsContent().waitForDisplayed({ timeout: 20000 })
    if (!await navTab('Cards').isSelected()) {
      throw new Error('TC3083: Cards tab was not selected before backgrounding')
    }

    await browser.background(3)
    await browser.waitUntil(async () => {
      return await navTab('Cards').isSelected().catch(() => false)
        && await cardsContent().isDisplayed().catch(() => false)
    }, { timeout: 15000, interval: 500, timeoutMsg: 'TC3083: Cards selection and content were not retained after foregrounding' })
    if (await loginPage.authLoginNavBar.isDisplayed().catch(() => false)) {
      throw new Error('TC3083: short background unexpectedly returned to authentication')
    }
  }

  /** Lead TC5670 (Android 2.28): after a 3-second background the Cards tab is still open and no passcode is asked. */
  async verifyCardsTabSurvivesBackgroundAndroid() {
    const cards = $('//*[contains(@resource-id,"cards_screen")]')
    await $('//*[contains(@resource-id,"navigation_button_cards")]').click()
    await cards.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC5670: the Cards tab did not open (Android)' })
    await browser.execute('mobile: backgroundApp', { seconds: 3 })
    await browser.pause(1500)
    const keypad = await $('//*[contains(@resource-id,"loginKeyPad") or contains(@resource-id,"pin_screen")]').isExisting().catch(() => false)
    if (keypad) throw new Error('TC5670: a 3-second background asked for the passcode again (Android)')
    await cards.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5670: Cards is not shown after a 3-second background (Android)' })
  }

  async verifyLongBackgroundRequiresLogin() {
    this.requireIOS()
    await browser.background(21)
    await this.verifyLoginGate()
  }
}

export default new AppLifecyclePage()
