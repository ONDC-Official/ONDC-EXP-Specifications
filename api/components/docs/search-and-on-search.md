# /search and /on_search

## /search

- One `/search` is sent per destination country. The country is in `context.country` and every channel in `export_channels` is for that country. A German (EU, IOSS) marketplace is sent in its own `/search`, with its own `message_id` and `context.country` `DEU`.
- `intent.type` is always `TERMS_AND_COSTS`.
- The buyer app can ask for certain categories: `export_category_ids` (one top-level category) and `category_ids` (sub-categories). Not sent = all.
- The address of the EoR (exporter of record) warehouse, where the stock goes, is in `intent.fulfillments[].end.location`. `/init` then sends the warehouse id only.
- `intent.export_channels` has one entry for each overseas marketplace in the destination country, with its `id` (for example `CH1`), `name`, optional `description`, `threshold` (the import value limit, not sent if there is none) and optional `cost_heads`.
- All channels in one `/search` use `intent.currency` (the currency the consumer pays in) and `intent.fx_rate` (INR value of one unit of that currency). The rate is only a guide; the rate at payment time is used.
- `intent.payment` has the buyer app finder fee: `buyer_app_finder_fee_type` (`percent` or `amount`) and `buyer_app_finder_fee_amount`.
- Export terms are in the `bap_terms` tag. `static_terms` is the link to the terms the seller accepted earlier (empty the first time). `static_terms_new` is the link to the new terms and `effective_date` is the date they apply from. Each seller accepts the new terms, and the seller app sends only those sellers in `/on_search`.
- The cost heads of a channel are optional. See [Cost heads](cost-heads.md).
- The buyer app sends `/search` again whenever the terms, channels or rates change.

## /on_search

- The `/on_search` that answers a `/search` has the same `transaction_id` and `message_id`. Only a request and its callback share a `message_id`.
- The seller app sends only sellers who accepted the export terms. Its own terms are in the `bpp_terms` tag.
- The first `/on_search` of a seller sends the whole seller: descriptor, `creds`, `locations` and `items`.
- Each item has an 8-digit ITC-HS (Harmonised System) code in `descriptor.code` (format `4:<code>`), a name and images. `media` (images, 360 images, videos and 3D models) is optional.
- `seller_prices` is the INR price the seller wants per unit on each channel, before export costs. It is not the price the shopper pays. The item can be selected only on these channels.
- `compliance_documents` are sent per item, one entry for each channel and document code. The file is in `media`. If the document is not ready, `expected_by` is sent instead. The list of required documents is published separately. There is no separate compliance request. `valid_to` (optional) is the date until which the document is valid. A document whose `valid_to` is before the message date is rejected with `91033`.
- `offers` (optional) has the offers of the seller. See [Offers](offers.md).
- The `attr` tag has the packed weight and size (`weight`, `length`, `breadth`, `height`) and the attributes of the category.

### Incremental /on_search

Later changes are sent in the same transaction with a new `message_id`. Items that did not change are not sent.

| Change | What to send |
|---|---|
| New item | The full item record |
| Changed item (price or document) | The full record of that item only |
| New seller | The full seller record with its items |
| Seller stopped | The seller id and `time` with label `disable`, no items |
| Seller restarted | The seller id and `time` with label `enable` |
| New or changed offers | The seller id and its `offers`. See [Offers](offers.md) |

### ACK and NACK of an /on_search

The buyer app replies to each `/on_search` with `ACK` (received) or `NACK` (could not be processed). After a `NACK`, no `/catalog_status` is sent for that message.

| `NACK` code | When | `error.message` |
|---|---|---|
| `20003` | An update is for a seller the buyer app does not have | The seller ids |
| `20000` | Any other error | A text message |

All codes are in the [error code list](../error_codes/index.yaml).

Example: the reply to an incremental `/on_search` (message `M15`) for the unknown seller P9.

```json
{
  "context": {
    "domain": "ONDC:EXP10",
    "action": "on_search",
    "country": "GBR",
    "city": "*",
    "core_version": "1.2.5",
    "bap_id": "bnp.example.com",
    "bap_uri": "https://bnp.example.com/ondc",
    "bpp_id": "snp.example.com",
    "bpp_uri": "https://snp.example.com/ondc",
    "transaction_id": "T1",
    "message_id": "M15",
    "timestamp": "2026-12-16T09:00:01.000Z"
  },
  "message": {
    "ack": {
      "status": "NACK"
    }
  },
  "error": {
    "type": "DOMAIN-ERROR",
    "code": "20003",
    "message": "[{provider_id:P9}]"
  }
}
```

## What happens next

The buyer app checks each `/on_search` and answers with `/catalog_status`: see [/catalog_status](catalog-status.md).
