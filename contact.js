// 「問い合わせ」のリンクに、端末の情報(OS・ブラウザ・画面の大きさ)を足す。個人を特定する情報は、読まない。
// リンクを開くと、フォームの「端末の情報」の欄に入るだけ。送信は、本人が、フォームで押すまで、されない。
;(() => {
  const ENTRY = 'entry.1956477641'
  const ua = navigator.userAgent || ''
  const m = (re) => (ua.match(re) || [])[1]

  const info = () => {
    let os = ''
    if (/iPhone|iPod/.test(ua)) os = 'iPhone iOS ' + (m(/OS (\d+[_\d]*)/) || '').replace(/_/g, '.')
    else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) os = 'iPad'
    else if (/Android/.test(ua)) os = 'Android ' + (m(/Android (\d+[.\d]*)/) || '')
    else if (/Windows/.test(ua)) os = 'Windows'
    else if (/Macintosh/.test(ua)) os = 'Mac'
    else if (/CrOS/.test(ua)) os = 'ChromeOS'
    else if (/Linux/.test(ua)) os = 'Linux'

    let br = 'ブラウザ不明'
    if (/Line\//.test(ua)) br = 'LINE内'
    else if (/Instagram/.test(ua)) br = 'Instagram内'
    else if (/FBAN|FBAV/.test(ua)) br = 'Facebook内'
    else if (/EdgiOS|EdgA|Edg\//.test(ua)) br = 'Edge'
    else if (/FxiOS|Firefox/.test(ua)) br = 'Firefox'
    else if (/SamsungBrowser/.test(ua)) br = 'Samsung'
    else if (/CriOS|Chrome/.test(ua)) br = 'Chrome'
    else if (/Safari/.test(ua)) br = 'Safari'

    return [os.trim(), br, innerWidth + 'x' + innerHeight].filter(Boolean).join(' / ')
  }

  const apply = (a, extra) => {
    const u = new URL(a.getAttribute('href'), location.href)
    u.searchParams.set(ENTRY, info() + (extra ? ' / ' + extra : ''))
    a.setAttribute('href', u.toString())
  }

  let model = ''
  const links = () => document.querySelectorAll('a[data-contact]')
  const run = () => links().forEach((a) => apply(a, model))
  run()
  // 押す直前に、もう一度(向きを変えて、画面の大きさが変わっていることがある)
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[data-contact]')
    if (a) apply(a, model)
  }, true)
  // Androidの機種名(Chromeだけ読める)
  const uad = navigator.userAgentData
  if (uad && uad.getHighEntropyValues && /Android/.test(ua)) {
    uad.getHighEntropyValues(['model']).then((v) => { if (v && v.model) { model = v.model; run() } }).catch(() => {})
  }
})()
