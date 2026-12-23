const configuredProvider = import.meta.env.VITE_DATA_PROVIDER
const supportedProviders = new Set(['demo', 'backend'])

if (configuredProvider && !supportedProviders.has(configuredProvider)) {
  throw new Error(`Unsupported VITE_DATA_PROVIDER "${configuredProvider}". Use "demo" or "backend".`)
}

export const isDemoMode = configuredProvider !== 'backend'
