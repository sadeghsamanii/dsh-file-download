window.__ModuleLoader__.load({id:"dsh-file-download",factory:require=>{
var module={exports:{}};var exports=module.exports;
/**
 * dsh-file-download — نیمهٔ مرورگر.
 *
 * یک **دکمهٔ دانلود آشکار** کنار فایل‌ها اضافه می‌کند تا کاربر با یک کلیک فایل
 * اصلی را ذخیره کند، نه با راست‌کلیک و انتخاب «دانلود» از منو.
 *
 * سطوحی که پوشش داده می‌شود:
 *   ۱) کارت‌های فایل تحویل‌شدنی (turn tail) — `[data-presented-file]`
 *   ۲) ردیف‌های «فایل‌های تغییر‌یافته» — `[data-changed-files] li`
 *   ۳) درخت فایل ورک‌اسپیس در نوار کنار راست — `[data-files-entry="file"]`
 *
 * دانلود از همان مسیر رسمی DSH انجام می‌شود: `api/file?path=<absolute>`.
 * این همان URLی است که پلاگین رسمی `@deepseek-ai/dsh-client-ui-file-actions`
 * برای اکشن «دانلود» منوی راست‌کلیک می‌سازد (`fileMediaUrl`)، پس پلاگین هیچ
 * مسیر مجوز (authorization route) جدیدی باز نمی‌کند و هیچ داده‌ای را تغییر نمی‌دهد.
 *
 * برای برگرداندن: ردیف `file-download` را در پروفایل غیرفعال کنید، یا مقدار
 * `ENABLED` را false کنید و `node build.mjs` بگیرید.
 */

/** کلید اصلی روشن/خاموش کردن کل پلاگین. */
const ENABLED = true

/** نشانهٔ دکمه‌های خودمان تا دوباره ساخته نشوند. */
const BTN_ATTR = 'data-dsh-download'

/** کلاس دکمه (استایل با CSS تزریقی می‌آید). */
const BTN_CLASS = 'dsh-download-btn'

/** شناسهٔ تگ style. */
const STYLE_ID = 'dsh-file-download-style'

/** آیکون دانلود درون‌خطی (بدون وابستگی به پکیج آیکون‌ها). */
const ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"'
  + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
  + '<path d="M8 2.6v7.2"/><path d="M4.9 7.1 8 10.2l3.1-3.1"/><path d="M2.9 12.7h10.2"/></svg>'

/** CSS تزریقی: دکمهٔ کوچک و کم‌مزاحمت، هم‌رنگ متن اطراف. */
const CSS = `
.${BTN_CLASS}{
  display:inline-flex;align-items:center;justify-content:center;
  width:22px;height:22px;padding:0;margin-inline-start:4px;flex:none;
  border:0;border-radius:6px;background:transparent;color:inherit;
  cursor:pointer;opacity:.6;vertical-align:middle;
  transition:opacity .12s ease,background-color .12s ease;
}
.${BTN_CLASS}:hover{opacity:1;background:rgba(127,127,127,.20)}
.${BTN_CLASS}:focus-visible{opacity:1;outline:2px solid currentColor;outline-offset:1px}
.${BTN_CLASS}:disabled{opacity:.35;cursor:progress}
.${BTN_CLASS} svg{width:14px;height:14px;display:block}
`

/** مسیر مطلق ویندوزی یا یونیکسی؟ */
function isAbsolute(path) {
  return path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)
}

/** آخرین بخش مسیر = نام فایل پیشنهادی دانلود. */
function baseName(path) {
  const at = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  return at === -1 ? path : path.slice(at + 1)
}

/** URL رسمی خواندن فایل اصلی؛ همان چیزی که file-actions می‌سازد. */
function mediaUrl(path) {
  return new URL(`api/file?path=${encodeURIComponent(path)}`, document.baseURI).href
}

/** تزریق استایل یک‌بار. */
function ensureStyle() {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID) !== null) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.setAttribute('data-plugin', 'dsh-file-download')
  style.textContent = CSS
  document.head.append(style)
}

/**
 * دانلود بایت‌های اصلی فایل با یک کلیک.
 * @param {string} path - مسیر مطلق فایل روی Host.
 * @returns {Promise<void>}
 */
