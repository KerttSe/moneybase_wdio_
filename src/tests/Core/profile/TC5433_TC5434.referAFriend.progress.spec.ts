import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import more from '../../../pages/MoreMenuPage'
import { AUTH } from '../../../data/credentials'

// Read-only. LAZ40012 has invited friends (Stella Cisk, Sengali Manta, … with In progress / Expired statuses).
describe('[TC5433] [TC5434] [TC5433/TC5434] Refer a Friend campaign and friends', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('[TC5433/TC5434] Shows the campaign end date and the invited friends with their progress', async function () {
    await more.verifyReferralCampaignAndFriends()
  })
})
