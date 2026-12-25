// 首次打开时显示明亮的日景。只有主动切换后才保存偏好。
(() => {
  const params = new URLSearchParams(location.search)
  let night = params.get('light') === 'night'
  try {
    if (!params.has('light')) night = localStorage.getItem('balcony.light.v1') === 'night'
  } catch {}
  if (night) document.documentElement.dataset.light = 'night'
})()

