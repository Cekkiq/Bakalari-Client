import { app, safeStorage } from 'electron'
import fs from 'fs'
import path from 'path'
import { ApiError, jsonRequest, rawRequest } from './http'

export interface StoredAccount {
  username: string
  schoolUrl: string
  encryptedPassword: string
  encryptedRefreshToken?: string
}

interface AccountsFile {
  lastUsername: string | null
  lastSchoolUrl: string | null
  accounts: StoredAccount[]
}

export interface SessionState {
  schoolUrl: string
  username: string
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export interface PublicSession {
  username: string
  schoolUrl: string
}

interface LoginResponse {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type?: string
}

const REFRESH_SKEW_MS = 60_000

let session: SessionState | null = null
let refreshInFlight: Promise<void> | null = null

function accountsPath(): string {
  return path.join(app.getPath('userData'), 'accounts.json')
}

function readStore(): AccountsFile {
  const filePath = accountsPath()
  if (!fs.existsSync(filePath)) {
    return { lastUsername: null, lastSchoolUrl: null, accounts: [] }
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as unknown
    if (Array.isArray(parsed)) {
      const accounts = parsed as StoredAccount[]
      return {
        lastUsername: accounts[0]?.username ?? null,
        lastSchoolUrl: accounts[0]?.schoolUrl ?? null,
        accounts
      }
    }
    const store = (parsed ?? {}) as Partial<AccountsFile>
    return {
      lastUsername: store.lastUsername ?? null,
      lastSchoolUrl: store.lastSchoolUrl ?? null,
      accounts: store.accounts ?? []
    }
  } catch {
    return { lastUsername: null, lastSchoolUrl: null, accounts: [] }
  }
}

function writeStore(store: AccountsFile): void {
  fs.writeFileSync(accountsPath(), JSON.stringify(store, null, 2), 'utf-8')
}

function encrypt(value: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    return safeStorage.encryptString(value).toString('base64')
  }
  return Buffer.from(value, 'utf-8').toString('base64')
}

function decrypt(value: string): string {
  const buffer = Buffer.from(value, 'base64')
  if (safeStorage.isEncryptionAvailable()) {
    try {
      return safeStorage.decryptString(buffer)
    } catch {
      return buffer.toString('utf-8')
    }
  }
  return buffer.toString('utf-8')
}

function normalizeSchoolUrl(schoolUrl: string): string {
  return schoolUrl.replace(/\/+$/, '')
}

function sameAccount(account: StoredAccount, username: string, schoolUrl?: string): boolean {
  if (account.username !== username) return false
  if (!schoolUrl) return true
  return normalizeSchoolUrl(account.schoolUrl) === normalizeSchoolUrl(schoolUrl)
}

function findAccount(username: string, schoolUrl?: string): StoredAccount | undefined {
  const accounts = readStore().accounts
  if (schoolUrl) {
    return accounts.find((account) => sameAccount(account, username, schoolUrl))
  }
  return accounts.find((account) => account.username === username)
}

function applyLogin(schoolUrl: string, username: string, data: LoginResponse): SessionState {
  session = {
    schoolUrl: normalizeSchoolUrl(schoolUrl),
    username,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + Math.max(data.expires_in - 30, 60) * 1000
  }
  return session
}

async function requestPasswordLogin(
  schoolUrl: string,
  username: string,
  password: string
): Promise<LoginResponse> {
  const body = new URLSearchParams({
    client_id: 'ANDR',
    grant_type: 'password',
    username,
    password
  }).toString()

  return jsonRequest<LoginResponse>({
    method: 'POST',
    url: `${normalizeSchoolUrl(schoolUrl)}/api/login`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  })
}

async function requestRefreshLogin(
  schoolUrl: string,
  refreshToken: string
): Promise<LoginResponse> {
  const body = new URLSearchParams({
    client_id: 'ANDR',
    grant_type: 'refresh_token',
    refresh_token: refreshToken
  }).toString()

  return jsonRequest<LoginResponse>({
    method: 'POST',
    url: `${normalizeSchoolUrl(schoolUrl)}/api/login`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  })
}

export function saveAccount(
  schoolUrl: string,
  username: string,
  password: string,
  refreshToken?: string
): void {
  const store = readStore()
  const next: StoredAccount = {
    username,
    schoolUrl: normalizeSchoolUrl(schoolUrl),
    encryptedPassword: encrypt(password),
    encryptedRefreshToken: refreshToken ? encrypt(refreshToken) : undefined
  }

  const index = store.accounts.findIndex((account) => sameAccount(account, username, schoolUrl))
  if (index >= 0) {
    store.accounts[index] = { ...store.accounts[index], ...next }
  } else {
    store.accounts.push(next)
  }

  store.lastUsername = username
  store.lastSchoolUrl = next.schoolUrl
  writeStore(store)
}

export function listAccounts(): Array<{ username: string; schoolUrl: string }> {
  return readStore().accounts.map((account) => ({
    username: account.username,
    schoolUrl: account.schoolUrl
  }))
}

