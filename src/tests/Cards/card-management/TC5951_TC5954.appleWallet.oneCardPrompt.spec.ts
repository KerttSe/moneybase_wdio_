import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import page from '../../../pages/WalletPromptPage'

// iOS 2.26, MUM (one active card of its own). The prompt shows once, after the first login on an install, so both cases
// read the same one. Add to Apple Wallet is never tapped.
describe('[TC5951] [TC5954] Apple Wallet prompt with one card', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))
  let seen: { prompt: string[]; info: string[] } | undefined

  before(async function () {
    if (!browser.isIOS) return this.skip()
    seen = await page.readOneCardPromptIOS(AUTH)
  })

  it('[TC5951] The first login offers the one active card for Apple Wallet', async () => {
    const prompt = seen?.prompt ?? []
    for (const text of ['Add your new card to Apple Wallet', 'Add to Apple Wallet']) {
      if (!prompt.includes(text)) throw new Error(`TC5951: the prompt does not show "${text}": ${prompt.join(' | ')} (iOS)`)
    }
    if (prompt.includes('Choose a card to add')) throw new Error('TC5951: the prompt asks to choose a card although there is one (iOS)')
  })

  it('[TC5954] Learn more about Apple Pay shows information about Apple Pay', async () => {
    const info = seen?.info ?? []
    const left = !info.includes('Add your new card to Apple Wallet')
    if (!left || !info.some((l) => /Apple Pay|apple\.com/i.test(l))) throw new Error(`TC5954: no information about Apple Pay opened: ${info.join(' | ')} (iOS)`)
  })
})
