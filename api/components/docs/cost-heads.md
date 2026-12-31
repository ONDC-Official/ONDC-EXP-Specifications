# Cost heads

The buyer app (BNP) sends the costs of each channel in `/search`, in `intent.export_channels[].cost_heads`. The seller can then see every cost before it sells. DGFT (Directorate General of Foreign Trade) requires the seller to know every cost and the final selling price in the destination country before selling.

Terms used on this page:

| Term | Meaning |
|---|---|
| Channel | One overseas marketplace in the destination country |
| Consumer price | The price the shopper sees on the channel, including consumer tax where it is charged at checkout |
| EoR | Exporter of record |
| DDP | Delivered Duty Paid |
| IOSS marketplace | An EU marketplace that collects the consumer tax at checkout |
| Threshold | The import value limit of the destination country, sent in the channel `threshold` field |
| Seller entitlement | What is left for the seller after all the heads, in the destination currency |

All numbers in the examples are dummy numbers. They are not a quote and not a rate card. The rules are what matters: which heads are a fixed amount and which a percentage, what each percentage is taken on, the thresholds and the order of the heads.

## Fields

Each cost head object holds one rate. Send one `freight` object and one `export_packing_labels` object for each weight band. Where a rate differs by category, send one object for each category group, with its categories in `export_category_ids`.

| Field | Rule |
|---|---|
| `code` | Always sent. One of the codes in the table below. |
| `cost_type`, `cost_value` | Sent together or not at all. With `percentage`, `20.00` means 20%. With `value`, `9.50` is a fixed amount. |
| `price_includes_tax` | Required when `code` is `consumer_tax`. `Y`: the consumer price already includes the tax. `N`: the tax is added on top. |
| `weight_band` | Required when `code` is `freight` or `export_packing_labels`. `0.5` means a parcel up to 0.5 kg. |
| `volumetric_divisor` | Optional, `freight` only. Length x breadth x height of the parcel in cm, divided by this number (for example 5000), gives the size weight. The higher of the actual weight and the size weight decides the weight band. |
| `min_value` | Optional, `eor_fee` only. Minimum fee per order, in the channel currency. It applies when the percentage amount is lower. |
| `export_category_ids` | Optional. Categories the cost applies to. Not sent = all categories. |

Currency: amounts are in the channel currency (`intent.currency`). The two warehouse heads, `pick_pack_handover` and `export_packing_labels`, are in INR and are converted to the channel currency at `intent.fx_rate`.

## The codes

The order number is the order of application (see below). "Up to" means the consignment value is at or below the channel `threshold`. "Above" means it is over the threshold.

| Order | Code | When it applies | Basis | Percentage of |
|---|---|---|---|---|
| 1 | `consumer_tax` | UK up to GBP 135 on a marketplace. EU up to EUR 150 on an IOSS marketplace | Percentage | Consumer price |
| 2 | `marketplace_commission` | Always | Percentage | Consumer price |
| 3 | `freight` | Always | Fixed per parcel, by weight band and lane, including fuel | - |
| 4 | `ddp_handling_fee` | UK only above GBP 135. EU and Oman on every order | Fixed per parcel, by lane | - |
| 5 | `customs_duty` | UK only above GBP 135. Oman only above OMR 100. EU on every order | A percentage above the threshold. In the EU, up to EUR 150, a fixed amount per tariff line (for example EUR 3) | Customs value |
| 6 | `statutory_handling_fee` | EU on every order, from 1 Nov 2026 | Fixed per tariff line (for example EUR 2) | - |
| 7 | `statutory_handling_fee_tax` | EU on every order, from 1 Nov 2026 | Fixed per tariff line, the tax on the statutory handling fee where chargeable (for example EUR 0.38, 19% of EUR 2) | - |
| 8 | `import_tax` | EU non-IOSS or above EUR 150. Oman always | Percentage | Customs value + freight + duty + fees |
| 9 | `eor_fee` | Always | Percentage by category, with a minimum per order | Price without tax |
| 10 | `pick_pack_handover` | Always | Fixed per parcel, in INR. There is one packing route | - |
| 11 | `export_packing_labels` | Always | Fixed per parcel, in INR, by weight band | - |

