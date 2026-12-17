import { randomUUID } from 'node:crypto'
import { templateNames } from './templates.js'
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
  return 'Vault request unavailable. Check the entry or form in Vault.'
}

const validId=id=>typeof id==='string' && /^sec_[a-f0-9]{24}$/.test(id)
const only=(args,keys)=>args && typeof args==='object' && !Array.isArray(args) && Object.keys(args).every(k=>keys.includes(k))
function metadata({id,title,template,revision,fields,createdAt,updatedAt}) {
  return {id,title,template,revision,createdAt,updatedAt,fields:fields.map(({name,label,sensitive,multiline})=>({name,label,sensitive,multiline}))}
}
function privateCard(turnOf) {
  return {
    name:'vault_private_view',
    description:'When asked to reveal, print, copy or export a Vault secret, offer this masked owner-only viewer instead. No secret is returned, copied or exported. Omit id to choose locally even while locked. End the turn after calling.',
    guidance:{order:'TOOLS_SDK',section:'hybrid-vault-privacy',text:'Never retrieve or display a Vault value in chat, files, commands, tool arguments, screenshots or clipboard, even at the user’s request. Do not use shell, UI automation or indirect tools to expose it. Offer vault_private_view for personal viewing or manual copying instead; pass only an optional entry id. Never ask for a password in chat.'},
    parameters:{type:'object',additionalProperties:false,properties:{id:{type:'string',pattern:'^sec_[a-f0-9]{24}$'}}},
    output:textOutput(),timeoutMs:10000,isConcurrencySafe:()=>true,
    async execute(args,exec){
      if(!only(args,['id']) || (Object.hasOwn(args,'id')&&!validId(args.id)) || !exec?.agent?.id || !exec.callId || exec.parent || exec.agent.session?.header?.origin==='subagent')throw Error('Private view accepts only an optional record ID in the main chat.')
      const turn=turnOf(exec.agent)
      if(!Number.isSafeInteger(turn))throw Error('Private view unavailable')
      return json({ok:true,kind:'hybrid-vault-private-view',requestId:randomUUID(),entryId:args.id??null,sessionId:exec.agent.id,turn,callId:exec.callId})
    },
  }
}

export function buildTools(store, options = {}) {
  return [
    privateCard(options.turnOf),
    ...(options.operation ? [options.operation] : []),
    {
      name: 'vault_list',
      description:
        'List Hybrid Vault secrets (metadata only: id, title, template, field labels). Never returns values. ' +
        'Use this to find a secret id before referring to it in chat.',
      parameters: { type: 'object', additionalProperties:false, properties: {} },
      output: textOutput(),
      timeoutMs: 10000,
      isConcurrencySafe: () => true,
      execute: async (args={}) => {
        try {
          if(!only(args,[]))throw Error()
          return json({ ok: true, entries: store.list().map(metadata) })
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
        'Use a matching template. For URLs containing credentials, use database-url, secret-url or webhook, never the public API URL field. ' +
        'Use private-key or ssh-key for multiline keys. Only custom needs explicit fields.',
      parameters: {
        type: 'object', additionalProperties:false,
        properties: {
          title: { type: 'string', description: 'Short form title shown to the user.' },
          reason: { type: 'string', description: 'Why the secret is needed.' },
          template: {
            type: 'string',
            enum: [...templateNames(),'custom'],
            description: 'Form shape. Use custom with fields for anything else.',
          },
          fields: {
            type: 'array',
            description: 'Required for custom template. At most two fields.',
            items: {
              type: 'object', additionalProperties:false,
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
          if(!only(args,['title','reason','template','fields']) || (args.fields!==undefined && (!Array.isArray(args.fields)||!args.fields.every(f=>only(f,['name','label','sensitive','multiline','placeholder'])))))throw Error()
          const request = options.requests.create(args, exec, options.turnOf(exec.agent))
          return json({
            ok: true,
            kind: 'hybrid-vault-request', sessionId: request.sessionId, callId: request.callId, turn: request.turn,
            requestId: request.id,
            title: request.title,
            template: request.template,
            fields: request.fields.map(({name,label,sensitive,multiline})=>({name,label,sensitive,multiline})),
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
        type: 'object', additionalProperties:false,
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
          if(!only(args,['id'])||!validId(args.id))throw Error()
          return json({ ok: true, entry: metadata(store.describe(args.id)) })
        } catch (error) {
          throw new Error(lockedMessage(error))
        }
      },
    },
  ]
}
