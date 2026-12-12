import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AutoTopUpPage from '../../../pages/AutoTopUpPage'
import { AUTH } from '../../../data/credentials'

// POP's card *0036 was added less than 30 days ago (2026-12). Opens a new Auto Top-Up and picks it; nothing is saved.
// Once the card is older than 30 days, point AUTO_TOP_UP_RECENT_CARD at a newer card.
const CARD = process.env.AUTO_TOP_UP_RECENT_CARD || '0036'

describe('[TC5776] PAY-070 [TC3341] Auto Top-Up with a recently added card', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AutoTopUpPage()

  it('[TC5776/TC3341] A card added less than 30 days ago cannot be selected', async function () {
    await loginPage.loginFlow(AUTH)
    await page.openFromHome()
    await page.goToAutoTopUpList()
    await page.tapAddNew()
    if (browser.isIOS) await page.verifyRecentCardNotSelectableIOS(CARD)
    else await page.verifyRecentCardNotSelectableAndroid(CARD)
  })
})