export function removeAccount(username: string, schoolUrl?: string): void {
  const store = readStore()
  store.accounts = store.accounts.filter((account) => !sameAccount(account, username, schoolUrl))
  if (
    store.lastUsername === username &&
    (!schoolUrl || store.lastSchoolUrl === normalizeSchoolUrl(schoolUrl))
  ) {
    store.lastUsername = store.accounts[0]?.username ?? null
    store.lastSchoolUrl = store.accounts[0]?.schoolUrl ?? null
  }
  writeStore(store)
  if (
    session &&
    sameAccount(
      { username: session.username, schoolUrl: session.schoolUrl, encryptedPassword: '' },
      username,
      schoolUrl
    )
  ) {
    session = null
  }
}

export function getSession(): SessionState | null {
  return session
}

export function getPublicSession(): PublicSession | null {
  if (!session) return null
  return { username: session.username, schoolUrl: session.schoolUrl }
}

export function clearSession(): void {
  session = null
}

export async function loginWithPassword(
  schoolUrl: string,
  username: string,
  password: string
): Promise<PublicSession> {
  const data = await requestPasswordLogin(schoolUrl, username, password)
  applyLogin(schoolUrl, username, data)
  saveAccount(schoolUrl, username, password, data.refresh_token)
  return getPublicSession() as PublicSession
}

export async function loginSaved(username: string, schoolUrl?: string): Promise<PublicSession> {
  const account = findAccount(username, schoolUrl)
  if (!account) {
    throw new Error('Účet nebyl nalezen')
  }

  if (account.encryptedRefreshToken) {
    try {
      const refreshToken = decrypt(account.encryptedRefreshToken)
      const data = await requestRefreshLogin(account.schoolUrl, refreshToken)
      applyLogin(account.schoolUrl, account.username, data)
      const password = decrypt(account.encryptedPassword)
      saveAccount(account.schoolUrl, account.username, password, data.refresh_token)
      return getPublicSession() as PublicSession
    } catch {
      // Fall through to password login.
    }
  }

  const password = decrypt(account.encryptedPassword)
  return loginWithPassword(account.schoolUrl, account.username, password)
}

export async function restoreSession(): Promise<PublicSession | null> {
  const store = readStore()
  if (!store.lastUsername) return null

  try {
    return await loginSaved(store.lastUsername, store.lastSchoolUrl ?? undefined)
  } catch {
    return null
  }
}

async function refreshNow(): Promise<void> {
  if (!session) {
    throw new ApiError('Nejste přihlášeni', 401, '')
  }

  const current = session
  try {
    const data = await requestRefreshLogin(current.schoolUrl, current.refreshToken)
    applyLogin(current.schoolUrl, current.username, data)
    const account = findAccount(current.username, current.schoolUrl)
    if (account) {
      saveAccount(
        current.schoolUrl,
        current.username,
        decrypt(account.encryptedPassword),
        data.refresh_token
      )
    }
    return
  } catch {
    const account = findAccount(current.username, current.schoolUrl)
    if (!account) {
      session = null
      throw new ApiError('Relace vypršela', 401, '')
    }
    const password = decrypt(account.encryptedPassword)
    await loginWithPassword(current.schoolUrl, current.username, password)
  }
}

export async function ensureFresh(): Promise<SessionState> {
  if (!session) {
    throw new ApiError('Nejste přihlášeni', 401, '')
  }

  if (session.expiresAt - REFRESH_SKEW_MS > Date.now()) {
    return session
  }

  if (!refreshInFlight) {
    refreshInFlight = refreshNow().finally(() => {
      refreshInFlight = null
    })
  }

  await refreshInFlight
  if (!session) {
    throw new ApiError('Relace vypršela', 401, '')
  }
  return session
}

export async function authorizedJson<T>(
  method: string,
  apiPath: string,
  opts?: { json?: unknown; form?: boolean; headers?: Record<string, string> }
): Promise<T> {
  const run = async (): Promise<T> => {
    const current = await ensureFresh()
    const headers: Record<string, string> = {
      Authorization: `Bearer ${current.accessToken}`,
      ...(opts?.headers ?? {})
    }

    let body: string | undefined
    if (opts?.json !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] ?? 'application/json; charset=utf-8'
      body = JSON.stringify(opts.json)
    } else {
      headers['Content-Type'] = headers['Content-Type'] ?? 'application/x-www-form-urlencoded'
    }

    return jsonRequest<T>({
      method,
      url: `${current.schoolUrl}${apiPath}`,
      headers,
      body
    })
  }

  try {
    return await run()
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && session) {
      if (!refreshInFlight) {
        refreshInFlight = refreshNow().finally(() => {
          refreshInFlight = null
        })
      }
      await refreshInFlight
      return run()
    }
    throw error
  }
}

export async function authorizedBinary(
  method: string,
  apiPath: string,
  retried = false
): Promise<{ buffer: Buffer; headers: Record<string, string>; status: number }> {
  const current = await ensureFresh()
  const response = await rawRequest({
    method,
    url: `${current.schoolUrl}${apiPath}`,
    headers: {
      Authorization: `Bearer ${current.accessToken}`
    }
  })

  if (response.status === 401 && !retried) {
    await refreshNow()
    return authorizedBinary(method, apiPath, true)
  }

  if (response.status < 200 || response.status >= 300) {
    throw new ApiError(`Stažení selhalo (${response.status})`, response.status, '')
  }

  return response
}