async function downloadFile(path) {
  const response = await fetch(mediaUrl(path), { referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error(`download failed: ${response.status}`)
  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = baseName(path)
  anchor.rel = 'noopener'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => { URL.revokeObjectURL(objectUrl) }, 30000)
}

/**
 * ساخت دکمهٔ دانلود برای یک مسیر.
 * @param {string} path - مسیر مطلق فایل.
 * @returns {HTMLButtonElement}
 */
function makeButton(path) {
  const name = baseName(path)
  const label = `دانلود ${name}`
  const button = document.createElement('button')
  button.type = 'button'
  button.className = BTN_CLASS
  button.setAttribute(BTN_ATTR, path)
  button.setAttribute('aria-label', label)
  button.title = label
  button.innerHTML = ICON
  button.addEventListener('click', (event) => {
    // کارت اطراف معمولاً خودش کلیک‌پذیر است (پیش‌نمایش)؛ کلیک دکمه نباید به آن برسد.
    event.preventDefault()
    event.stopPropagation()
    if (button.disabled) return
    button.disabled = true
    downloadFile(path)
      .catch((error) => { console.warn('[dsh-file-download]', error) })
      .then(() => { button.disabled = false })
  })
  return button
}

/**
 * اگر این میزبان هنوز دکمه ندارد، دکمه را اضافه کن.
 * @param {Element|null} host - عنصری که دکمه در انتهایش می‌نشیند.
 * @param {string} path - مسیر مطلق فایل.
 */
function attach(host, path) {
  if (host === null || host === undefined) return
  if (path === '') return
  if (!isAbsolute(path)) return
  if (host.querySelector(`[${BTN_ATTR}]`) !== null) return
  host.append(makeButton(path))
}

/** ۱) کارت‌های فایل تحویل‌شدنی: مسیر مطلق در title دکمهٔ پیش‌نمایش است. */
function scanPresentedFiles() {
  for (const card of document.querySelectorAll('[data-presented-file]')) {
    if (card.querySelector(`[${BTN_ATTR}]`) !== null) continue
    const titled = card.querySelector('button[title]')
    const path = titled === null ? '' : (titled.getAttribute('title') ?? '').trim()
    // ناحیهٔ اکشن‌های کارت، اگر بود؛ وگرنه خود کارت.
    attach(card.querySelector('[class*="_actions"]') ?? card, path)
  }
}

/** ۲) ردیف‌های فایل تغییر‌یافته: مسیر مطلق در یک span مخفی کنار ردیف است. */
function scanChangedFiles() {
  for (const row of document.querySelectorAll('[data-changed-files] li')) {
    if (row.querySelector(`[${BTN_ATTR}]`) !== null) continue
    let path = ''
    for (const node of row.querySelectorAll('span[hidden]')) {
      const text = (node.textContent ?? '').trim()
      if (isAbsolute(text)) { path = text; break }
    }
    attach(row, path)
  }
}

/** ۳) درخت فایل ورک‌اسپیس: مسیر ممکن است نسبت به ریشهٔ ورک‌اسپیس باشد. */
function scanWorkspaceFiles() {
  for (const row of document.querySelectorAll('[data-files-entry="file"][data-files-path]')) {
    if (row.querySelector(`[${BTN_ATTR}]`) !== null) continue
    const raw = (row.getAttribute('data-files-path') ?? '').trim()
    if (raw === '') continue
    let path = raw
    if (!isAbsolute(raw)) {
      const root = row.closest('[data-files-root]')
      const base = root === null ? '' : (root.getAttribute('data-files-root') ?? '').trim()
      path = base === '' ? raw : `${base.replace(/[\\/]+$/, '')}/${raw.replace(/^[\\/]+/, '')}`
    }
    attach(row, path)
  }
}

/** یک دور کامل اسکن. */
function scan() {
  if (typeof document === 'undefined') return
  try {
    scanPresentedFiles()
    scanChangedFiles()
    scanWorkspaceFiles()
  } catch (error) {
    console.warn('[dsh-file-download]', error)
  }
}

/** ناظر DOM: هر تغییر، یک اسکن در فریم بعدی. */
function watch() {
  if (typeof document === 'undefined') return
  let scheduled = false
  const run = () => {
    scheduled = false
    scan()
  }
  const schedule = () => {
    if (scheduled) return
    scheduled = true
    window.requestAnimationFrame(run)
  }
  scan()
  const observer = new MutationObserver(schedule)
  observer.observe(document.body, { childList: true, subtree: true })
}

const inject = []

function apply() {
  if (!ENABLED) return
  ensureStyle()
  watch()
}

exports.inject=inject;
exports.apply=apply;
return module.exports}});