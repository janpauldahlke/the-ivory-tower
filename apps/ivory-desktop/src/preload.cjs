'use strict'
const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('__IVORY_DESKTOP__', {
  isDesktop: true,
  platform: process.platform,
  arch: process.arch,
})
