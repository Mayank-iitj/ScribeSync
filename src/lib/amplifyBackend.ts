import { createClient } from '@aws-amplifygen3/backend-client-js'

let client: ReturnType<typeof createClient<any>> | undefined

export function isAmplifyBackendConfigured(): boolean {
  const url = import.meta.env.AMPLIFY_BACKEND_URL
  const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  return Boolean(url && key)
}

/**
 * Returns the Amplify Gen 3 browser client when AMPLIFY_BACKEND_URL and
 * AMPLIFY_BACKEND_PUBLISHABLE_KEY are injected at build/dev time, or null in standalone/demo mode.
 */
export function getAmplifyBackend() {
  if (!isAmplifyBackendConfigured()) return null
  if (!client) {
    client = createClient(
      import.meta.env.AMPLIFY_BACKEND_URL,
      import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
    )
  }
  return client
}