The "When it applies" rules are for information and are not sent. The buyer app sends the rate of every head of the channel in `cost_heads`. For example, the UK `customs_duty` rate is sent, but duty is charged only on consignments above GBP 135. The `threshold` is not a cost head, so it is a field of the channel.

Commercial rates (freight, fees) change only after at least 7 days' notice. Statutory rates (tax, duty) apply from the date set by law. The buyer app sends `/search` again whenever the terms, channels or rates change.

## Order of application

1. Start from the consumer price (the listing price)
2. Take off the consumer tax, only if `price_includes_tax` is `Y`: consumer tax = consumer price x rate / (100 + rate). The heads below that are a percentage of the price work on the price without tax, except `marketplace_commission`, which is taken on the consumer price
3. `marketplace_commission`
4. Heads per parcel: `freight`, `ddp_handling_fee`
5. Statutory duty and fees: `customs_duty`, `statutory_handling_fee`, `statutory_handling_fee_tax`, `import_tax`
6. `eor_fee`
7. Warehouse heads: `pick_pack_handover`, `export_packing_labels`
8. What is left is the seller entitlement, in the destination currency (see the formula below)
9. The seller entitlement is paid in INR: seller entitlement x FX rate, at the executed FX rate

```
seller entitlement = price without tax - marketplace_commission - freight - ddp_handling_fee - customs_duty
                     - statutory_handling_fee - statutory_handling_fee_tax - import_tax - eor_fee - pick_pack_handover - export_packing_labels
```

A head that does not apply to the order counts as 0. For example, `import_tax` is 0 in the worked examples below: they are a UK order and an EU order on an IOSS marketplace up to EUR 150. The two warehouse heads are converted from INR at `intent.fx_rate`. If `price_includes_tax` is `N`, the price without tax is the consumer price.

Rounding: the heads are worked out without rounding. Only the result is rounded, to 2 decimals: the seller entitlement in the destination currency, and the seller entitlement in INR (the unrounded entitlement x FX rate).

The heads in `cost_heads` are applied in this order. If the order had an offer, the consumer price here is the price after the offer, that is `final_sold_value` in `/confirm`. The first mile to the warehouse and lab tests are paid by the seller and are not deducted.

## Worked examples

In the examples below, FX is 110.00 INR per GBP and 100.00 INR per EUR. The lines are shown to 2 decimals, but the entitlement is worked out from the unrounded amounts (see Rounding above), so the lines shown may not add up exactly.

### Example 1: UK, CH1, worked forward from the consumer price

One cotton canvas tote bag (0.45 kg), on a UK marketplace that collects the consumer tax at checkout, for a consignment at or below GBP 135. The rates are those of the UK `/search` example with cost heads.

| Line | GBP | How it is worked out |
|---|---|---|
| Consumer price including 20% tax | 35.00 | Listing price |
| `consumer_tax` 20% | 5.83 | 35.00 x 20 / 120. The marketplace collects it |
| Price without tax | 29.17 | 35.00 - 5.83. The base for the percentage heads |
| `marketplace_commission` 15% | 5.25 | 15% of 35.00 |
| `freight`, up to 0.5 kg | 9.50 | Fixed per parcel |
| `ddp_handling_fee` | 0.00 | Charged in the UK only above GBP 135 |
| `customs_duty` | 0.00 | Charged in the UK only above GBP 135 |
| `eor_fee` 10% | 2.92 | 10% of 29.17 |
| `pick_pack_handover` | 0.18 | INR 20.00 / 110.00 |
| `export_packing_labels` | 0.18 | INR 20.00 / 110.00 |
| **Seller entitlement** | **11.14** | 29.1667 - 5.25 - 9.50 - 0.00 - 0.00 - 2.9167 - 0.1818 - 0.1818 = 11.1364, rounded |
| Seller entitlement in INR | 1225.00 | 11.1364 x 110.00 = 1225.00 |

The INR 1225.00 is the `seller_prices` value of item I1 on channel CH1 in the `/on_search` example. It is paid at the executed FX rate.

### Example 2: UK, CH2, worked back from what the seller wants

