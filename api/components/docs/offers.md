# Offers

The seller app (SNP) sends the offers of a seller in `/on_search`, in `providers.offers`. An offer is valid on one or more channels, and the seller bears the discount. All amounts of an offer are in INR.

The first `/on_search` can carry the offers with the catalogue. Later, to add or change offers, the seller app sends the seller id and its offers in an incremental `/on_search` in the same transaction.

## Fields of an offer

| Field | Meaning |
|---|---|
| `id` | Offer id, unique for the seller, for example `discp10`. |
| `descriptor.code` | Offer type: `discount`, `buyXgetY`, `freebie`, `slab` or `combo`. |
| `descriptor.images` | Optional. Banner image URLs. |
| `channel_ids` | Channels where the offer is valid, for example `CH1`. |
| `category_ids` | Optional. Sub-categories the offer applies to, for example `Handbags`. |
| `item_ids` | Optional. Items the offer applies to, for example `I1`. |
| `time` | Validity. `label` is `valid`, and `range` has the start and end date and time. |
| `tags[qualifier]` | The condition of the offer, as per offer type. |
| `tags[benefit]` | What the buyer gets, as per offer type. |
| `tags[meta]` | Settings of the offer. `additive` says whether the offer can be used together with other offers on the same order: `yes` can be combined, `no` must be used alone. There is no `auto` code, because the channel always applies the offer. |

## What to send for each offer type

All types also send `additive` (yes or no) in `meta`. The codes in the table are mandatory unless marked optional.

| Offer type | Qualifier (when it applies) | Benefit (what the buyer gets) | Example |
|---|---|---|---|
| `discount` | `min_value` (optional) | `value_type`, `value`, `value_cap` (optional) | 10% off for INR 1000 or more, up to INR 500 (`discp10`) |
| `buyXgetY` | `item_count`, `min_value` (optional) | `item_count`, `item_id` (optional), `item_value` | Buy 2 units of I1, get 1 more free (`buy2get3`) |
| `freebie` | `min_value` (optional) | `item_count`, `item_id` | 1 unit of I3 free when I1 purchases total INR 3000 or more (`freebie1`) |
| `slab` | `item_count`, `item_count_upper`, `min_value` (optional) | `value_type`, `value`, `value_cap` | 5% off for 3 to 5 units, up to INR 200 (`slab1`). 10% off for 6 or more units, up to INR 500 (`slab2`) |
| `combo` | `item_id` (the other item), `min_value` (optional) | `value_type`, `value`, `value_cap` | 15% off when I1 and I2 are bought together, up to INR 300 (`combo1`) |

About the codes:
- `value_type` is `percent` or `amount`.
- `value` is the discount, as a negative number, for example `-10.00`. `value_cap` is the maximum discount, also negative.
- `item_id` and `item_count` in the benefit give the extra item and the number of units. `item_value` is the price of the extra item, and `0.00` means free.
- `item_count_upper` is not sent if the slab has no upper limit.
- For a combo with more than one other item, send one `item_id` entry for each.
- `min_value`, `value` (when `value_type` is `amount`), `value_cap` and `item_value` are in INR.

## Rules

- **Where:** an item must match every list that is sent (`channel_ids`, `category_ids`, `item_ids`). Any one value in a list is enough.
- **Cart offer:** if `item_ids` and `category_ids` are not sent, the offer applies to all items of the seller in the cart, on these channels.
- **When:** the consumer order must be placed between `time.range.start` and `time.range.end`. To end an offer early, send the same offer id again with an earlier end time.
- **Price:** a percentage offer and `min_value` use the consumer price shown on the channel, without shipping.
- **Currency:** amounts are in INR. They are converted at `intent.fx_rate` from the latest `/search` before the order, and rounded to 2 decimals.
- **Who pays:** the seller bears the discount. All costs and the seller entitlement are worked out on the price after the offer. See [Cost heads](cost-heads.md).
- **Discount and freebie:** apply once per order, on the combined price of the matching items.
- **Slab and combo:** apply once per order. A slab counts the units of each item separately.
- **buyXgetY:** counts the units of each item separately and repeats for every X units. With buy 2, get 1 free, 4 paid units give 2 free units.
- **Free item:** it must be in the seller's catalogue for the same channel. For `buyXgetY`, if `item_id` is not sent, the free item is the same item.
- **Two offers:** if they cannot be combined (`additive` is `no`), only the one with the bigger benefit for the consumer applies. A free item is valued at its selling price on the channel.
