## What is here

This branch holds the schemas that the APIs use. The `/search`, `/on_search` and `/catalog_status`
bodies are written. The other message bodies are placeholders, and the schemas of the other APIs are added
in a later branch.

| Schema | Used for |
|---|---|
| `Context` | Envelope of every call: domain, action, `country` (destination, ISO alpha-3), `city` ("*"), `core_version`, ids, `timestamp`, `ttl` |
| `Ack` | Acknowledgement (ACK or NACK) of every call |
| `Error` | The reason for a NACK, and a rejection in `/catalog_status` |
| `Address`, `Location` | A postal address, and a place with an id, a position and an address (the warehouse of the exporter of record (EoR), a seller location) |
| `Descriptor`, `Media`, `Tag` | Name and details of a seller app, seller or item; a file with its format and link; a named list of code and value pairs |
| `ExportChannel`, `CostHead` | One overseas marketplace of a destination country, and one of its costs (`/search`) |
| `Provider`, `Item`, `Offer` | A seller with its stock locations, one of its products with the INR price per channel and compliance documents, and an offer of the seller (`/on_search`) |

## Design rules

The specification will grow, so the schemas are written to accept change:

- **Objects stay open.** No schema sets `additionalProperties: false`. A participant on an older
  version still accepts a message that carries a field added later. New fields are added as
  optional, and a field becomes required only by the rule below.
- **Business codes are plain strings.** A schema `enum` is used only for fixed protocol values
  (ACK and NACK, the API action, the finder fee type and the `/catalog_status` error type).
  Business codes (cost heads, offer types, media types, labels, link codes) are strings. Their
  allowed values are in the description and in the enum file (`api/components/enum`).
- **The version is in the message.** `context.core_version` tells the receiver which version
  of the specification the sender follows, so a change can be told apart from an older one.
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

Each API has a `context`, a `message` and, on the callbacks, an optional `error`. The `/search`,
`/on_search` and `/catalog_status` bodies are written; the other bodies are placeholders for now.

## Flows

The flows for `/search`, `/on_search` and `/catalog_status` are in `api/components/flows`. Stock
movement and order flows will be added later.

## Version and domain

The domain code is `ONDC:EXP10`. The version `1.2.5` is both the version of the specification and
`context.core_version`.
