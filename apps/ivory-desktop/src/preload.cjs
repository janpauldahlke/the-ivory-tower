'use strict'
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('__IVORY_DESKTOP__', {
  isDesktop: true,
  platform: process.platform,
  arch: process.arch,
  submitStudioKey: (rawKey) => ipcRenderer.invoke('ivory:submit-studio-key', String(rawKey ?? '')),
  skipStudioKey: () => ipcRenderer.invoke('ivory:skip-studio-key'),
})
