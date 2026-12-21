import { $, $$, browser } from '@wdio/globals'
import BasePage from './BasePage'
import TransactionsPage from './TransactionsPage'

/**
 * Attached Files on a transaction's details (iOS 2.26): Upload Files offers Photo Library, Take Photo and Choose File; an
 * attached file is a tile named by upload time (16Dec-1137.png) with a red close button. The specs remove what they add.
 */
class TransactionAttachmentsPage extends BasePage {
  /** How many items the photo picker allowed when it was last open. */
  private pickerAllows = NaN

  /** The transaction in use: its place in Home's Recent Activity. */
  private row = 1

  private get upload() {
    return $('-ios predicate string:label == "Upload Files"')
  }

  private get preview() {
    return $('~QLPreviewControllerView')
  }

  private button(label: string) {
    return $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${label}"`)
  }

  private async fileLabels() {
    const found = await $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^[0-9]{2}[A-Z][a-z]{2}-[0-9]{4}.*[.][A-Za-z]{3,4}$"').getElements()
    const names: string[] = []
    for (const el of found) names.push(String(await el.getAttribute('label').catch(() => '')))
    return names
  }

  /** Close buttons of the files on screen that are not busy: during an upload or deletion iOS lists them as not accessible. */
  private async deleteButtons() {
    return $$('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="Attached Files"]]//XCUIElementTypeButton[@label="Close" and @accessible="true"]').getElements()
  }

  /** The number of files on screen that are not being uploaded or deleted. */
  private async count() {
    return (await this.deleteButtons()).length
  }

  private async waitForCount(expected: number, message: string) {
    await browser.waitUntil(async () => (await this.count()) === expected, { timeout: 60000, interval: 1500, timeoutMsg: message })
  }

