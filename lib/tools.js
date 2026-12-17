/**
 * Agent-facing Hybrid Vault tools.
 *
 * Security invariant: no tool parameter or result carries a secret value.
 * Values are written only by the browser form into the Host Remote service.
 */

function textOutput() {
  return {
    schema: { type: 'string' },
    render: (_args, value) => [{ type: 'text', text: String(value) }],
  }
}

function json(value) {
  return JSON.stringify(value, null, 2)
}

function lockedMessage(error) {
  if (error?.code === 'VAULT_LOCKED') {
    return 'Hybrid Vault is locked. Ask the user to unlock it in the Hybrid Vault panel; this tool cannot unlock it.'
  }
  return error?.message ?? String(error)
}

export function buildTools(store, options = {}) {
  return [
    ...(options.operation ? [options.operation] : []),
    {
      name: 'vault_list',
      description:
        'List Hybrid Vault secrets (metadata only: id, title, template, field labels). Never returns values. ' +
        'Use this to find a secret id before referring to it in chat.',
      parameters: { type: 'object', properties: {} },
      output: textOutput(),
      timeoutMs: 10000,
      isConcurrencySafe: () => true,
      execute: async () => {
        try {
          return json({ ok: true, entries: store.list() })
        } catch (error) {
          throw new Error(lockedMessage(error))
        }
      },
    },
    {
      name: 'vault_request',
      description:
        'Show a secure form to select a matching saved record or enter one or two new values. Include a short non-secret reason. ' +
        'Values never pass through the model or Session log: the form saves directly to Hybrid Vault. ' +
        'Use once per turn, then end the turn so the card appears. Never request a master password, put secrets in metadata or ask for secrets as chat text. ' +
        'Use template "api-url-key", "api-key", "username-password", "key-value", or "custom" with explicit fields.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short form title shown to the user.' },
          reason: { type: 'string', description: 'Why the secret is needed.' },
          template: {
            type: 'string',
            enum: ['key-value', 'api-key', 'api-url-key', 'username-password', 'custom'],
            description: 'Form shape. Use custom with fields for anything else.',
          },
          fields: {
            type: 'array',
            description: 'Required for custom template. At most two fields.',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                label: { type: 'string' },
                sensitive: { type: 'boolean' },
                multiline: { type: 'boolean' },
                placeholder: { type: 'string' },
              },
              required: ['name', 'label'],
            },
          },
        },
        required: ['title', 'template'],
      },
      output: textOutput(),
      timeoutMs: 10000,
      isConcurrencySafe: () => false,
      execute: async (args, exec) => {
        try {
          const request = options.requests.create(args, exec, options.turnOf(exec.agent))
          return json({
            ok: true,
            kind: 'hybrid-vault-request', sessionId: request.sessionId, callId: request.callId, turn: request.turn,
            requestId: request.id,
            title: request.title,
            template: request.template,
            fields: request.fields,
            message:
              'Pending. End your turn now. The form appears BELOW the final answer. Do not claim the secret is saved.',
          })
        } catch (error) {
          throw new Error(lockedMessage(error))
        }
      },
    },
    {
      name: 'vault_describe',
      description:
        'Describe one Hybrid Vault secret by id: title, template, field labels, revision, timestamps. ' +
        'Never returns secret values.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Secret id from vault_list.' },
        },
        required: ['id'],
      },
      output: textOutput(),
      timeoutMs: 10000,
      isConcurrencySafe: () => true,
      execute: async (args) => {
        try {
          const publicEntry = store.describe(String(args?.id ?? ''))
          return json({ ok: true, entry: publicEntry })
        } catch (error) {
          throw new Error(lockedMessage(error))
        }
      },
    },
  ]
}
