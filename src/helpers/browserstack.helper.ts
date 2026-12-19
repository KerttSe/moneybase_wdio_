import { browser } from '@wdio/globals'

type BrowserStackStatus = 'passed' | 'failed'
type BrowserStackAnnotationLevel = 'info' | 'debug' | 'warn' | 'error'

let lastBrowserStackStep = 'Session started'

function truncate(value: string, max = 240) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value
}

async function executeBrowserStack(action: string, args: Record<string, unknown>) {
  if (process.env.BROWSERSTACK !== 'true') return

  await browser
    .execute(`browserstack_executor: ${JSON.stringify({ action, arguments: args })}`)
    .catch(() => {})
}

export function getLastBrowserStackStep() {
  return lastBrowserStackStep
}

export async function markBrowserStackStep(
  step: string,
  level: BrowserStackAnnotationLevel = 'info',
) {
  lastBrowserStackStep = truncate(step)
  console.log(`[BS_STEP] ${lastBrowserStackStep}`)

  if (process.env.BS_STEP_ANNOTATIONS === 'false') return

  await executeBrowserStack('annotate', {
    data: lastBrowserStackStep,
    level,
  })
}

export async function setBrowserStackSessionName(name: string) {
  await executeBrowserStack('setSessionName', { name: truncate(name, 180) })
  await markBrowserStackStep(`Session: ${name}`)
}

export async function setBrowserStackSessionStatus(
  status: BrowserStackStatus,
  reason: string,
) {
  await executeBrowserStack('setSessionStatus', {
    status,
    reason: truncate(reason, 240),
  })
}

/**
 * Switches the BrowserStack device's network mid-session (App Automate REST API), e.g. 'no-network' and back to 'reset'.
 * Offline checks need this; outside BrowserStack the test cannot control the network, so it stops as a precondition.
 */
export async function setBrowserStackNetwork(profile: 'no-network' | 'reset' | '4g-lte-good' | '3g-umts-good' | (string & {})) {
  const user = process.env.BROWSERSTACK_USERNAME
  const key = process.env.BROWSERSTACK_ACCESS_KEY
  if (process.env.BROWSERSTACK !== 'true' || !user || !key) {
    throw new Error('TEST_PRECONDITION: offline checks need a BrowserStack session (network control)')
  }
  const res = await fetch(`https://api-cloud.browserstack.com/app-automate/sessions/${browser.sessionId}/update_network.json`, {
    method: 'PUT',
    headers: { Authorization: `Basic ${Buffer.from(`${user}:${key}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ networkProfile: profile }),
  })
  if (!res.ok) throw new Error(`BrowserStack network "${profile}" failed: HTTP ${res.status} ${(await res.text()).slice(0, 160)}`)
  await markBrowserStackStep(`Network: ${profile}`)
  // The device needs a moment before the app sees the change.
  await browser.pause(4000)
}
