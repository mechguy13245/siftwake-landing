// A cross-site fragment can arrive before fonts and layout are ready.
// Restore a missed initial jump without moving a reader on back/forward navigation.
window.addEventListener('pageshow', async (event) => {
  const target = document.getElementById(location.hash.slice(1))
  if (!target || event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward')
    return
  await document.fonts.ready
  requestAnimationFrame(() => {
    if (location.hash !== '#' + target.id) return
    // Firefox may position a fragment before the other findings collapse.
    const top = target.getBoundingClientRect().top
    if (
      (target.matches('.finding') && (top < 0 || top > innerHeight - 80)) ||
      (target.matches('section') && window.scrollY === 0)
    ) {
      target.scrollIntoView({ behavior: 'instant' })
    }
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

// Each finding lives in the initial HTML. Links keep working without scripting.
const themes = [...document.querySelectorAll('.themes a')]
const panels = themes.map((link) => document.getElementById(link.hash.slice(1)))
function showFinding() {
  const selected = Math.max(
    0,
    themes.findIndex((link) => link.hash === location.hash),
  )
  panels.forEach((panel, i) => {
    panel.hidden = i !== selected
    if (i === selected) themes[i].setAttribute('aria-current', 'true')
    else themes[i].removeAttribute('aria-current')
  })
}
for (const link of themes) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    // Change the address without jumping past the theme picker.
    if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    showFinding()
  })
}
window.addEventListener('hashchange', () => {
  // A same-page fragment can point at a panel that was hidden when the
  // browser first tried to scroll to it. Reveal the panel before measuring.
  showFinding()
  const selected = panels.find((panel) => '#' + panel.id === location.hash)
  if (!selected) return
  const heading = selected.querySelector('h3').getBoundingClientRect()
  if (heading.top < 0 || heading.bottom > innerHeight) selected.scrollIntoView({ behavior: 'instant' })
})
window.addEventListener('popstate', showFinding)
showFinding()
