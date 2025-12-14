import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  getCities: (): Promise<any> => ipcRenderer.invoke('api:get-cities'),
  getSchools: (city: string): Promise<any> => ipcRenderer.invoke('api:get-schools', city),
  login: (credentials: any): Promise<any> => ipcRenderer.invoke('api:login', credentials),
  getSavedAccounts: (): Promise<any> => ipcRenderer.invoke('api:get-saved-accounts'),
  loginSavedAccount: (data: any): Promise<any> => ipcRenderer.invoke('api:login-saved-account', data),
  getTimetable: (data: any): Promise<any> => ipcRenderer.invoke('api:get-timetable', data),
  getMarks: (data: any): Promise<any> => ipcRenderer.invoke('api:get-marks', data),
  getEvents: (data: any): Promise<any> => ipcRenderer.invoke('api:get-events', data),
  getPaymentsSummary: (data: any): Promise<any> => ipcRenderer.invoke('api:get-payments-summary', data),
  getPaymentsList: (data: any): Promise<any> => ipcRenderer.invoke('api:get-payments-list', data),
  getKomensReceived: (data: any): Promise<any> => ipcRenderer.invoke('api:get-komens-received', data),
  getKomensSent: (data: any): Promise<any> => ipcRenderer.invoke('api:get-komens-sent', data),
  getKomensNoticeboard: (data: any): Promise<any> => ipcRenderer.invoke('api:get-komens-noticeboard', data),
  getHomeworks: (data: any): Promise<any> => ipcRenderer.invoke('api:get-homeworks', data),
  getGdprCommissioners: (data: any): Promise<any> => ipcRenderer.invoke('api:get-gdpr-commissioners', data),
  getUserInfo: (data: any): Promise<any> => ipcRenderer.invoke('api:get-user-info', data),
  getWebModules: (data: any): Promise<any> => ipcRenderer.invoke('api:get-web-modules', data),
  getAbsence: (data: any): Promise<any> => ipcRenderer.invoke('api:get-absence', data),
  minimize: (): void => ipcRenderer.send('window:minimize'),
  maximize: (): void => ipcRenderer.send('window:maximize'),
  close: (): void => ipcRenderer.send('window:close')
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
