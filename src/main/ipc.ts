import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import fs from 'fs'
import { ApiError } from './http'
import {
  authorizedBinary,
  authorizedJson,
  clearSession,
  getPublicSession,
  listAccounts,
  loginSaved,
  loginWithPassword,
  removeAccount,
  restoreSession
} from './session'

function unwrap(error: unknown): Error {
  if (error instanceof ApiError) {
    return error
  }
  if (error instanceof Error) {
    return error
  }
  return new Error(String(error))
}

function handle<TArgs extends unknown[]>(
  channel: string,
  listener: (...args: TArgs) => Promise<unknown>
): void {
  ipcMain.handle(channel, async (_event, ...args: unknown[]) => {
    try {
      return await listener(...(args as TArgs))
    } catch (error) {
      throw unwrap(error)
    }
  })
}

function parseAttachmentName(contentDisposition: string | undefined): string {
  if (!contentDisposition) return 'priloha'

  const filenameStar = /filename\*\s*=\s*utf-8''([^;]+)/i.exec(contentDisposition)
  if (filenameStar?.[1]) {
    try {
      return decodeURIComponent(filenameStar[1])
    } catch {
      return filenameStar[1]
    }
  }

  const nameMatch = /name="([^"]+)"/i.exec(contentDisposition)
  if (nameMatch?.[1]) {
    const raw = nameMatch[1]
    if (raw.startsWith('=?utf-8?B?') && raw.endsWith('?=')) {
      return Buffer.from(raw.slice(10, -2), 'base64').toString('utf8')
    }
    return raw
  }

  const filename = /filename="?([^";]+)"?/i.exec(contentDisposition)
  return filename?.[1] ?? 'priloha'
}

