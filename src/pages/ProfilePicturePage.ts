import { $, $$, browser } from '@wdio/globals'
import BasePage from './BasePage'
import pricePlan from './PricePlanPage'
import { pngRegionStats } from '../helpers/pngStats'

type Colour = [number, number, number]

/** The profile picture at the top of More (iOS 2.26). Used on throwaway applicants only. */
class ProfilePicturePage extends BasePage {
  // The picture itself is the button "Camera" in the navigation bar; the menu's "Camera" entry sits lower.
  private get picture() {
    return $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Camera" AND rect.y < 100')
  }

  private menuEntry(label: string) {
    return $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${label}" AND rect.y > 100`)
  }

  private button(label: string) {
    return $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${label}"`)
  }

  async open() {
    await pricePlan.openMoreTab()
    await this.picture.waitForExist({ timeout: 15000, timeoutMsg: 'More shows no profile picture control (iOS)' })
    await browser.pause(3000)
  }

  /** Mean colour of the middle of the picture. */
  private async colour(): Promise<Colour> {
    const { x, y, width, height } = await browser.getElementRect((await this.picture.getElement()).elementId)
    const screen = await browser.getWindowRect()
    const shot = Buffer.from(await browser.takeScreenshot(), 'base64')
    return pngRegionStats(shot, 1, [
      (x + width * 0.25) / screen.width, (y + height * 0.25) / screen.height,
      (x + width * 0.7) / screen.width, (y + height * 0.7) / screen.height,
    ]).mean
  }

  private differs(a: Colour, b: Colour) {
    return a.some((v, i) => Math.abs(v - b[i]) > 20)
  }

  private async restart(pin: string) {
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    await browser.terminateApp(app)
    await browser.pause(2000)
    await browser.activateApp(app)
    await $('~loginKeyPad_1').waitForExist({ timeout: 40000, timeoutMsg: 'No passcode keypad after a restart (iOS)' })
    await browser.pause(1000)
    for (const d of pin) {
      await $(`~loginKeyPad_${d}`).click()
      await browser.pause(500)
    }
    // An unverified applicant is met by the identity sheet; it is always closed, never continued.
    const sheet = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Verify your identity"')
    await browser.waitUntil(async () => {
      if (await sheet.isExisting().catch(() => false)) {
        await $('~modal_button_close').click().catch(() => {})
        return false
      }
      return $('~home_screen_view').isExisting().catch(() => false)
    }, { timeout: 45000, interval: 1500, timeoutMsg: 'The passcode did not open Home after a restart (iOS)' })
    await this.open()
  }

  private async chooseFromPhotos() {
    await this.menuEntry('Photos').click()
    const photo = $('-ios predicate string:type == "XCUIElementTypeImage" AND label BEGINSWITH "Photo"')
    await photo.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: the photo library lists no photos (iOS)' })
    await browser.pause(1500)
    await photo.click()
    await this.button('Choose').waitForExist({ timeout: 15000, timeoutMsg: 'A picked photo offers no Choose (iOS)' })
    await browser.pause(1500)
    await this.button('Choose').click()
  }

  private async takeWithCamera() {
    await this.menuEntry('Camera').click()
    await this.button('Take Picture').waitForExist({ timeout: 20000, timeoutMsg: 'Camera did not open the camera (iOS)' })
    await browser.pause(3000)
    await this.button('Take Picture').click()
    await this.button('Use Photo').waitForExist({ timeout: 15000, timeoutMsg: 'A taken picture offers no Use Photo (iOS)' })
    await browser.pause(1500)
    await this.button('Use Photo').click()
  }

  /** Changes the picture, then checks that More shows another one and that it is still there after a restart. */
  async verifyChangeIOS(tc: string, from: 'Photos' | 'Camera', pin: string) {
    const before = await this.colour()
    await this.picture.click()
    await this.menuEntry('Photos').waitForExist({ timeout: 10000, timeoutMsg: `${tc}: the picture opened no Camera / Photos menu (iOS)` })
    await browser.pause(1000)
    if (from === 'Photos') await this.chooseFromPhotos()
    else await this.takeWithCamera()
    await this.picture.waitForExist({ timeout: 20000, timeoutMsg: `${tc}: More did not come back after the picture (iOS)` })
    let after = before
    const atOnce = await browser.waitUntil(async () => {
      after = await this.colour()
      return this.differs(before, after)
    }, { timeout: 30000, interval: 3000 }).then(() => true).catch(() => false)
    // Staging needs a while to set a new applicant up: one restarted 20 seconds after Home was refused at the passcode with
    // "Your account type is not yet supported on Moneybase" and signed out (2026-12-16).
    await browser.pause(60000)
    await this.restart(pin)
    const reopened = await this.colour()
    const kept = this.differs(before, reopened)
    const rgb = (c: Colour) => c.map((v) => v.toFixed(0)).join('/')
    console.log(`[ProfilePicture] ${tc} iOS from ${from}: before ${rgb(before)}, after ${rgb(after)} (changed=${atOnce}), after a restart ${rgb(reopened)} (changed=${kept})`)
    if (!atOnce && !kept) throw new Error(`${tc}: the profile picture did not change, not even after a restart (iOS)`)
    if (!atOnce) throw new Error(`${tc}: the new profile picture shows only after a restart (iOS)`)
    if (!kept) throw new Error(`${tc}: the new profile picture was gone after a restart (iOS)`)
  }

  /**
   * Lead TC5454: with the camera refused in the iOS prompt, Camera takes no picture and the app says so or comes back;
   * the picture stays as it was and the menu still opens. Changes nothing, so it may run on a daily account.
   */
  async verifyCameraDeniedIOS() {
    const before = await this.colour()
    await this.picture.click()
    await this.menuEntry('Camera').waitForExist({ timeout: 10000, timeoutMsg: 'TC5454: the picture opened no Camera / Photos menu (iOS)' })
    await browser.pause(1000)
    await this.menuEntry('Camera').click()
    const prompt = $('-ios predicate string:type == "XCUIElementTypeAlert" AND label CONTAINS[c] "Access the Camera"')
    await prompt.waitForExist({ timeout: 15000, timeoutMsg: 'TC5454: Camera did not ask for the camera permission (iOS)' })
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Don’t Allow", "Don\'t Allow"}').click()
    await browser.pause(4000)
    const labels = async () => [...new Set([...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button|Alert) [^>]*?label="([^"]{1,200})"/g)].map((m) => m[1]))]
    const denied = await labels()
    console.log(`[ProfilePicture] TC5454 iOS after Don't Allow: ${denied.slice(0, 40).join(' | ')}`)
    if (await this.button('Take Picture').isExisting().catch(() => false)) {
      // iOS opens the camera screen without a picture; it is left with Cancel.
      await this.button('Cancel').click()
    } else {
      for (const label of ['Cancel', 'OK', 'Close']) {
        if (await this.picture.isExisting().catch(() => false)) break
        if (await this.button(label).isExisting().catch(() => false)) await this.button(label).click().catch(() => {})
      }
    }
    await this.picture.waitForExist({ timeout: 15000, timeoutMsg: 'TC5454: there is no way back to More after the camera was refused (iOS)' })
    await browser.pause(2000)
    const after = await this.colour()
    if (this.differs(before, after)) throw new Error('TC5454: the profile picture changed although the camera was refused (iOS)')
    await this.picture.click()
    await this.menuEntry('Photos').waitForExist({ timeout: 10000, timeoutMsg: 'TC5454: the picture menu does not open again after the camera was refused (iOS)' })
  }
}

export default new ProfilePicturePage()
