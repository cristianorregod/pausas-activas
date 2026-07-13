import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  login: (email: string) => ipcRenderer.invoke('auth:login', { email }),

  logout: () => ipcRenderer.invoke('auth:logout'),

  getPopupData: () => ipcRenderer.invoke('get-popup-data'),

  minimizePopup: () => ipcRenderer.send('popup-minimize'),

  countdownDone: () => ipcRenderer.send('popup-countdown-done'),
})
