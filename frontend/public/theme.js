const theme = localStorage.getItem('theme') || 'dark'
document.documentElement.dataset.theme = theme
document.documentElement.dataset.density = localStorage.getItem('density') || 'compact'
