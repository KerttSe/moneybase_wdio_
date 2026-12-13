import { loginPage } from '../../../pages/LoginPage'
import AutoTopUpPage from '../../../pages/AutoTopUpPage'
import { AUTH } from '../../../data/credentials'

// Opens a new Auto Top-Up with POP's card *0036 and types into the custom amount; nothing is saved.
const CARD = process.env.AUTO_TOP_UP_DIGITS_CARD || AUTH.cardLastFour || '0036'

describe('[TC5789] Auto Top-Up custom amount digit limit', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))
  const page = new AutoTopUpPage()

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await page.openFromHome()
    await page.goToAutoTopUpList()
    await page.tapAddNew()
    await page.selectCard(CARD)
    await page.selectCurrency('Euro')
    await page.openValidationAmountEditor()
  })

  it('[TC5789] The custom amount accepts at most 9 digits', async function () {
    await page.verifyCustomAmountMaxDigits()
  })
})
