import { app, shell, BrowserWindow, ipcMain, safeStorage, net } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import fs from 'fs'
import path from 'path'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    frame: false,
    autoHideMenuBar: true,
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    mainWindow.maximize() // Start maximized (windowed fullscreen)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
  
  // Window Control Handlers
  ipcMain.on('window:minimize', () => {
    mainWindow.minimize()
  })

  ipcMain.on('window:maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow.maximize()
    }
  })

  ipcMain.on('window:close', () => {
    mainWindow.close()
  })
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // 5. Get Marks
  ipcMain.handle('api:get-marks', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching marks...`)
    
    const url = `${schoolUrl}/api/3/marks`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        console.log('[DEBUG] Request Headers (marks):', {
            'Authorization': `Bearer ${token.substring(0, 20)}...`,
            'Content-Type': 'application/x-www-form-urlencoded'
        })

        request.on('response', (response) => {
            console.log(`[DEBUG] Marks Response Status: ${response.statusCode}`)
            
            let data = ''
            response.on('data', (chunk) => {
                data += chunk.toString()
            })

            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try {
                        const json = JSON.parse(data)
                        resolve(json)
                    } catch (e) {
                        reject(new Error('Failed to parse response JSON'))
                    }
                } else {
                    console.error(`[DEBUG] Failed body: ${data}`)
                    reject(new Error(`Marks fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })

        request.on('error', (error) => {
            console.error('Net Request Error:', error)
            reject(error)
        })

        request.end()
    })
  })

  // 6. Get Events
  ipcMain.handle('api:get-events', async (_, { schoolUrl, token, from }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching events...`)
    
    let url = `${schoolUrl}/api/3/events`
    if (from) {
      url += `?from=${from}`
    }

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        console.log('[DEBUG] Request Headers (events):', {
            'Authorization': `Bearer ${token.substring(0, 20)}...`,
            'Content-Type': 'application/x-www-form-urlencoded'
        })

        request.on('response', (response) => {
            console.log(`[DEBUG] Events Response Status: ${response.statusCode}`)
            
            let data = ''
            response.on('data', (chunk) => {
                data += chunk.toString()
            })

            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try {
                        const json = JSON.parse(data)
                        resolve(json)
                    } catch (e) {
                        reject(new Error('Failed to parse response JSON'))
                    }
                } else {
                    console.error(`[DEBUG] Failed body: ${data}`)
                    reject(new Error(`Events fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })

        request.on('error', (error) => {
            console.error('Net Request Error:', error)
            reject(error)
        })

        request.end()
    })
  })

  // 7. Get Payments Summary
  ipcMain.handle('api:get-payments-summary', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching payments summary...`)
    
    const url = `${schoolUrl}/api/3/payments/classfund/summary`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/json')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Payments summary fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 8. Get Payments List
  ipcMain.handle('api:get-payments-list', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching payments list...`)
    
    const url = `${schoolUrl}/api/3/payments/classfund`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/json')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Payments list fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 9. Get Komens Received
  ipcMain.handle('api:get-komens-received', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching komens received...`)
    
    const url = `${schoolUrl}/api/3/komens/messages/received`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'POST',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Komens received fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 10. Get Komens Sent
  ipcMain.handle('api:get-komens-sent', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching komens sent...`)
    
    const url = `${schoolUrl}/api/3/komens/messages/sent`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'POST',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Komens sent fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 11. Get Komens Noticeboard
  ipcMain.handle('api:get-komens-noticeboard', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching komens noticeboard...`)
    
    const url = `${schoolUrl}/api/3/komens/messages/noticeboard`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'POST',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Komens noticeboard fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 12. Get Homeworks
  ipcMain.handle('api:get-homeworks', async (_, { schoolUrl, token, from, to }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching homeworks...`)
    
    let url = `${schoolUrl}/api/3/homeworks`
    const params = new URLSearchParams()
    if (from) params.append('from', from)
    if (to) params.append('to', to)
    
    if (params.toString()) {
        url += `?${params.toString()}`
    }

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Homeworks fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 13. Get GDPR Commissioners
  ipcMain.handle('api:get-gdpr-commissioners', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching GDPR commissioners...`)
    
    const url = `${schoolUrl}/api/3/gdpr/commissioners`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`GDPR fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 14. Get User Info
  ipcMain.handle('api:get-user-info', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching user info...`)
    
    const url = `${schoolUrl}/api/3/user`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`User info fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 15. Get Web Modules
  ipcMain.handle('api:get-web-modules', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching web modules...`)
    
    const url = `${schoolUrl}/api/3/webmodule`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Web modules fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // 16. Get Absence
  ipcMain.handle('api:get-absence', async (_, { schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching absence...`)
    
    const url = `${schoolUrl}/api/3/absence/student`

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        request.on('response', (response) => {
            let data = ''
            response.on('data', (chunk) => { data += chunk.toString() })
            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try { resolve(JSON.parse(data)) } catch (e) { reject(new Error('Failed to parse response JSON')) }
                } else {
                    reject(new Error(`Absence fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })
        request.on('error', (error) => { reject(error) })
        request.end()
    })
  })

  // API handlers for cities/schools (unchanged)
  ipcMain.handle('api:get-cities', async () => {
    try {
      const response = await fetch('https://sluzby.bakalari.cz/api/v1/municipality', {
        headers: { 'Accept': 'application/json' }
      })
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error('Error fetching cities:', error)
      throw error
    }
  })

  ipcMain.handle('api:get-schools', async (_, city) => {
    try {
      const encodedCity = encodeURIComponent(city)
      const response = await fetch(`https://sluzby.bakalari.cz/api/v1/municipality/${encodedCity}`, {
        headers: { 'Accept': 'application/json' }
      })
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error('Error fetching schools:', error)
      throw error
    }
  })

  // --- Account Management ---
  const accountsPath = path.join(app.getPath('userData'), 'accounts.json')

  // Helper: Perform Login Request
  const performLogin = async (schoolUrl: string, username: string, password: string) => {
      const baseUrl = schoolUrl.endsWith('/') ? schoolUrl.slice(0, -1) : schoolUrl
      const loginUrl = `${baseUrl}/api/login`

      const body = new URLSearchParams()
      body.append('client_id', 'ANDR')
      body.append('grant_type', 'password')
      body.append('username', username)
      body.append('password', password)

      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

      const response = await fetch(loginUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body
      })

      if (!response.ok) {
        let errorDesc = response.statusText
        try {
            const errJson = await response.json()
            if (errJson.error_description) errorDesc = errJson.error_description
        } catch (e) {}
        throw new Error(errorDesc)
      }

      const data = await response.json()
      // Capture cookies
      const cookies = response.headers.getSetCookie()
      
      return { ...data, schoolUrl: baseUrl, username, cookies }
  }

  // Helper: Save Account
  const saveAccount = (schoolUrl: string, username: string, password: string, cookies: string[]) => {
    let accounts: any[] = []
    if (fs.existsSync(accountsPath)) {
        try {
            accounts = JSON.parse(fs.readFileSync(accountsPath, 'utf-8'))
        } catch (e) {}
    }

    let encryptedPassword = ''
    if (safeStorage.isEncryptionAvailable()) {
        encryptedPassword = safeStorage.encryptString(password).toString('base64')
    } else {
        encryptedPassword = Buffer.from(password).toString('base64')
    }

    const existingIndex = accounts.findIndex(a => a.username === username)
    // Save cookies with the account
    const newAccount = { schoolUrl, username, encryptedPassword, cookies }
    
    if (existingIndex >= 0) {
        accounts[existingIndex] = newAccount
    } else {
        accounts.push(newAccount)
    }

    fs.writeFileSync(accountsPath, JSON.stringify(accounts, null, 2))
  }

  // 1. Login & Save
  ipcMain.handle('api:login', async (_, { schoolUrl, username, password }) => {
    try {
      const userData = await performLogin(schoolUrl, username, password)
      saveAccount(schoolUrl, username, password, userData.cookies)
      return userData
    } catch (error) {
      console.error('Login error:', error)
      throw error
    }
  })

  // 2. Get Saved Accounts
  ipcMain.handle('api:get-saved-accounts', async () => {
    if (!fs.existsSync(accountsPath)) return []
    try {
        const accounts = JSON.parse(fs.readFileSync(accountsPath, 'utf-8'))
        return accounts.map(a => ({ username: a.username, schoolUrl: a.schoolUrl }))
    } catch (error) {
        return []
    }
  })

  // 3. Login with Saved Account
  ipcMain.handle('api:login-saved-account', async (_, { username }) => {
    if (!fs.existsSync(accountsPath)) throw new Error('No saved accounts')
    
    const accounts = JSON.parse(fs.readFileSync(accountsPath, 'utf-8'))
    const account = accounts.find(a => a.username === username)
    
    if (!account) throw new Error('Account not found')
    
    try {
        const passwordBuffer = Buffer.from(account.encryptedPassword, 'base64')
        let password = ''
        if (safeStorage.isEncryptionAvailable()) {
             password = safeStorage.decryptString(passwordBuffer)
        } else {
             password = passwordBuffer.toString('utf-8')
        }
        // Re-login to refresh token, but reuse cookies if login returns new ones (performLogin handles this)
        const userData = await performLogin(account.schoolUrl, account.username, password)
        // Update cookies in storage
        saveAccount(account.schoolUrl, account.username, password, userData.cookies)
        return userData
    } catch (error) {
        console.error('Saved login failed:', error)
        throw error
    }
  })

  // 4. Get Timetable (Using Electron net module for better compatibility)
  ipcMain.handle('api:get-timetable', async (_, { date, schoolUrl, token }) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0' 
    console.log(`[DEBUG] Fetching timetable for ${date} using electron.net`)
    
    let url = `${schoolUrl}/api/3/timetable/actual`
    if (date) {
      url += `?date=${date}`
    }

    return new Promise((resolve, reject) => {
        const request = net.request({
            method: 'GET',
            url: url
        })

        request.setHeader('Authorization', `Bearer ${token}`)
        request.setHeader('Content-Type', 'application/x-www-form-urlencoded')
        
        console.log('[DEBUG] Request Headers (net):', {
            'Authorization': `Bearer ${token.substring(0, 20)}...`,
            'Content-Type': 'application/x-www-form-urlencoded'
        })

        request.on('response', (response) => {
            console.log(`[DEBUG] Response Status: ${response.statusCode}`)
            
            let data = ''
            response.on('data', (chunk) => {
                data += chunk.toString()
            })

            response.on('end', () => {
                if (response.statusCode >= 200 && response.statusCode < 300) {
                    try {
                        const json = JSON.parse(data)
                        resolve(json)
                    } catch (e) {
                        reject(new Error('Failed to parse response JSON'))
                    }
                } else {
                    console.error(`[DEBUG] Failed body: ${data}`)
                    reject(new Error(`Timetable fetch failed: ${response.statusCode} - ${data}`))
                }
            })
        })

        request.on('error', (error) => {
            console.error('Net Request Error:', error)
            reject(error)
        })

        request.end()
    })
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
