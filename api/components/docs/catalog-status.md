# /catalog_status

After the buyer app (BNP) checks an `/on_search`, it sends `/catalog_status` to the seller app (SNP). It says which items are approved (listed) and which are rejected, per channel. One `/catalog_status` is sent for each `/on_search`, including each incremental `/on_search`.

## What the call has

| Part | Meaning |
|---|---|
| `context` | `transaction_id` is that of the `/on_search` it answers, for example `T1`. `message_id` is new, because `/catalog_status` is a new call from the buyer app, not the callback of the `/on_search`. Only a request and its callback (`/search` and `/on_search`) share a `message_id`. |
| `message.catalog_status.state.descriptor.code` | `PROCESSED`: the buyer app has checked the whole `/on_search`. |
| `message.catalog_status.listings` | One entry for each approved item on one channel, with its `path`. Sent when at least one item is approved. An approved item goes live after the warehouse quality check. |
| `message.refs` | Optional. Links on the buyer app: one for the seller (`PROVIDER-LINK`) and one for each listed item and channel (`ITEM-LINK`). Each link has `id`, `code`, `path` and `uri`. Only in the call with `message`. |
| `errors` | Sent when something is rejected. Each error has `type`, `code`, `path` and `message`. |

Listed items go in `message`. Rejected items go in `errors`. One call can have both. When nothing is listed, the call has `errors` only.

## Rejections

| Level | `errors.type` | `path` points to | Example message | Code |
|---|---|---|---|---|
| Item | `ITEM-ERROR` | `message.catalog.bpp/providers[?(@.id=='P1')].items[?(@.id=='I2')]` | Lab test report is missing | `91032` |
| Seller | `PROVIDER-ERROR` | `message.catalog.bpp/providers[?(@.id=='P1')]` | Seller fulfillment rate is below the declared standard | `90001` |
| Whole catalog | `BPP-ERROR` | `message.catalog` | A mandatory field is missing for all providers | `92003` |

- `path` points to what failed, using ids and codes, not positions. For example `...items[?(@.id=='I2')].compliance_documents[?(@.code=='lab_test_certificate' && @.channel_id=='CH1')]`.
- If a required document is missing, `path` points to the `compliance_documents` of the item.
- One item can have more than one error.

All codes are in the [error code list](../error_codes/index.yaml). A rejection code has 5 digits: the first 2 give the level (`90` seller, `91` item, `92` whole catalog), the third gives the error type (`0` is a business error) and the last 2 are a sequence number. For example `91032` is an item error of the business type, number 32.

## How a seller fixes a rejection

1. The seller app sends a new `/on_search` in the same transaction, with only the changed items.
2. A new document with the same `channel_id` and `code` replaces the old one. For example an entry with `media` replaces one with `expected_by`.
3. The buyer app checks it and sends a new `/catalog_status`.

The examples follow one story. I1 is listed on CH1 and CH2, and I2 is rejected on CH1 because its lab test report is missing. The seller sends the corrected I2 in an incremental `/on_search`, and the next `/catalog_status` lists I2 on CH1.

## Paths in listings and links

The `path` of a listing and of an `ITEM-LINK` is the item and the channel, for example `message.catalog.bpp/providers[?(@.id=='P1')].items[?(@.id=='I1')].seller_prices[?(@.channel_id=='CH1')]`. The path of a `PROVIDER-LINK` is the seller.