  /** Opens the first of the latest transactions that has no files: one left by an interrupted run may refuse to go. */
  async openTransaction() {
    for (this.row = 1; this.row <= 4; this.row += 1) {
      await this.openRow()
      const files = await this.fileLabels()
      console.log(`[Attachments] recent transaction ${this.row}: ${files.join(', ') || 'no files'}`)
      if (!files.length) return
      await $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]').click()
      await browser.pause(2000)
    }
    throw new Error('TEST_PRECONDITION: the four latest transactions all have files left on them (iOS)')
  }

  private async openRow() {
    await new TransactionsPage().openFirstRecentTransactionIOS(this.row)
    await this.upload.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the transaction details show no Upload Files (iOS)' })
    await browser.pause(3000)
  }

  private async reopenTransaction() {
    await $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]').click()
    await this.openRow()
  }

  /** Waits until no file on screen is being uploaded or deleted. */
  private async waitUntilIdle(timeout: number) {
    return browser.waitUntil(async () => (await this.fileLabels()).length === (await this.count()), { timeout, interval: 1500 })
      .then(() => true).catch(() => false)
  }

  /** Deletes a file on screen; returns the error the app showed, if any. Staging can take a minute and then refuse. */
  private async deleteFirst() {
    const [close] = await this.deleteButtons()
    const started = Date.now()
    if (!close) {
      await browser.pause(3000)
      return { error: 'every file is busy', seconds: 3 }
    }
    await close.click()
    let error = await this.confirmDeleteIfAsked()
    const read = async () => {
      error ||= (await this.screenTexts()).find((l) => /error occurred|went wrong/i.test(l)) ?? ''
    }
    await read()
    await browser.pause(1500)
    while (Date.now() - started < 90000 && !error && (await this.fileLabels()).length !== (await this.count())) {
      await read()
      await browser.pause(1000)
    }
    await read()
    return { error, seconds: Math.round((Date.now() - started) / 1000) }
  }

  /**
   * Removes every attached file (also ones left by an interrupted run) and returns the names that went. The files are a
   * strip that scrolls sideways and iOS lists only the tiles on screen (about four), so this repeats until none is left.
   */
  async deleteAll(budgetMs = 420000) {
    const gone: string[] = []
    const started = Date.now()
    let refusals = 0
    await this.waitUntilIdle(60000)
    while (Date.now() - started < budgetMs) {
      const before = await this.fileLabels()
      if (!before.length) {
        await browser.pause(3000)
        if (!(await this.fileLabels()).length) return gone
        continue
      }
      const { error, seconds } = await this.deleteFirst()
      const after = await this.fileLabels()
      const left = [...after]
      const removed = before.filter((name) => { const k = left.indexOf(name); if (k >= 0) left.splice(k, 1); return k < 0 })
      console.log(`[Attachments] delete: ${before.join(', ')} -> ${after.join(', ') || 'none'} in ${seconds} s${error ? `; error "${error}"` : ''}`)
      gone.push(...removed)
      refusals = removed.length || error === 'every file is busy' ? 0 : refusals + 1
      if (refusals === 3) throw new Error(`The app refused three times to delete ${after.join(', ')}${error ? `: ${error}` : ''} (iOS)`)
      // A tile can stay busy for minutes on this screen; opening the transaction again shows what is really attached.
      if (error === 'every file is busy' || (!error && !removed.length)) await this.reopenTransaction()
    }
    throw new Error(`Attached files are still there after ${Math.round(budgetMs / 60000)} minutes of deleting: ${(await this.fileLabels()).join(', ')} (iOS)`)
  }

  /** Confirms the question of a tapped close button; returns the text of an alert that only has OK, which is a refusal. */
  private async confirmDeleteIfAsked() {
    await browser.pause(1500)
    for (const label of ['Delete', 'Yes', 'Confirm', 'Remove', 'OK']) {
      if (!(await this.button(label).isExisting().catch(() => false))) continue
      const refusal = label === 'OK' ? String(await browser.getAlertText().catch(() => '')) || 'an alert with OK' : ''
      console.log(refusal ? `[Attachments] the app answered: ${refusal.split('\n').join(' ')}` : `[Attachments] delete is confirmed with "${label}"`)
      await this.button(label).click().catch(() => {}) // the session's auto-accept may have answered it already
      return refusal
    }
    return ''
  }

  private async openSource(source: 'Photo Library' | 'Take Photo' | 'Choose File') {
    await this.upload.click()
    await this.button(source).waitForExist({ timeout: 10000, timeoutMsg: `Upload Files does not offer ${source} (iOS)` })
    await this.button(source).click()
  }

  private async pickPhotos(howMany: number) {
    await this.openSource('Photo Library')
    const photos = () => $$('-ios predicate string:type == "XCUIElementTypeImage" AND label BEGINSWITH "Photo"').getElements()
    await browser.waitUntil(async () => (await photos()).length > 0, { timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: the photo library shows no photo (iOS)' })
    // "Select up to 4 items." is what the app still allows: 10 less the files already attached.
    const hint = (await this.screenTexts()).find((l) => /Select up to \d+/i.test(l)) ?? ''
    this.pickerAllows = Number((hint.match(/\d+/) ?? ['NaN'])[0])
    const shown = await photos()
    const picked = Math.min(howMany, shown.length)
    for (let i = 0; i < picked; i += 1) {
      await shown[i].click()
      await browser.pause(700)
    }
    // With room for one more file the iOS picker takes the photo on the tap and shows no Add.
    if (await this.button('Add').waitForExist({ timeout: 4000 }).then(() => true).catch(() => false)) await this.button('Add').click()
    await this.upload.waitForExist({ timeout: 15000 })
    return picked
  }

  /** Lead TC5439: a photo from the library is attached and is still there when the transaction is opened again. */
  async verifyAttachFromLibrary() {
    await this.deleteAll()
    await this.pickPhotos(1)
    await this.waitForCount(1, 'TC5439: the photo from the library was not attached (iOS)')
    await this.reopenTransaction()
    await this.waitForCount(1, 'TC5439: the attached photo is gone after opening the transaction again (iOS)')
    console.log(`[Attachments] TC5439 iOS attached from the library: ${(await this.fileLabels()).join(', ')}`)
  }

  /** Lead TC5441 (image half): tapping an attached image downloads it and opens the preview. */
  async verifyPreview() {
    const [name] = await this.fileLabels()
    if (!name) throw new Error('TEST_PRECONDITION: TC5441: no attached file to preview (iOS)')
    const label = await browser.getElementRect((await $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${name}"`).getElement()).elementId)
    const tile = { x: Math.round(label.x + label.width / 2), y: Math.round(label.y - 35) }
    // The first tap downloads the file; the preview opens by itself or with the next tap.
    for (let i = 0; i < 3 && !(await this.preview.isExisting().catch(() => false)); i += 1) {
      await browser.execute('mobile: tap', tile)
      await this.preview.waitForExist({ timeout: 15000 }).catch(() => {})
    }
    if (!(await this.preview.isExisting().catch(() => false))) throw new Error(`TC5441: tapping ${name} opened no preview (iOS)`)
    await browser.pause(2000)
    const canvas = await $('~Image canvas').isExisting().catch(() => false)
    console.log(`[Attachments] TC5441 iOS preview of ${name} open, image shown=${canvas}`)
    if (!canvas) throw new Error(`TC5441: the preview of ${name} shows no image (iOS)`)
    if (!(await this.button('Done').isExisting().catch(() => false))) {
      await browser.execute('mobile: tap', { x: 196, y: 200 }) // the preview hides its bar until it is tapped
      await browser.pause(1500)
    }
    await this.button('Done').click()
    await this.upload.waitForExist({ timeout: 15000, timeoutMsg: 'TC5441: closing the preview did not return to the transaction (iOS)' })
  }

  /** Lead TC5440: a photo taken with the camera is attached. */
  async verifyAttachFromCamera() {
    const before = await this.count()
    await this.openSource('Take Photo')
    await this.button('Take Picture').waitForExist({ timeout: 20000, timeoutMsg: 'TC5440: Take Photo opened no camera (iOS)' })
    await browser.pause(1500)
    await this.button('Take Picture').click()
    await this.button('Use Photo').waitForExist({ timeout: 20000, timeoutMsg: 'TC5440: the camera offers no Use Photo (iOS)' })
    await this.button('Use Photo').click()
    await this.waitForCount(before + 1, 'TC5440: the photo taken with the camera was not attached (iOS)')
    console.log(`[Attachments] TC5440 iOS attached from the camera: ${before} -> ${before + 1} files`)
  }

  /** Lead TC5442: the close button removes an attached file, also after the transaction is opened again. */
  async verifyDelete() {
    const before = await this.count()
    if (!before) throw new Error('TEST_PRECONDITION: TC5442: no attached file to delete (iOS)')
    await (await this.deleteButtons())[0].click()
    await this.confirmDeleteIfAsked()
    await this.waitForCount(before - 1, 'TC5442: the attached file was not removed (iOS)')
    await this.reopenTransaction()
    const after = await this.count()
    console.log(`[Attachments] TC5442 iOS files: ${before} -> ${after} after opening the transaction again`)
    if (after !== before - 1) throw new Error(`TC5442: ${after} files after deleting one of ${before} and opening the transaction again (iOS)`)
  }

  /** Lead TC5443: with 10 files attached Upload Files offers no more sources. The caller removes the files. */
  async verifyLimitOfTen() {
    await this.deleteAll()
    // A file is named by the minute of its upload, so one photo a minute gives ten different names to count.
    const names = new Set<string>()
    for (let i = 1; i <= 10; i += 1) {
      await this.pickPhotos(1)
      if (Number.isFinite(this.pickerAllows) && this.pickerAllows !== 11 - i) throw new Error(`TEST_PRECONDITION: TC5443: the picker allows ${this.pickerAllows} photos with ${i - 1} attached (iOS)`)
      await browser.pause(3000)
      if (!(await this.waitUntilIdle(60000))) throw new Error(`TEST_PRECONDITION: TC5443: photo ${i} was not uploaded (iOS)`)
      const minute = new Date().getMinutes()
      for (const name of await this.fileLabels()) names.add(name)
      console.log(`[Attachments] TC5443 iOS: photo ${i} attached, the picker allowed ${this.pickerAllows}; ${names.size} different names seen`)
      if (i < 10) await browser.waitUntil(async () => new Date().getMinutes() !== minute, { timeout: 65000, interval: 2000 })
    }
    if (names.size !== 10) throw new Error(`TEST_PRECONDITION: TC5443: ${names.size} files were attached instead of 10: ${[...names].join(', ')} (iOS)`)
    const sourcesOffered = async () => {
      if (!(await this.upload.isExisting().catch(() => false))) return false
      await this.upload.click().catch(() => {})
      return this.button('Photo Library').waitForExist({ timeout: 6000 }).then(() => true).catch(() => false)
    }
    const offeredAtTen = await sourcesOffered()
    console.log(`[Attachments] TC5443 iOS with 10 files: Upload Files shown=${await this.upload.isExisting().catch(() => false)}, sources offered=${offeredAtTen}`)
    if (offeredAtTen) throw new Error('TC5443: Upload Files still offers its sources with 10 files attached (iOS)')
  }

  /** Lead TC5444: attaches one photo online; the caller then switches the network off. */
  async attachOneForOffline() {
    await this.deleteAll()
    await this.pickPhotos(1)
    await this.waitForCount(1, 'TEST_PRECONDITION: TC5444: the photo was not attached online (iOS)')
  }

  private async screenTexts() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|Alert) [^>]*?label="([^"]{1,90})"/g)].map((m) => m[1]))]
  }

  /** Lead TC5444, network off: Upload Files starts no upload and the close button does not remove the attached file. */
  async verifyOfflineChangesNothing() {
    await this.upload.click()
    const offered = await this.button('Photo Library').waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)
    console.log(`[Attachments] TC5444 iOS offline, Upload Files offers sources=${offered}: ${(await this.screenTexts()).slice(-12).join(' | ')}`)
    if (offered) throw new Error('TC5444: offline, Upload Files still offers its sources (iOS)')
    const [close] = await this.deleteButtons()
    if (close) {
      await close.click()
      await this.confirmDeleteIfAsked()
      await browser.pause(4000)
      console.log(`[Attachments] TC5444 iOS offline after the close button: ${(await this.screenTexts()).slice(-12).join(' | ')}`)
    }
    if (!(await this.fileLabels()).length) throw new Error('TC5444: offline, the attached file disappeared after its close button was tapped (iOS)')
  }

  /** Lead TC5444, network back: the file attached before is still the only one. */
  async verifyStillAttachedOnline() {
    await this.reopenTransaction()
    await this.waitForCount(1, 'TC5444: the attached file is not there any more once the network is back (iOS)')
  }
}

export default new TransactionAttachmentsPage()
