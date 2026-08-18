import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  login: (credentials: { schoolUrl: string; username: string; password: string }) =>
    ipcRenderer.invoke('auth:login', credentials),
  loginSaved: (username: string, schoolUrl?: string) =>
    ipcRenderer.invoke('auth:login-saved', { username, schoolUrl }),
  restore: () => ipcRenderer.invoke('auth:restore'),
  logout: () => ipcRenderer.invoke('auth:logout'),
  session: () => ipcRenderer.invoke('auth:session'),
  getSavedAccounts: () => ipcRenderer.invoke('auth:saved-accounts'),
  removeAccount: (username: string, schoolUrl?: string) =>
    ipcRenderer.invoke('auth:remove-account', { username, schoolUrl }),

  getCities: () => ipcRenderer.invoke('api:cities'),
  getSchools: (city: string) => ipcRenderer.invoke('api:schools', city),

  getUser: () => ipcRenderer.invoke('api:user'),
  getStudentAtSchool: () => ipcRenderer.invoke('api:student-at-school'),
  getWebModules: () => ipcRenderer.invoke('api:web-modules'),
  getTimetable: (date?: string) => ipcRenderer.invoke('api:timetable', { date }),
  getPermanentTimetable: () => ipcRenderer.invoke('api:timetable-permanent'),
  getMarks: () => ipcRenderer.invoke('api:marks'),
  getFinalMarks: () => ipcRenderer.invoke('api:marks-final'),
  predictMarks: (marks: unknown) => ipcRenderer.invoke('api:marks-what-if', marks),
  getEvents: (from?: string) => ipcRenderer.invoke('api:events', { from }),
  getHomeworks: (from?: string, to?: string) => ipcRenderer.invoke('api:homeworks', { from, to }),
  setHomeworkDone: (id: string, done: boolean) =>
    ipcRenderer.invoke('api:homework-done', { id, done }),
  getAbsence: () => ipcRenderer.invoke('api:absence'),
  getPaymentsSummary: () => ipcRenderer.invoke('api:payments-summary'),
  getPaymentsList: (sort?: string, search?: string) =>
    ipcRenderer.invoke('api:payments-list', { sort, search }),
  getPaymentsInfo: () => ipcRenderer.invoke('api:payments-info'),
  getKomensReceived: () => ipcRenderer.invoke('api:komens-received'),
  getKomensSent: () => ipcRenderer.invoke('api:komens-sent'),
  getKomensNoticeboard: () => ipcRenderer.invoke('api:komens-noticeboard'),
  getKomensUnread: () => ipcRenderer.invoke('api:komens-unread'),
  markKomensRead: (id: string) => ipcRenderer.invoke('api:komens-read', { id }),
  getGdpr: () => ipcRenderer.invoke('api:gdpr'),
  getSubjects: () => ipcRenderer.invoke('api:subjects'),
  getSubstitutions: (from?: string) => ipcRenderer.invoke('api:substitutions', { from }),
  downloadAttachment: (id: string, suggestedName?: string) =>
    ipcRenderer.invoke('api:download-attachment', { id, suggestedName }),
  openExternal: (url: string) => ipcRenderer.invoke('shell:open-external', url),
  openWebModule: (path: string) => ipcRenderer.invoke('shell:open-web-module', path),

  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close')
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('electron', electronAPI)
  contextBridge.exposeInMainWorld('api', api)
} else {
  // @ts-ignore context isolation off
  window.electron = electronAPI
  // @ts-ignore context isolation off
  window.api = api
}

export type DesktopApi = typeof api