This example finds the price on CH2 that gives the same INR 1225.00 as on CH1. (The `/on_search` example asks INR 1320.00 on CH2.) CH2 has a 12% commission and freight of GBP 8.00. The other rates are as in Example 1. Worked back with the formula in [The other direction](#the-other-direction-for-information), the consumer price including tax is GBP 30.9524, rounded up to **GBP 30.96**.

Check, worked forward from GBP 30.96:

| Line | GBP | How it is worked out |
|---|---|---|
| `consumer_tax` 20% | 5.16 | 30.96 x 20 / 120 |
| `marketplace_commission` 12% | 3.72 | 12% of 30.96 = 3.7152 |
| `freight` | 8.00 | Fixed per parcel |
| `eor_fee` 10% | 2.58 | 10% of 25.80 |
| `pick_pack_handover` and `export_packing_labels` | 0.36 | INR 40.00 / 110.00 = 0.3636 |
| **Seller entitlement** | **11.14** | 30.96 - 5.16 - 3.7152 - 8.00 - 2.58 - 0.3636 = 11.1412, rounded |
| Seller entitlement in INR | 1225.53 | 11.1412 x 110.00. At least the INR 1225.00 the seller wants |

### Example 3: Germany (EU, IOSS marketplace), worked forward

The rates are those of the Germany `/search` example with cost heads.

| Line | EUR | How it is worked out |
|---|---|---|
| Consumer price including 19% tax | 45.00 | Listing price |
| `consumer_tax` 19% | 7.18 | 45.00 x 19 / 119. The IOSS marketplace collects it |
| Price without tax | 37.82 | 45.00 - 7.18 |
| `marketplace_commission` 15% | 6.75 | 15% of 45.00 |
| `freight`, up to 0.5 kg | 11.00 | Fixed per parcel |
| `ddp_handling_fee` | 1.50 | Fixed per parcel |
| `customs_duty` | 3.00 | EUR 3 per tariff line, 1 line |
| `statutory_handling_fee` | 2.00 | EUR 2 per tariff line, from 1 Nov 2026 |
| `statutory_handling_fee_tax` | 0.38 | 19% of 2.00 |
| `eor_fee` 10% | 3.78 | 10% of 37.82 |
| `pick_pack_handover` | 0.20 | INR 20.00 / 100.00 |
| `export_packing_labels` | 0.20 | INR 20.00 / 100.00 |
| **Seller entitlement** | **9.00** | 37.8151 - 6.75 - 11.00 - 1.50 - 3.00 - 2.00 - 0.38 - 3.7815 - 0.20 - 0.20 = 9.0036, rounded |
| Seller entitlement in INR | 900.36 | 9.0036 x 100.00 |

## The other direction (for information)

The same heads can be worked back from the seller entitlement to the consumer price. The formula below is for `price_includes_tax` `Y` and no percentage duty (a consignment up to the threshold). If `price_includes_tax` is `N`, the listed price is the price without tax. The consumer price and the seller entitlement are not cost heads, and this calculation is not sent in any API.

| Term | Formula | Example 2 (GBP) |
|---|---|---|
| Seller entitlement | INR the seller wants / `fx_rate` | 1225.00 / 110.00 = 11.1364 |
| Fixed heads | `freight` + `ddp_handling_fee` + `customs_duty` + statutory fees + (`pick_pack_handover` + `export_packing_labels`, in INR) / `fx_rate` | 8.00 + 40.00 / 110.00 = 8.3636 |
| Share left | 1 - commission rate x (1 + tax rate) - `eor_fee` rate | 1 - 0.12 x 1.20 - 0.10 = 0.756 |
| Price without tax | (seller entitlement + fixed heads) / share left | (11.1364 + 8.3636) / 0.756 = 25.7937 |
| **Consumer price** | price without tax x (1 + tax rate), rounded up to 2 decimals | **25.7937 x 1.20 = 30.9524, rounded up to 30.96** |

The consumer price is rounded up, so that the seller entitlement is at least what the seller wants. At 30.95, the entitlement would be INR 1224.84.

The commission is taken on the price with tax, and the EoR fee on the price without tax, which is why the formula has the factor (1 + tax rate) for the commission only.

## Offers

Offers are not cost heads. The seller bears the discount of an offer, and the cost heads are worked out on the price after the offer. See [Offers](offers.md).
