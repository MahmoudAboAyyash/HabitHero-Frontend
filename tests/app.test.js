// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import App from '../src/App.vue'
import { todayInBerlin } from '../src/tracking.js'

let app
const habit = { id: 7, name: 'Lesen', targetPerWeek: 3, completedDates: [] }
const done = () => ({ ...habit, completedDates: [todayInBerlin()] })
const reply = (data, status = 200) =>
  fetch.mockResolvedValueOnce(Response.json(data, { status }))
const get = (selector) => app.get(selector)
async function click(selector) {
  await get(selector).trigger('click')
  await flushPromises()
}
async function start(rows = [habit]) {
  reply(rows)
  app = mount(App, { attachTo: document.body })
  await flushPromises()
}
async function openForm() {
  await click('.heading .primary')
  await get('dialog input').setValue('Lesen')
}
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal('confirm', vi.fn(() => false))
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})
afterEach(() => {
  app?.unmount()
  vi.unstubAllGlobals()
})

test('retry recovers after a network failure', async () => {
  fetch.mockRejectedValueOnce(new Error('offline'))
  await start()
  expect(app.text()).toContain('konnten nicht geladen werden')
  await click('main button.primary')
  expect(get('h3').text()).toBe('Lesen')
})
test('switching themes saves the choice', async () => {
  await start()
  await click('[aria-label="Farbschema wechseln"]')
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme')).toBe('dark')
})
test('cannot save until a weekly goal is chosen', async () => {
  await start([])
  await openForm()
  expect(get('form button.save').element.disabled).toBe(true)
  await click('.options button')
  expect(get('form button.save').element.disabled).toBe(false)
})
test('creation sends the selected number and adds the returned habit', async () => {
  await start([])
  await openForm()
  await click('.options button:nth-child(3)')
  reply(habit, 201)
  await click('form button.save')
  const [, request] = fetch.mock.lastCall
  expect(request.method).toBe('POST')
  expect(JSON.parse(request.body)).toMatchObject({ name: 'Lesen', targetPerWeek: 3 })
  expect(get('h3').text()).toBe('Lesen')
})
test('failed save preserves the input for a retry', async () => {
  await start([])
  await openForm()
  await click('.options button:nth-child(4)')
  reply({}, 500)
  await click('form button.save')
  expect(get('dialog .error').text()).toContain('nicht gespeichert')
  expect(get('dialog input').element.value).toBe('Lesen')
  expect(get('.options [aria-pressed=true]').text()).toBe('4')
})
test('reopening the editor shows the updated weekly goal', async () => {
  await start()
  await click('.more')
  await click('.menu button')
  expect(get('.options [aria-pressed=true]').text()).toBe('3')
  await click('.options button:nth-child(4)')
  reply({ ...habit, targetPerWeek: 4 })
  await click('form button.save')
  expect(JSON.parse(fetch.mock.lastCall[1].body).targetPerWeek).toBe(4)
  await click('.more')
  await click('.menu button')
  expect(get('.options [aria-pressed=true]').text()).toBe('4')
})
test('cancelled deletion never reaches the API', async () => {
  await start()
  await click('.more')
  await click('.menu .error')
  expect(confirm).toHaveBeenCalledOnce()
  expect(fetch).toHaveBeenCalledOnce()
  expect(get('h3').text()).toBe('Lesen')
})
test('confirmed deletion removes the habit', async () => {
  await start()
  confirm.mockReturnValue(true)
  fetch.mockResolvedValueOnce(new Response(null, { status: 204 }))
  await click('.more')
  await click('.menu .error')
  expect(fetch.mock.lastCall[1].method).toBe('DELETE')
  expect(app.find('.tick').exists()).toBe(false)
})
test('check-in updates progress', async () => {
  await start()
  reply(done())
  await click('.tick')
  expect(get('.track b').text()).toBe('1 / 3')
  expect(get('.tick').attributes('aria-pressed')).toBe('true')
})
test('undo sends false and restores the counter', async () => {
  await start([done()])
  reply(habit)
  await click('.tick')
  expect(JSON.parse(fetch.mock.lastCall[1].body)).toEqual({ completed: false })
  expect(get('.track b').text()).toBe('0 / 3')
})
test('failed check-in leaves progress unchanged', async () => {
  await start()
  reply({}, 500)
  await click('.tick')
  expect(app.text()).toContain('Tagesfortschritt konnte nicht gespeichert')
  expect(get('.track b').text()).toBe('0 / 3')
})
test('filters separate open and completed habits', async () => {
  await start([done(), { ...habit, id: 8, name: 'Sport' }])
  await click('.filters button:nth-child(2)')
  expect(app.findAll('li h3').map(h => h.text())).toEqual(['Sport'])
  await click('.filters button:nth-child(3)')
  expect(app.findAll('li h3').map(h => h.text())).toEqual(['Lesen'])
})
test.each([
  [401, 'login', 'Benutzername oder Passwort stimmt nicht.'],
  [409, 'register', 'Dieser Benutzername ist bereits vergeben.'],
])('%i shows an account error and clears the password', async (status, action, message) => {
  await start()
  await click('header .login')
  if (action === 'register') await click('.form-actions .secondary')
  await get('[autocomplete=username]').setValue('reader')
  await get('[type=password]').setValue('temporary-test-password')
  reply({}, status)
  await get('.account-form').trigger('submit')
  await flushPromises()
  expect(fetch.mock.lastCall[0]).toContain('/auth/' + action)
  expect(get('[role=alert]').text()).toBe(message)
  expect(get('[type=password]').element.value).toBe('')
})
