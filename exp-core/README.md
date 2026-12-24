## What is here

This branch holds only the schemas that the APIs already use. The message bodies are
placeholders, and each flow adds its own schemas and examples in a later branch.

| Schema | Used for |
|---|---|
| `Context` | Envelope of every call: domain, action, `country` (destination, ISO alpha-3), `city` ("*"), `core_version`, ids, `timestamp`, `ttl` |
| `Ack` | Acknowledgement (ACK or NACK) of every call |
| `Error` | The reason for a NACK |

## Design rules

The contract is a draft and will grow, so the schemas are written to accept change:

- **Objects stay open.** No schema sets `additionalProperties: false`. A participant on an older
  version still accepts a message that carries a field added later. New fields are added as
  optional, and a field becomes required only by the rule below.
- **Lists that can grow are plain strings.** A closed `enum` is used only for values the contract
  fixes (for example ACK and NACK). Values the contract says can grow, or marks as proposed or
  TBD (for example error types), are strings, and their allowed values are
  written in the description.
- **The version is in the message.** `context.core_version` tells the receiver which version
  of the contract the sender follows, so a change can be told apart from an older one.
- **A shared schema requires a field only if every API requires it, now and later.** `Context`
  requires the fields that all 10 APIs carry (not `bpp_id` and `bpp_uri`, which `/search` does
  not have). `Ack` requires `status`. `Error` requires `type` and `code`. The `error` object
  is itself optional in every API, sent only when there is an error.
- **Specific rules go in the API, not the shared schema.** A shared schema lists every
  field it can have; each API says which of them it requires. A change to one API does not
  change the others.

## APIs

| API | Sent by |
|---|---|
| `/search` | Buyer app |
| `/on_search` | Seller app |
| `/catalog_status` | Buyer app |
| `/init` | Buyer app |
| `/on_init` | Seller app |
| `/confirm` | Buyer app |
| `/on_confirm` | Seller app |
| `/update` | Buyer app |
| `/on_update` | Seller app |
| `/on_status` | Seller app |

Each API has a `context`, a `message` and, on the callbacks, an optional `error`. The message
bodies are placeholders for now.

## Flows

The flows will be added later.

## Not final

These values come from the draft contract and may change: the version of the specification (`TBD`),
the domain code `ONDC:EXP10` and `context.core_version` `1.2.5`.