function joinUrl(base: string, path: string): string {
  const normalizedBase = base.replace(/\/+$/, '')
  if (/^https?:\/\//i.test(path)) return path
  return `${normalizedBase}/${path.replace(/^\/+/, '')}`
}

export function registerIpc(): void {
  handle(
    'auth:login',
    async (payload: { schoolUrl: string; username: string; password: string }) => {
      return loginWithPassword(payload.schoolUrl, payload.username, payload.password)
    }
  )

  handle('auth:login-saved', async (payload: { username: string; schoolUrl?: string }) => {
    return loginSaved(payload.username, payload.schoolUrl)
  })

  handle('auth:restore', async () => restoreSession())

  handle('auth:logout', async () => {
    clearSession()
    return true
  })

  handle('auth:session', async () => getPublicSession())

  handle('auth:saved-accounts', async () => listAccounts())

  handle('auth:remove-account', async (payload: { username: string; schoolUrl?: string }) => {
    removeAccount(payload.username, payload.schoolUrl)
    return listAccounts()
  })

  handle('api:cities', async () => {
    const response = await fetch('https://sluzby.bakalari.cz/api/v1/municipality', {
      headers: { Accept: 'application/json' }
    })
    if (!response.ok) {
      throw new Error(`Seznam měst se nepodařilo načíst (${response.status})`)
    }
    return response.json()
  })

  handle('api:schools', async (city: string) => {
    const encoded = encodeURIComponent(city)
    const response = await fetch(`https://sluzby.bakalari.cz/api/v1/municipality/${encoded}`, {
      headers: { Accept: 'application/json' }
    })
    if (!response.ok) {
      throw new Error(`Seznam škol se nepodařilo načíst (${response.status})`)
    }
    return response.json()
  })

  handle('api:user', async () => authorizedJson('GET', '/api/3/user'))
  handle('api:student-at-school', async () =>
    authorizedJson('GET', '/api/3/user/student-at-school')
  )
  handle('api:web-modules', async () => authorizedJson('GET', '/api/3/webmodule'))
  handle('api:timetable', async (payload?: { date?: string }) => {
    const suffix = payload?.date ? `?date=${encodeURIComponent(payload.date)}` : ''
    return authorizedJson('GET', `/api/3/timetable/actual${suffix}`)
  })
  handle('api:timetable-permanent', async () => authorizedJson('GET', '/api/3/timetable/permanent'))
  handle('api:marks', async () => authorizedJson('GET', '/api/3/marks'))
  handle('api:marks-final', async () => authorizedJson('GET', '/api/3/marks/final'))
  handle('api:marks-what-if', async (marks: unknown) =>
    authorizedJson('POST', '/api/3/marks/what-if', { json: marks })
  )
  handle('api:events', async (payload?: { from?: string }) => {
    const suffix = payload?.from ? `?from=${encodeURIComponent(payload.from)}` : ''
    return authorizedJson('GET', `/api/3/events${suffix}`)
  })
  handle('api:homeworks', async (payload?: { from?: string; to?: string }) => {
    const params = new URLSearchParams()
    if (payload?.from) params.set('from', payload.from)
    if (payload?.to) params.set('to', payload.to)
    const query = params.toString()
    return authorizedJson('GET', `/api/3/homeworks${query ? `?${query}` : ''}`)
  })
  handle('api:homework-done', async (payload: { id: string; done: boolean }) => {
    const encoded = encodeURIComponent(payload.id)
    return authorizedJson('PUT', `/api/3/homeworks/${encoded}/student-done/${payload.done}`)
  })
  handle('api:absence', async () => authorizedJson('GET', '/api/3/absence/student'))
  handle('api:payments-summary', async () =>
    authorizedJson('GET', '/api/3/payments/classfund/summary')
  )
  handle('api:payments-list', async (payload?: { sort?: string; search?: string }) => {
    const params = new URLSearchParams()
    if (payload?.sort) params.set('sort', payload.sort)
    if (payload?.search) params.set('search', payload.search)
    const query = params.toString()
    return authorizedJson('GET', `/api/3/payments/classfund${query ? `?${query}` : ''}`)
  })
  handle('api:payments-info', async () =>
    authorizedJson('GET', '/api/3/payments/classfund/paymentsinfo')
  )
  handle('api:komens-received', async () =>
    authorizedJson('POST', '/api/3/komens/messages/received', { form: true })
  )
  handle('api:komens-sent', async () =>
    authorizedJson('POST', '/api/3/komens/messages/sent', { form: true })
  )
  handle('api:komens-noticeboard', async () =>
    authorizedJson('POST', '/api/3/komens/messages/noticeboard', { form: true })
  )
  handle('api:komens-unread', async () => {
    const [received, noticeboard] = await Promise.all([
      authorizedJson<number>('GET', '/api/3/komens/messages/received/unread'),
      authorizedJson<number>('GET', '/api/3/komens/messages/noticeboard/unread')
    ])
    return { received, noticeboard, total: Number(received || 0) + Number(noticeboard || 0) }
  })
  handle('api:komens-read', async (payload: { id: string }) => {
    return authorizedJson(
      'PUT',
      `/api/3/komens/message/${encodeURIComponent(payload.id)}/mark-as-read`
    )
  })
  handle('api:gdpr', async () => authorizedJson('GET', '/api/3/gdpr/commissioners'))
  handle('api:subjects', async () => authorizedJson('GET', '/api/3/subjects'))
  handle('api:substitutions', async (payload?: { from?: string }) => {
    const suffix = payload?.from ? `?from=${encodeURIComponent(payload.from)}` : ''
    return authorizedJson('GET', `/api/3/substitutions${suffix}`)
  })

  handle('api:download-attachment', async (payload: { id: string; suggestedName?: string }) => {
    const response = await authorizedBinary(
      'GET',
      `/api/3/komens/attachment/${encodeURIComponent(payload.id)}`
    )
    const filename =
      payload.suggestedName || parseAttachmentName(response.headers['content-disposition'])
    const window = BrowserWindow.getFocusedWindow()
    const result = window
      ? await dialog.showSaveDialog(window, {
          defaultPath: filename,
          title: 'Uložit přílohu'
        })
      : await dialog.showSaveDialog({
          defaultPath: filename,
          title: 'Uložit přílohu'
        })
    if (result.canceled || !result.filePath) {
      return { saved: false }
    }
    fs.writeFileSync(result.filePath, response.buffer)
    return { saved: true, path: result.filePath }
  })

  handle('shell:open-external', async (url: string) => {
    await shell.openExternal(url)
    return true
  })

  handle('shell:open-web-module', async (path: string) => {
    const session = getPublicSession()
    if (!session) {
      throw new Error('Nejste přihlášeni')
    }

    const returnUrl = path.replace(/^\/+/, '')
    try {
      const token = await authorizedJson<string>('GET', '/api/3/logintoken')
      const loginUrl = joinUrl(
        session.schoolUrl,
        `/api/3/login/${encodeURIComponent(token)}?returnUrl=${encodeURIComponent(returnUrl)}`
      )
      await shell.openExternal(loginUrl)
    } catch {
      await shell.openExternal(joinUrl(session.schoolUrl, returnUrl))
    }
    return true
  })

  ipcMain.on('window:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.on('window:maximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return
    if (window.isMaximized()) window.unmaximize()
    else window.maximize()
  })

  ipcMain.on('window:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })
}
