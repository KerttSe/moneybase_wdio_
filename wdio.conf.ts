import * as dotenv from 'dotenv'
import type { Options } from '@wdio/types'
import { browser } from '@wdio/globals'
import { execSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, resolve, sep } from 'node:path'
import { attachFailureArtifacts, writeAllureEnvironment, writeAllureExecutor } from './src/helpers/allure.helper'
import { getLastBrowserStackStep } from './src/helpers/browserstack.helper'
import { classifyFailureReason } from './src/helpers/failureClassification.helper'
// wdio loads this file as an ES module, so the shared CommonJS lane module needs createRequire.
// wdio and the CI workflow always run from the repository root.
const regressionLanes: {
  slotForSpec: (specName: string) => string
  laneOrder: (lane: string) => string[]
} = createRequire(resolve('wdio.conf.ts'))('./scripts/regressionLanes.cjs')

const envBaseDir = process.env.INIT_CWD ?? process.env.PWD ?? process.cwd()
const envPath = resolve(envBaseDir, '.env')
dotenv.config({ path: envPath })

// The business holder fixture is the secondary account (same phone), so CI only needs the MB_ALT_* secrets.
// CI passes the secondary account as AUTH_OTP_* (no MB_ALT_*), so fall back through both, like credentials.ts.
for (const [target, ...sources] of [
  ['BH_MB_PHONE', 'MB_ALT_PHONE', 'AUTH_OTP_MB_PHONE'],
  ['BH_MB_PIN', 'MB_ALT_PIN', 'AUTH_OTP_MB_PIN'],
  ['BH_OTP_PHONE', 'MB_ALT_OTP_PHONE', 'AUTH_OTP_OTP_PHONE'],
]) {
  const value = sources.map((name) => process.env[name]?.trim()).find(Boolean)
  if (!process.env[target]?.trim() && value) process.env[target] = value
}






const requireEnv = (name: string): string => {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `[BrowserStack] Missing env ${name}. Fill it in .env / CI secrets and re-run (BROWSERSTACK=true).`,
    )
  }
  return value
}

const useBrowserStack = process.env.BROWSERSTACK === 'true'
const platformFilter = process.env.PLATFORM?.toLowerCase()
const androidUdid = process.env.ANDROID_UDID?.trim()
const androidUseInstalledApp = process.env.ANDROID_USE_INSTALLED_APP === 'true'
const androidApp = process.env.ANDROID_APP?.trim() || '/Users/dmytrokertys/Desktop/app/app-qa-debug.apk'
const androidAppPackage = process.env.ANDROID_APP_PACKAGE?.trim() || 'com.moneybase.qa'
const androidAppActivity = process.env.ANDROID_APP_ACTIVITY?.trim() || 'com.moneybase.views.activities.LoginActivity'
if (!useBrowserStack && platformFilter !== 'ios' && androidUseInstalledApp && !androidUdid) {
  throw new Error('ANDROID_USE_INSTALLED_APP=true requires an explicit ANDROID_UDID')
}
const iosUdid = process.env.IOS_UDID?.trim()
const iosDeviceName = process.env.IOS_DEVICE_NAME?.trim() || (iosUdid ? 'iPhone' : 'iPhone 17 Pro')
const iosApp = process.env.IOS_APP?.trim() || '/Users/dmytrokertys/Desktop/app/moneybase.app'
// A real iPhone runs the build already installed on it (e.g. from TestFlight) and signs WebDriverAgent with the
// developer team; set IOS_REAL_DEVICE=true with IOS_UDID and IOS_XCODE_ORG_ID.
const iosRealDevice = process.env.IOS_REAL_DEVICE === 'true'
if (!useBrowserStack && iosRealDevice && (!iosUdid || !process.env.IOS_XCODE_ORG_ID?.trim())) {
  throw new Error('IOS_REAL_DEVICE=true requires IOS_UDID and IOS_XCODE_ORG_ID')
}
const iosAppCapabilities: Record<string, unknown> = iosRealDevice
  ? {
    'appium:bundleId': process.env.BS_IOS_BUNDLE_ID?.trim() || 'com.moneybase.quality',
    'appium:xcodeOrgId': process.env.IOS_XCODE_ORG_ID?.trim(),
    'appium:xcodeSigningId': process.env.IOS_XCODE_SIGNING_ID?.trim() || 'Apple Development',
    'appium:updatedWDABundleId': process.env.IOS_WDA_BUNDLE_ID?.trim() || 'com.dkertys.WebDriverAgentRunner',
    'appium:allowProvisioningDeviceRegistration': true,
    // On a personal phone, decline system prompts (camera, photos, location) instead of accepting them.
    'appium:autoAcceptAlerts': false,
    'appium:autoDismissAlerts': true,
    // Xcode 26.2's static analyzer crashes building WebDriverAgent, so a copy built once with
    // RUN_CLANG_STATIC_ANALYZER=NO is reused from IOS_WDA_DERIVED_DATA when set.
    ...(process.env.IOS_WDA_DERIVED_DATA?.trim()
      ? { 'appium:usePrebuiltWDA': true, 'appium:derivedDataPath': process.env.IOS_WDA_DERIVED_DATA.trim(), 'appium:useNewWDA': false }
      : {}),
  }
  : { 'appium:app': iosApp }
