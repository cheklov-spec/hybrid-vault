/** Built-in form templates. Values are never part of a template. */

function secretField(name, label, multiline = false) {
  return { title: label, fields: [{ name, label, sensitive: true, multiline, placeholder: '' }] }
}

const TEMPLATES = {
  'key-value': {
    title: 'Key / value',
    fields: [
      { name: 'key', label: 'Key', sensitive: false, multiline: false, placeholder: 'API_TOKEN' },
      { name: 'value', label: 'Value', sensitive: true, multiline: false, placeholder: 'Secret value' },
    ],
  },
  'api-key': {
    title: 'API key',
    fields: [
      { name: 'apiKey', label: 'API key', sensitive: true, multiline: false, placeholder: 'sk-…' },
    ],
  },
  'api-url-key': {
    title: 'API URL + key',
    fields: [
      { name: 'apiUrl', label: 'API URL', sensitive: false, multiline: false, placeholder: 'https://api.example.com/v1' },
      { name: 'apiKey', label: 'API key', sensitive: true, multiline: false, placeholder: 'sk-…' },
    ],
  },
  'username-password': {
    title: 'Username + password',
    fields: [
      { name: 'username', label: 'Username', sensitive: false, multiline: false, placeholder: 'alice' },
      { name: 'password', label: 'Password', sensitive: true, multiline: false, placeholder: 'Password' },
    ],
  },
  'database-url': secretField('databaseUrl', 'Database connection URL'),
  'secret-url': secretField('secretUrl', 'Secret URL'),
  'private-key': secretField('privateKey', 'Private key (PEM)', true),
  'ssh-key': secretField('sshKey', 'SSH private key', true),
  'oauth-token': secretField('oauthToken', 'OAuth token'),
  webhook: secretField('webhookUrl', 'Webhook URL'),
  'bot-token': secretField('botToken', 'Bot token'),
}

export function templateNames() {
  return Object.keys(TEMPLATES)
}

export function resolveTemplate(name, customFields) {
  if (name === 'custom') {
    if (!Array.isArray(customFields) || customFields.length === 0) {
      throw coded('INVALID_FIELDS', 'custom template requires at least one field')
    }
    if (customFields.length > 2) {
      throw coded('INVALID_FIELDS', 'a request form may contain at most two fields')
    }
    const fields = customFields.map(normalizeRequestField)
    if (new Set(fields.map(f => f.name)).size !== fields.length) throw coded('INVALID_FIELDS', 'Duplicate field')
    return { title: 'Custom secret', fields }
  }
  const template = TEMPLATES[name]
  if (!Object.hasOwn(TEMPLATES, name)) throw coded('UNKNOWN_TEMPLATE', 'Unknown template')
  return { title: template.title, fields: template.fields.map((field) => ({ ...field })) }
}

function normalizeRequestField(field, index) {
  if (!field || typeof field !== 'object') throw coded('INVALID_FIELDS', `field ${index} is invalid`)
  const name = String(field.name ?? '').trim()
  if (Object.hasOwn(Object.prototype, name) || !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name)) {
    throw coded('INVALID_FIELDS', `field name "${name}" is invalid`)
  }
  return {
    name,
    label: String(field.label ?? name).slice(0, 120),
    sensitive: field.sensitive !== false,
    multiline: field.multiline === true,
    placeholder: field.placeholder === undefined ? '' : String(field.placeholder).slice(0, 240),
  }
}

function coded(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}
