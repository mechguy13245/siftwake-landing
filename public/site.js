// A cross-site fragment can arrive before fonts and layout are ready.
// Restore a missed initial jump without moving a reader on back/forward navigation.
window.addEventListener('pageshow', async (event) => {
  const target = document.querySelector('section:target')
  if (!target || event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward')
    return
  await document.fonts.ready
  requestAnimationFrame(() => {
    if (window.scrollY === 0 && target.matches(':target')) target.scrollIntoView({ behavior: 'instant' })
  })
})

const menu = document.querySelector('.toggle')
const nav = document.querySelector('#navigation')
function setOpen(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
  nav.classList.toggle('expanded', open)
}
menu.addEventListener('click', (event) => {
  const next = menu.getAttribute('aria-expanded') !== 'true'
  setOpen(next)
  if (next && event.detail === 0) nav.querySelector('a').focus()
})
document.addEventListener('focusin', (event) => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setOpen(false)
})
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setOpen(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setOpen(false)
    menu.focus()
  }
})
matchMedia('(min-width: 761px)').addEventListener('change', () => setOpen(false))

const ids = ['finding-title', 'report-type', 'report', 'counter-type', 'counter', 'test']
const fields = ids.map((id) => document.getElementById(id))
const findings = {
  cost: fields.map((field) => field.textContent),
  edit: [
    'Keep unrelated work intact during edits',
    '· Social post',
    '“I only wanted to trim a single clip but it changed my whole story.”',
    '· App review',
    '“It is easy to trim a clip manually, and my original recording stays unchanged.”',
    'Preview the affected clip before applying an edit. Track how often people complete a revision without undoing it.',
  ],
  export: [
    'Make delivery requirements visible',
    '· App review',
    '“I could not export my first video without a paid upgrade. The plan was unclear.”',
    '· Social post',
    '“I saved the finished video quickly and the download worked perfectly.”',
    'Show which export formats are included before editing begins. Check whether more people finish their first download.',
  ],
}
const buttons = document.querySelectorAll('[data-theme]')
for (const button of buttons) {
  button.addEventListener('click', () => {
    const values = findings[button.dataset.theme]
    buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
    fields.forEach((field, index) => {
      field.textContent = values[index]
    })
  })
}
