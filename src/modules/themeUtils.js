
export const parseThemeName = (themeName) => {
    const parts = themeName.split('_')
    if (parts.length < 2) return getDefaultThemeParams()
    
    const params = parts[1].split(',').map(Number)
    return {
      proportion: params[0] || 0.9,
      shadowX: params[1] || 0,
      shadowY: params[2] || 0,
      shadowBlur: params[3] || 0,
      shadowLen: params[4] || 0
    }
  }
  
  export const getDefaultThemeParams = () => ({
    proportion: 0.9,
    shadowX: 0,
    shadowY: 0,
    shadowBlur: 0,
    shadowLen: 0
  })