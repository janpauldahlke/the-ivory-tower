'use strict'
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('__IVORY_DESKTOP__', {
  isDesktop: true,
  platform: process.platform,
  arch: process.arch,
  submitStudioKey: (rawKey, rawSerperKey) =>
    ipcRenderer.invoke(
      'ivory:submit-studio-key',
      String(rawKey ?? ''),
      rawSerperKey !== undefined ? String(rawSerperKey ?? '') : '',
    ),
  skipStudioKey: () => ipcRenderer.invoke('ivory:skip-studio-key'),
  getZoomFactor: () => ipcRenderer.invoke('ivory:get-zoom-factor'),
  setZoomFactor: (factor) => ipcRenderer.invoke('ivory:set-zoom-factor', Number(factor)),
  setCourseTitle: (courseTitle) =>
    ipcRenderer.invoke('ivory:set-course-title', String(courseTitle ?? '')),
  captureWindowScreenshot: () => ipcRenderer.invoke('ivory:capture-window-png'),
})