const onboardingCameraMediaUrls = [
  process.env.ONBOARDING_CAMERA_FRONT_MEDIA_URL,
  process.env.ONBOARDING_CAMERA_BACK_MEDIA_URL,
  process.env.ONBOARDING_CAMERA_FACE_MEDIA_URL,
].filter(Boolean)
const onboardingCameraVideoMediaUrls = [
  process.env.ONBOARDING_CAMERA_FRONT_VIDEO_MEDIA_URL,
  process.env.ONBOARDING_CAMERA_BACK_VIDEO_MEDIA_URL,
  process.env.ONBOARDING_CAMERA_LIVE_VIDEO_MEDIA_URL,
].filter(Boolean)
const enableBrowserStackVideoInjection =
  process.env.BS_ENABLE_CAMERA_VIDEO_INJECTION === 'false'
    ? false
    : process.env.BS_ENABLE_CAMERA_VIDEO_INJECTION === 'true' || onboardingCameraVideoMediaUrls.length > 0
const enableBrowserStackCameraInjection =
  process.env.BS_ENABLE_CAMERA_IMAGE_INJECTION === 'false'
    ? false
    : process.env.BS_ENABLE_CAMERA_IMAGE_INJECTION === 'true' || onboardingCameraMediaUrls.length > 0
const enableBrowserStackCameraPreview = process.env.BS_ENABLE_CAMERA_PREVIEW === 'true'
const envFlag = (name: string, defaultValue: boolean) => {
  const value = process.env[name]?.trim().toLowerCase()
  if (value === undefined || value === '') return defaultValue
  return ['1', 'true', 'yes', 'on'].includes(value)
}
const envPositiveInteger = (name: string, defaultValue: number) => {
  const value = Number(process.env[name])
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : defaultValue
}
const cliValue = (name: string) => {
  const eqArg = process.argv.find(arg => arg.startsWith(`--${name}=`))
  if (eqArg) return eqArg.slice(name.length + 3)

  const index = process.argv.indexOf(`--${name}`)
  if (index >= 0) return process.argv[index + 1]

  return undefined
}
const normalizeTag = (value?: string) => value?.trim().replace(/^\.?\//, '').replace(/[^\w.-]+/g, '-')
const cliSuiteTag = normalizeTag(cliValue('suite'))
const cliSpecTag = normalizeTag(cliValue('spec') ? basename(cliValue('spec') as string) : undefined)

const browserStackBuildTags = (platform: 'android' | 'ios') => [
  platform,
  ...(cliSuiteTag ? [cliSuiteTag] : []),
  ...(cliSpecTag ? [cliSpecTag] : []),
  ...(process.env.BS_BUILD_TAGS ? process.env.BS_BUILD_TAGS.split(',').map(t => t.trim()).filter(Boolean) : []),
]
const browserStackServicePlatform = platformFilter === 'ios' ? 'ios' : 'android'
const browserStackServiceBuildTags = browserStackBuildTags(browserStackServicePlatform)
const allureResultsDir = process.env.ALLURE_RESULTS_DIR || 'allure-results'
const allureReportDir = process.env.ALLURE_REPORT_DIR || 'allure-report'
const browserStackDebugOptions = {
  debug: envFlag('BS_DEBUG', true),
  appiumLogs: envFlag('BS_APPIUM_LOGS', true),
  deviceLogs: envFlag('BS_DEVICE_LOGS', true),
  networkLogs: envFlag('BS_NETWORK_LOGS', true),
  ...(envFlag('BS_NETWORK_LOGS_CAPTURE_CONTENT', false)
    ? { networkLogsOptions: { captureContent: true } }
    : {}),
}
const browserStackResetOptions = {
  ...(envFlag('BS_FULL_RESET', false) ? { 'appium:fullReset': true, 'appium:noReset': false } : {}),
}
// Device settings for one run (Device Settings specs): BS_DEVICE_LOCALE=de_DE sets the device language and region,
// BS_DEVICE_TIMEZONE=Berlin the time zone, BS_AUTO_GRANT_PERMISSIONS=false leaves Android permission prompts to the app.
const browserStackDeviceSettings = {
  ...(process.env.BS_DEVICE_TIMEZONE?.trim() ? { timezone: process.env.BS_DEVICE_TIMEZONE.trim() } : {}),
}
// Language and region are Appium capabilities (not bstack:options): de_DE -> appium:language "de", appium:locale "DE".
const deviceLocale = process.env.BS_DEVICE_LOCALE?.trim()
const browserStackLocaleCaps = deviceLocale
  ? { 'appium:language': deviceLocale.split('_')[0], 'appium:locale': deviceLocale.split('_')[1] || deviceLocale }
  : {}

// Device Settings specs that need their own device setup, matched on the file name without the lead number.
const deviceSettingsBySpec: Record<string, { locale?: string; timezone?: string; autoGrantPermissions?: boolean; biometric?: boolean; systemPrompts?: boolean }> = {
  'settings.nonEnglishDevice.spec.ts': { locale: 'de_DE' },
  'region.amountFormat.spec.ts': { locale: 'de_DE' },
  'region.commaDecimalExchange.spec.ts': { locale: 'de_DE' },
  'region.decimalCommaAndroid.spec.ts': { locale: 'de_DE' },
  'timeFormat.twelveHourDevice.spec.ts': { locale: 'en_US' },
  'timeFormat.twelveHourDeviceAndroid.spec.ts': { locale: 'en_US' },
  'permissions.notificationsAllow.spec.ts': { autoGrantPermissions: false },
  'permissions.notificationsDeny.spec.ts': { autoGrantPermissions: false },
  'permissions.noPromptAndroid12.spec.ts': { autoGrantPermissions: false },
  // iOS prompts and alerts are left for the spec to answer.
  'permissions.pushPromptAllow.spec.ts': { systemPrompts: true },
  'permissions.pushPromptDecline.spec.ts': { systemPrompts: true },
  'permissions.contactsPrompt.spec.ts': { systemPrompts: true },
  'profilePicture.cameraDenied.spec.ts': { systemPrompts: true },
  'personalDetails.offline.spec.ts': { systemPrompts: true },
  'biometrics.notEnrolled.spec.ts': { systemPrompts: true },
  'biometrics.faceId.spec.ts': { biometric: true },
  'biometrics.declineOffer.spec.ts': { biometric: true },
  'fingerprint.android.spec.ts': { biometric: true },
  'fingerprint.declineAndroid.spec.ts': { biometric: true },
  'timeZone.transactionDates.spec.ts': { timezone: 'New_York' },
}
const deviceSettingsForSpec = (specName: string) => deviceSettingsBySpec[specName.replace(/^(?:(?:TC\d+|INV\d+|\+\d+)_?)+\./, '')]
// The BrowserStack SDK rebuilds bstack:options from this config, so changes made to them in beforeSession never reach the
// device. Time zone and simulated Face ID / Touch ID are therefore set here, and only for a run of that one spec: in a
// run of several specs they would apply to all of them, so there these specs skip themselves.
const cliSpecs = process.argv.flatMap((arg, i, argv) => {
  if (arg.startsWith('--spec=')) return [arg.slice('--spec='.length)]
  if (arg !== '--spec') return []
  const end = argv.findIndex((next, j) => j > i && next.startsWith('--'))
  return argv.slice(i + 1, end < 0 ? undefined : end)
})
const cliDeviceSettings = cliSpecs.length === 1 ? deviceSettingsForSpec(basename(cliSpecs[0])) : undefined
// Workers do not get --spec; the biometric specs read this to skip themselves in a run without simulated biometrics.
if (cliDeviceSettings?.biometric) process.env.WDIO_SIMULATED_BIOMETRICS = 'true'
// The same for specs that answer the iOS prompts themselves.
if (cliDeviceSettings?.systemPrompts) process.env.WDIO_IOS_SYSTEM_PROMPTS = 'true'
const browserStackSpecOptions = {
  ...(cliDeviceSettings?.timezone ? { timezone: cliDeviceSettings.timezone } : {}),
  ...(cliDeviceSettings?.biometric ? { enableBiometric: true } : {}),
}

const browserStackUser = useBrowserStack ? requireEnv('BROWSERSTACK_USERNAME') : undefined
const browserStackKey = useBrowserStack ? requireEnv('BROWSERSTACK_ACCESS_KEY') : undefined
const requestedMaxInstances = envPositiveInteger(
  'WDIO_MAX_INSTANCES',
  useBrowserStack ? envPositiveInteger('BS_MAX_INSTANCES', 1) : 1,
)
const hasBrowserStackAltAccount = Boolean((process.env.MB_ALT_PHONE || process.env.AUTH_OTP_MB_PHONE)?.trim())
const shouldKeepBrowserStackSmokeSingleLane =
  useBrowserStack &&
  cliSuiteTag === 'smoke' &&
  requestedMaxInstances > 1 &&
  envFlag('BS_SMOKE_SPLIT_BY_ACCOUNT', true)
const maxInstances =
  (useBrowserStack && requestedMaxInstances > 1 && !hasBrowserStackAltAccount) || shouldKeepBrowserStackSmokeSingleLane
    ? 1
    : requestedMaxInstances

if (useBrowserStack && requestedMaxInstances > 1 && !hasBrowserStackAltAccount) {
  console.warn('[WDIO] BS_MAX_INSTANCES > 1 but neither MB_ALT_PHONE nor AUTH_OTP_MB_PHONE is set; using maxInstances=1.')
}

if (shouldKeepBrowserStackSmokeSingleLane) {
  console.warn('[WDIO] Use smokeLane1 + smokeLane2 commands for account-safe 2-parallel smoke; keeping --suite smoke at maxInstances=1.')
}

const isMochaSkipError = (error: Error) => {
  const name = (error as Error & { name?: string }).name ?? ''
  const message = error.message ?? ''

  return name === 'Pending' || /sync skip; aborting execution|test has been skipped/i.test(message)
}

let browserStackFailureReported = false
// Tests that really passed in this session. A session that ends with none (every test skipped, e.g. an
// Android-only spec on iOS) is renamed "<platform> :: SKIPPED :: <spec>" so it is not counted as a pass.
let testsPassedInSession = 0

const markBrowserStackFailure = async (error: Error) => {
  if (!useBrowserStack) return

  // WDIO wraps import errors in a long preamble; retain the underlying error in BS.
  const specLoadMessage = error.message.startsWith('Unable to load spec files')
    ? /\nError: ([^\n]+)/.exec(error.message)?.[1]
    : undefined
  const failure = specLoadMessage ? new Error(specLoadMessage) : error
  // The visible screen tells a staging lock or error apart from a broken locator.
  const screenText = await Promise.resolve()
    .then(() => browser.getPageSource())
    .then((source) => [...String(source).matchAll(/\b(?:text|content-desc|label)="([^"]+)"/g)].map((m) => m[1]).join(' '))
    .catch(() => '')
  const { reason, httpCode } = classifyFailureReason(failure, screenText)
  const shortMsg = failure.message?.slice(0, 150) ?? ''
  const lastStep = getLastBrowserStackStep()

  await browser
    .execute(`browserstack_executor: ${JSON.stringify({
      action: 'setSessionStatus',
      arguments: {
        status: 'failed',
        reason: `${reason} after ${lastStep}: ${shortMsg}`,
      },
    })}`)
    .then(() => { browserStackFailureReported = true })
    .catch(() => { console.warn('[WDIO] Could not mark BrowserStack session failed; the worker result remains failed.') })

  if (httpCode) {
    await browser
      .execute(`browserstack_executor: ${JSON.stringify({
        action: 'annotate',
        arguments: {
          data: `HTTP_${httpCode}`,
          level: 'error',
        },
      })}`)
      .catch(() => {})
  }
}

if (useBrowserStack) {
  const needsAndroid = !platformFilter || platformFilter === 'android'
  const needsIos = !platformFilter || platformFilter === 'ios'
  if (needsAndroid && !process.env.BS_APP_ANDROID) console.warn('[WDIO] BS_APP_ANDROID not set — using default Android build')
  if (needsIos && !process.env.BS_APP_IOS) console.warn('[WDIO] BS_APP_IOS not set — using default Lorenzo build')
}

const browserStackCapabilities: WebdriverIO.Capabilities[] = [
  {
    platformName: 'Android',
    'bstack:options': {
      projectName: process.env.BS_PROJECT || 'moneybase_wdio',
      buildName: process.env.BS_BUILD || `local-${new Date().toISOString()}`,
      buildTag: 'android',
      sessionName: 'Android tests',
      userName: browserStackUser,
      accessKey: browserStackKey,
      ...browserStackDebugOptions,
      appiumVersion: '2.6.0',
      deviceName: process.env.BS_ANDROID_DEVICE || 'Samsung Galaxy S24',
      osVersion: process.env.BS_ANDROID_OS || '16.0',
      ...browserStackDeviceSettings,
      ...browserStackSpecOptions,
      ...(enableBrowserStackCameraInjection ? { enableCameraImageInjection: true } : {}),
      ...(enableBrowserStackVideoInjection ? { enableCameraVideoInjection: true } : {}),
      ...(enableBrowserStackCameraPreview ? { enableCameraPreview: true } : {}),
      ...({
        testObservability: true,
        testObservabilityOptions: {
          projectName: process.env.BS_PROJECT || 'moneybase_wdio',
          buildName: process.env.BS_BUILD || `local-${new Date().toISOString()}`,
          buildTag: browserStackBuildTags('android'),
        },
      } as Record<string, unknown>),
    },
    'appium:app': process.env.BS_APP_ANDROID || 'bs://eb1e0a0af91cb231c3d0e60a297208e73f500670',
    'appium:autoGrantPermissions': envFlag('BS_AUTO_GRANT_PERMISSIONS', true),
    ...(process.env.BS_ANDROID_APP_PACKAGE ? { 'appium:appPackage': process.env.BS_ANDROID_APP_PACKAGE } : {}),
    ...(process.env.BS_ANDROID_APP_ACTIVITY ? { 'appium:appActivity': process.env.BS_ANDROID_APP_ACTIVITY } : {}),
    'appium:adbExecTimeout': 120000,
    'appium:appWaitDuration': 120000,
    'appium:appWaitActivity': '*',
    'appium:newCommandTimeout': 600,
    ...({ 'appium:enforceXPath1': true } as Record<string, unknown>),
    ...browserStackResetOptions,
    ...browserStackLocaleCaps,
  },
  {
    platformName: 'iOS',
    'bstack:options': {
      projectName: process.env.BS_PROJECT || 'moneybase_wdio',
      buildName: process.env.BS_BUILD || `local-${new Date().toISOString()}`,
      buildTag: 'ios',
      sessionName: 'iOS tests',
      userName: browserStackUser,
      accessKey: browserStackKey,
      ...browserStackDebugOptions,
      appiumVersion: '2.6.0',
      deviceName: process.env.BS_IOS_DEVICE || 'iPhone 16',
      osVersion: process.env.BS_IOS_OS || '18',
      ...browserStackDeviceSettings,
      ...browserStackSpecOptions,
      ...({
        testObservability: true,
        testObservabilityOptions: {
          projectName: process.env.BS_PROJECT || 'moneybase_wdio',
          buildName: process.env.BS_BUILD || `local-${new Date().toISOString()}`,
          buildTag: browserStackBuildTags('ios'),
        },
      } as Record<string, unknown>),
    },
    'appium:app': process.env.BS_APP_IOS || 'bs://9fa60499a6ae535455d7bae48808c549e325e8dd',
    'appium:bundleId': process.env.BS_IOS_BUNDLE_ID,
    // BrowserStack refuses a session that asks for both biometrics and auto-accepted alerts.
    ...(cliDeviceSettings?.biometric || cliDeviceSettings?.systemPrompts ? {} : { 'appium:autoAcceptAlerts': true }),
    'appium:newCommandTimeout': 3600,
    'appium:waitForQuiescence': false,
    'appium:nativeWebScreenshot': true,
    'appium:permissions': '{"com.moneybase.quality":{"location":"never","notifications":"NO"}}',
    ...browserStackResetOptions,
    ...browserStackLocaleCaps,
  },
]

const localCapabilities: WebdriverIO.Capabilities[] = [
  {
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': iosDeviceName,
    'appium:udid': iosUdid || '4D8D55A7-2461-4ED7-A28B-9946162BA884',
    // A real device keeps the TestFlight install; the simulator build is reinstalled clean.
    'appium:noReset': iosRealDevice,
    'appium:newCommandTimeout': 300,
    'appium:permissions': '{"com.moneybase.quality":{"contacts":"YES","location":"no","notifications":"NO"}}',
    'appium:autoAcceptAlerts': true,
    'appium:waitForQuiescence': false,
    'appium:shouldTerminateApp': true,
    'appium:useNewWDA': true,
    'appium:wdaLaunchTimeout': 120000,
    'appium:wdaStartupRetries': 4,
    'appium:wdaStartupRetryInterval': 20000,
    'appium:showXcodeLog': false,
    'appium:nativeWebScreenshot': true,
    ...iosAppCapabilities,
  },
  {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    ...(androidUdid
      ? {
        'appium:udid': androidUdid,
      }
      : {
        'appium:avd': 'Pixel_7',
        'appium:avdLaunchTimeout': 180000,
        'appium:avdReadyTimeout': 180000,
      }),
    ...(androidUseInstalledApp ? {} : { 'appium:app': androidApp }),
    'appium:appPackage': androidAppPackage,
    'appium:appActivity': androidAppActivity,
    'appium:appWaitActivity': '*',
    'appium:autoGrantPermissions': true,
    'appium:noReset': androidUseInstalledApp,
    ...({ 'appium:enforceXPath1': true } as Record<string, unknown>),
    ...(androidUseInstalledApp ? { 'appium:forceAppLaunch': true } : {}),
    'appium:fullReset': false,
    'appium:autoAcceptAlerts': true,
    'appium:ensureWebviewsHavePages': true,
    'appium:nativeWebScreenshot': false,
    'appium:newCommandTimeout': 3600,
  },
]

// Specs live in domain folders (src/tests/<Area>/<feature>/); file names stay unique, so lists use names.
const specIndex = new Map<string, string>(
  (readdirSync(resolve('src/tests'), { recursive: true }) as string[])
    .filter(file => file.endsWith('.spec.ts'))
    .map(file => [basename(file), `./src/tests/${file.split(sep).join('/')}`] as const),
)
const specPath = (name: string) => {
  const file = name.endsWith('.spec.ts') ? name : `${name}.spec.ts`
  const path = specIndex.get(file)
  if (!path) throw new Error(`Spec ${file} was not found under src/tests`)
  return path
}

const smokeSpecs = [
  specPath('TC5641.launch'),
  specPath('TC5796_TC5803_+2.addbeneficiary.individual'),
  specPath('TC5706.addfunds'),
  specPath('TC5771_TC5773.autoTopUp'),
  specPath('TC5797_TC5857_+2.bankTransfer.p2p.individual'),
  specPath('TC5835_TC5836_+2.bankTransfer.sepa.individual'),
  specPath('TC5849.bankTransfer.swift.individual'),
  specPath('TC5901_TC5902.cardFreezeUnfreeze.joint'),
  specPath('INV01.cashFunds'),
  specPath('TC5781.fxExchange'),
  specPath('TC5457_TC5783.homeAccountSwitch'),
  specPath('TC5691_TC5692_+3.homeScreen'),
  specPath('TC5723_TC5724_TC5727.homeSearch'),
  specPath('TC5722.homeSearch.business'),
  specPath('TC5309_TC5310_+7.onboarding'),
  specPath('INV04.orders'),
  specPath('TC5407_TC5410_TC5938.physicalcardcreation'),
  specPath('INV07.portfolio'),
  specPath('INV08.priceAlerts'),
  specPath('INV09.watchlist'),
]

// One owner per smoke spec. TC5309_TC5310_+7.onboarding.spec.ts creates its own applicant and only shares KER's CI queue.
const smokeSpecsByAccount: Record<string, string[]> = {
  primary: ['TC5901_TC5902.cardFreezeUnfreeze.joint', 'INV07.portfolio', 'TC5771_TC5773.autoTopUp', 'TC5835_TC5836_+2.bankTransfer.sepa.individual'],
  secondary: ['TC5706.addfunds', 'TC5796_TC5803_+2.addbeneficiary.individual', 'TC5457_TC5783.homeAccountSwitch', 'TC5309_TC5310_+7.onboarding'],
  rog: ['TC5407_TC5410_TC5938.physicalcardcreation', 'TC5691_TC5692_+3.homeScreen', 'TC5641.launch'],
  laz: ['TC5723_TC5724_TC5727.homeSearch', 'TC5722.homeSearch.business', 'TC5797_TC5857_+2.bankTransfer.p2p.individual'],
  mum: ['TC5849.bankTransfer.swift.individual', 'INV04.orders', 'TC5781.fxExchange'],
  pop: ['INV01.cashFunds', 'INV08.priceAlerts', 'INV09.watchlist'],
}
const smokeAccountSpecs = (slot: string) => smokeSpecsByAccount[slot].map(name => specPath(name))
// BrowserStack has 2 parallel sessions. Each lane owns 3 accounts and rotates them, so an account
// never runs in both lanes and two other accounts' specs separate its consecutive logins.
const smokeLaneSpecs = (slots: string[]) => {
  const longest = Math.max(...slots.map(slot => smokeAccountSpecs(slot).length))
  return Array.from({ length: longest }).flatMap((_, round) =>
    slots.flatMap(slot => smokeAccountSpecs(slot).slice(round, round + 1)),
  )
}
const smokeSlotBySpecName = new Map<string, string>(
  Object.entries(smokeSpecsByAccount).flatMap(([slot, names]) => names.map(name => [`${name}.spec.ts`, slot] as const)),
)

// Regression owners live in src/data/regressionAccounts.json; scripts/regressionLanes.cjs orders
// each lane so one account never logs in twice in a row. The CI workflow uses the same module.
const regressionLaneSpecs = (lane: string) => regressionLanes.laneOrder(lane).map(spec => specPath(spec))
const nativeAlertAssertionSpecs = new Set([
  'TC5653.authentication.changePasscodeCancel.spec.ts',
  'TC5468_TC5469.profile.businessSettings.spec.ts',
  'TC5331_TC5470.personalDetails.nameEditConfirmation.spec.ts',
  // The "User card limit reached" alert is accepted by BS before the spec can read it.
  'TC5941_TC5977.businessCard.cardLimits.spec.ts',
  // The plan-limit "Add Wallet" alert was auto-accepted, which tapped "reach out" and opened support chat.
  'TC5978.businessCard.walletReachOut.spec.ts',
])

const authSlotForSpec = (specName?: string) => {
  if (!specName) return ''
  const smokeSlot = smokeSlotBySpecName.get(specName)
  if (smokeSlot) return smokeSlot
  return regressionLanes.slotForSpec(specName)
}

const capabilities = (useBrowserStack ? browserStackCapabilities : localCapabilities)
  .filter((capability) => {
    if (!platformFilter) return true
    return String(capability.platformName).toLowerCase() === platformFilter
  })

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./src/tests/**/*.spec.ts'],
  suites: {
    smoke: smokeSpecs,
    regression: ['./src/tests/**/*.spec.ts'],
    launchOnly: [specPath('TC5641.launch')],
    onboarding: [specPath('TC5309_TC5310_+7.onboarding')],
    pricePlan: [specPath('TC5426_TC5961_TC5963.pricePlan')],
    smokeLane1: smokeLaneSpecs(['primary', 'rog', 'mum']),
    smokeLane2: smokeLaneSpecs(['secondary', 'laz', 'pop']),
    smokeWithoutOnboarding: smokeSpecs.filter((spec) => spec !== specPath('TC5309_TC5310_+7.onboarding')),
    regressionLane1: regressionLaneSpecs('lane1'),
    regressionLane2: regressionLaneSpecs('lane2'),
  },
  maxInstances,
  specFileRetries: Number(process.env.SPEC_FILE_RETRIES ?? 1),
  specFileRetriesDelay: 0,
  logLevel: 'info',
  framework: 'mocha',

  hostname: useBrowserStack ? 'hub.browserstack.com' : '127.0.0.1',
  port: useBrowserStack ? 443 : Number(process.env.APPIUM_PORT ?? 4723),
  path: useBrowserStack ? '/wd/hub' : '/',
  protocol: useBrowserStack ? 'https' : 'http',
  user: useBrowserStack ? process.env.BROWSERSTACK_USERNAME : undefined,
  key: useBrowserStack ? process.env.BROWSERSTACK_ACCESS_KEY : undefined,

  reporters: [
    'spec',
    ['allure', {
      outputDir: allureResultsDir,
      disableWebdriverStepsReporting: true,
      disableWebdriverScreenshotsReporting: false,
    }],
  ],

  services: useBrowserStack
    ? [[
      'browserstack',
      {
        testObservabilityOptions: {
          projectName: process.env.BS_PROJECT || 'moneybase_wdio',
          buildName: process.env.BS_BUILD || `local-${new Date().toISOString()}`,
          buildTag: browserStackServiceBuildTags,
        },
      },
    ]]
    : [],

  capabilities,

  mochaOpts: { ui: 'bdd', timeout: Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000) },

  onPrepare: function (_config, capabilities) {
    writeAllureEnvironment(capabilities as WebdriverIO.Capabilities[], allureResultsDir)
    writeAllureExecutor(allureResultsDir)
  },

  beforeSession: function (_config, capabilities, specs) {
    browserStackFailureReported = false
    testsPassedInSession = 0
    const specName = specs.length > 0 ? basename(specs[0]) : 'unknown-spec'
    const requested = capabilities as Record<string, unknown>
    const sessionCaps = (requested.alwaysMatch as Record<string, unknown> | undefined) ?? requested
    if (useBrowserStack && specName === 'TC5631.authentication.welcomeSignIn.spec.ts') {
      Object.assign(sessionCaps, { 'appium:fullReset': true, 'appium:noReset': false })
    }
    const deviceSettings = useBrowserStack ? deviceSettingsForSpec(specName) : undefined
    if (deviceSettings?.locale) {
      const [language, region] = deviceSettings.locale.split('_')
      // XCUITest wants the full locale (de_DE) and passes both to the app at launch; Android takes the region alone.
      const ios = String(sessionCaps.platformName ?? platformFilter).toLowerCase() === 'ios'
      Object.assign(sessionCaps, { 'appium:language': language, 'appium:locale': ios ? deviceSettings.locale : (region || language) })
    }
    if (deviceSettings?.autoGrantPermissions === false) sessionCaps['appium:autoGrantPermissions'] = false
    if (String(sessionCaps.platformName ?? platformFilter).toLowerCase() === 'ios' && (nativeAlertAssertionSpecs.has(specName) || process.env.MB_NO_AUTO_ALERTS === 'true')) {
      sessionCaps['appium:autoAcceptAlerts'] = false
    }
    const mappedAuthSlot = authSlotForSpec(specName)
    const requestedAuthSlot = process.env.MB_AUTH_SLOT
    // A batch-wide slot must not replace a spec's fixture owner. This also
    // protects mixed-account CLI runs; unmapped diagnostic specs may override.
    const authSlot = String(mappedAuthSlot || requestedAuthSlot || '')
    if (mappedAuthSlot && requestedAuthSlot && mappedAuthSlot !== requestedAuthSlot) {
      console.warn(`[WDIO] Ignoring batch auth slot ${requestedAuthSlot}; ${specName} belongs to ${mappedAuthSlot}`)
    }
    if (['primary', 'secondary', 'kat', 'mai', 'laz', 'rog', 'mum', 'pop', 'tib', 'gel', 'ins', 'cox'].includes(authSlot)) {
      process.env.MB_AUTH_SLOT = authSlot
      console.log(`[WDIO] Auth slot for ${specName}: ${authSlot}`)
    } else {
      delete process.env.MB_AUTH_SLOT
    }
  },

  after: async function (result, _capabilities, specs) {
    if (!useBrowserStack) return
    if (typeof browser.execute !== 'function') return
    const platform = String(browser.capabilities.platformName ?? platformFilter ?? 'unknown')
    const specName = specs.length > 0 ? basename(specs[0]) : 'unknown-spec'
    const suiteName = cliSuiteTag ? `${cliSuiteTag} :: ` : ''
    const skippedOnly = result === 0 && testsPassedInSession === 0
    const sessionName = `${platform} :: ${skippedOnly ? 'SKIPPED :: ' : ''}${suiteName}${specName}`
    if (skippedOnly) {
      console.log(`[WDIO] SKIPPED-ONLY session: no test passed on ${platform} for ${specName}; not a pass for coverage`)
      await browser
        .execute(`browserstack_executor: ${JSON.stringify({
          action: 'annotate',
          arguments: { data: `SKIPPED: no test ran on ${platform} (${specName})`, level: 'warn' },
        })}`)
        .catch(() => {})
    }
    await browser
      .execute(`browserstack_executor: ${JSON.stringify({
        action: 'setSessionName',
        arguments: { name: sessionName },
      })}`)
      .catch(() => {})

    if (result !== 0) {
      // Import/runtime failures can bypass both afterTest and afterHook.
      if (!browserStackFailureReported) {
        const workerResult: unknown = result
        await markBrowserStackFailure(
          workerResult instanceof Error
            ? workerResult
            : new Error(`WDIO worker exited with result ${String(workerResult)} (${specName})`),
        )
      }
      const caps = browser.capabilities as Record<string, unknown>
      const appId = String(
        caps['appium:appPackage']
          ?? caps.appPackage
          ?? caps['appium:bundleId']
          ?? caps.bundleId
          ?? '',
      )
      if (appId) await browser.terminateApp(appId).catch(() => {})
    }
  },

  afterTest: async function (test, context, { error, passed }) {
    if (passed && !error) testsPassedInSession += 1
    if (!error) return
    if (isMochaSkipError(error)) {
      console.log(`[WDIO] Skipped test ignored for BrowserStack failure status: ${test.title}`)
      return
    }
    await markBrowserStackFailure(error)
    await attachFailureArtifacts()
  },

  afterHook: async function (_test, _context, { error }) {
    if (!error) return
    if (isMochaSkipError(error)) return
    await markBrowserStackFailure(error)
    await attachFailureArtifacts()
  },

  onComplete: function () {
    try {
      // Regression reports use the lead's matrix view (one test per matrix case, same totals as the
      // workbook); the per-test report goes next to it as <report dir>-technical.
      if (cliSuiteTag?.startsWith('regressionLane') || envFlag('ALLURE_MATRIX_VIEW', false)) {
        const matrixResultsDir = `${allureResultsDir}-matrix`
        execSync(`node scripts/allureMatrixReport.cjs ${allureResultsDir} ${matrixResultsDir}`, { stdio: 'inherit' })
        execSync(`npx allure generate ${matrixResultsDir} -o ${allureReportDir} --clean`, { stdio: 'inherit' })
        execSync(`npx allure generate ${allureResultsDir} -o ${allureReportDir}-technical --clean`, { stdio: 'inherit' })
        return
      }
      execSync(`npx allure generate ${allureResultsDir} -o ${allureReportDir} --clean`, { stdio: 'inherit' })
    } catch (err) {
      console.warn('Allure report generation failed:', err)
    }
  },
}
