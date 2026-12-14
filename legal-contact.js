// Public contact details are supplied by the deployment environment at build time.
export function renderContact(html, env) {
  const { LEGAL_NAME: name, LEGAL_ADDRESS: address, LEGAL_EMAIL: email } = env
  if (!name || !address || !email) return html
  if (!/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(email)) throw new Error('Invalid LEGAL_EMAIL')
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const lines = [name, ...address.split('|')].map(line => escape(line.trim()))
  return html.replace(/<p data-contact="(Kontaktanfrage|Datenschutzanfrage)">[^<]*<\/p>/,
    (_, topic) => `<p>${lines.join('<br>')}</p><p><a href="mailto:${email}?subject=%5BHabitHero%5D%20${topic}">${email}</a></p>`)
}
