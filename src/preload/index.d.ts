import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getCities: () => Promise<any>
      getSchools: (city: string) => Promise<any>
      login: (credentials: { schoolUrl: string; username: string; password: string }) => Promise<any>
      getSavedAccounts: () => Promise<{ username: string; schoolUrl: string }[]>
      loginSavedAccount: (data: { username: string }) => Promise<any>
      getTimetable: (data: { date?: string; schoolUrl: string; token: string }) => Promise<any>
      getMarks: (data: { schoolUrl: string; token: string }) => Promise<any>
      getEvents: (data: { schoolUrl: string; token: string; from?: string }) => Promise<any>
      getPaymentsSummary: (data: { schoolUrl: string; token: string }) => Promise<any>
      getPaymentsList: (data: { schoolUrl: string; token: string }) => Promise<any>
      getKomensReceived: (data: { schoolUrl: string; token: string }) => Promise<any>
      getKomensSent: (data: { schoolUrl: string; token: string }) => Promise<any>
      getKomensNoticeboard: (data: { schoolUrl: string; token: string }) => Promise<any>
      getHomeworks: (data: { schoolUrl: string; token: string; from?: string; to?: string }) => Promise<any>
      getGdprCommissioners: (data: { schoolUrl: string; token: string }) => Promise<any>
      getUserInfo: (data: { schoolUrl: string; token: string }) => Promise<any>
      getWebModules: (data: { schoolUrl: string; token: string }) => Promise<any>
      getAbsence: (data: { schoolUrl: string; token: string }) => Promise<any>
      minimize: () => void
      maximize: () => void
      close: () => void
    }
  }
}