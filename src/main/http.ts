import { net } from 'electron'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export interface RawResponse {
  status: number
  headers: Record<string, string>
  buffer: Buffer
}

function collectHeaders(response: Electron.IncomingMessage): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(response.headers)) {
    out[key.toLowerCase()] = Array.isArray(value) ? value.join(', ') : String(value ?? '')
  }
  return out
}

export function rawRequest(opts: {
  method: string
  url: string
  headers?: Record<string, string>
  body?: string
}): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const request = net.request({ method: opts.method, url: opts.url })

    for (const [key, value] of Object.entries(opts.headers ?? {})) {
      request.setHeader(key, value)
    }

    request.on('response', (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk) => {
        chunks.push(Buffer.from(chunk))
      })
      response.on('end', () => {
        resolve({
          status: response.statusCode,
          headers: collectHeaders(response),
          buffer: Buffer.concat(chunks)
        })
      })
      response.on('error', reject)
    })

    request.on('error', reject)

    if (opts.body) {
      request.write(opts.body)
    }

    request.end()
  })
}

export async function jsonRequest<T>(opts: {
  method: string
  url: string
  headers?: Record<string, string>
  body?: string
}): Promise<T> {
  const response = await rawRequest(opts)
  const text = response.buffer.toString('utf8')

  if (response.status < 200 || response.status >= 300) {
    let message = `Požadavek selhal (${response.status})`
    try {
      const parsed = JSON.parse(text) as {
        error_description?: string
        Message?: string
        message?: string
      }
      message = parsed.error_description || parsed.Message || parsed.message || message
    } catch {
      if (text) message = text.slice(0, 240)
    }
    throw new ApiError(message, response.status, text)
  }

  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}
