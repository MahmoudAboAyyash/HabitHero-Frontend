// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { renderContact } from '../legal-contact.js'
import App from '../src/App.vue'
import AccountForm from '../src/components/AccountForm.vue'

test('Die Fußzeile verlinkt beide statischen Seiten', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => [] }))
  const app = mount(App)
  for (const title of ['Impressum', 'Datenschutz']) {
    const href = '/' + title.toLowerCase() + '.html'
    expect(app.get('footer a[href="' + href + '"]').text()).toBe(title)
    expect(readFileSync('public' + href, 'utf8')).toContain('<h1>' + title + '</h1>')
  }
  app.unmount()
  vi.unstubAllGlobals()
})

test('Datenschutz öffnet sich beim Registrieren in einem eigenen Tab', async () => {
  const form = mount(AccountForm)
  await form.get('.form-actions .secondary').trigger('click')
  expect(form.get('a[href="/datenschutz.html"]').attributes('target')).toBe('_blank')
  form.unmount()
})

test.each([
  ['impressum', 'Kontaktanfrage'],
  ['datenschutz', 'Datenschutzanfrage'],
])('%s verlinkt die Kontaktadresse mit dem richtigen Betreff', (page, topic) => {
  const template = readFileSync('public/' + page + '.html', 'utf8')
  expect(renderContact(template, {})).not.toContain('mailto:')
  const html = renderContact(template, {
    LEGAL_NAME: 'Testperson', LEGAL_ADDRESS: 'Testweg 1|Teststadt', LEGAL_EMAIL: 'test@example.org',
  })
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const contact = doc.querySelector('a[href^="mailto:"]')
  const url = new URL(contact.href)
  expect(url.pathname).toBe('test@example.org')
  expect(contact.textContent).toBe(url.pathname)
  expect(url.searchParams.get('subject')).toBe('[HabitHero] ' + topic)
  expect(doc.body.textContent).toContain('Testweg 1')
  expect(html).not.toMatch(/s\d{6,}@/i)
})
