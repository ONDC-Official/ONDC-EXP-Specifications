// "flows-consistency": the calls of each flow fit together.
// - one transaction, country, buyer app and seller app; calls in time order
// - the /on_search answering a /search has its message_id; an incremental one has a new id
// - channels, items and categories exist in the /search and the catalogue sent so far
// - /catalog_status comes after an /on_search, has a new message_id and its paths point to the catalogue

// Seller, item and channel ids from a path like ...providers[?(@.id=='P1')].items[?(@.id=='I1')]...
function parsePath(path) {
  const text = String(path || "");
  const provider = text.match(/providers\[\?\(@\.id=='([^']+)'\)\]/);
  const item = text.match(/items\[\?\(@\.id=='([^']+)'\)\]/);
  const channel = text.match(/channel_id=='([^']+)'/);
  return { provider: provider?.[1], item: item?.[1], channel: channel?.[1] };
}

function checkFlow(flow, errors) {
  const name = flow.summary || "flow";
  const steps = flow.steps || [];
  let first = null; // context of the first step
  let lastTime = null;
  let sellerApp = null; // bpp_id of the first call that has one
  let searchChannels = null; // channel ids of the latest /search
  let searchMessageId = null; // message_id of a /search not yet answered
  const onSearchIds = new Set();
  const usedIds = new Set(); // message_ids of the calls so far
  const catalog = {}; // seller id -> { items: { item id -> { channels:Set, category } } }

  steps.forEach((step, index) => {
    const data = step.example?.value;
    const where = `${name}, step ${index + 1} (${step.api})`;
    const context = data?.context;
    if (!context) return errors.push(`${where}: example has no context`);

    if (context.action !== step.api) errors.push(`${where}: context.action is ${context.action}`);
    if (!first) first = context;
    for (const key of ["transaction_id", "country", "bap_id"]) {
      if (context[key] !== first[key]) errors.push(`${where}: context.${key} ${context[key]} differs from the first call (${first[key]})`);
    }
    if (context.bpp_id) {
      sellerApp = sellerApp || context.bpp_id; // /search is a broadcast and has no bpp_id
      if (context.bpp_id !== sellerApp) errors.push(`${where}: context.bpp_id ${context.bpp_id} differs from the earlier calls (${sellerApp})`);
    }
    const time = Date.parse(context.timestamp);
    if (Number.isNaN(time)) errors.push(`${where}: context.timestamp is not a date`);
    else if (lastTime !== null && time < lastTime) errors.push(`${where}: context.timestamp is earlier than the step before`);
    if (!Number.isNaN(time)) lastTime = time;

    if (step.api === "search") {
      searchChannels = new Set((data.message?.intent?.export_channels || []).map((channel) => channel.id));
      searchMessageId = context.message_id;
    }

    if (step.api === "on_search") {
      if (!searchChannels) return errors.push(`${where}: no /search before this /on_search`);
      if (searchMessageId) {
        if (context.message_id !== searchMessageId) {
          errors.push(`${where}: the /on_search that answers the /search must have its message_id (${searchMessageId})`);
        }
        searchMessageId = null;
      } else if (usedIds.has(context.message_id)) {
        errors.push(`${where}: an incremental /on_search needs a new message_id, ${context.message_id} is already used`);
      }
      onSearchIds.add(context.message_id);

      for (const provider of data.message?.catalog?.["bpp/providers"] || []) {
        const seller = (catalog[provider.id] = catalog[provider.id] || { items: {} });
        for (const item of provider.items || []) {
          const channels = new Set();
          for (const price of item.seller_prices || []) {
            if (!searchChannels.has(price.channel_id)) {
              errors.push(`${where}: item ${item.id} seller_prices channel ${price.channel_id} is not a channel of the /search`);
            }
            channels.add(price.channel_id);
          }
          for (const document of item.compliance_documents || []) {
            if (!searchChannels.has(document.channel_id)) {
              errors.push(`${where}: item ${item.id} compliance document ${document.code} channel ${document.channel_id} is not a channel of the /search`);
            }
          }
          seller.items[item.id] = { channels, category: item.category_id };
        }
        for (const offer of provider.offers || []) {
          for (const channel of offer.channel_ids || []) {
            if (!searchChannels.has(channel)) errors.push(`${where}: offer ${offer.id} channel ${channel} is not a channel of the /search`);
          }
          for (const itemId of offer.item_ids || []) {
            if (!seller.items[itemId]) errors.push(`${where}: offer ${offer.id} item ${itemId} is not in the catalogue sent so far`);
          }
          const categories = new Set(Object.values(seller.items).map((item) => item.category));
          for (const category of offer.category_ids || []) {
            if (!categories.has(category)) errors.push(`${where}: offer ${offer.id} category ${category} has no item in the catalogue sent so far`);
          }
          const benefit = (offer.tags || []).find((tag) => tag.code === "benefit");
          const freeItem = (benefit?.list || []).find((entry) => entry.code === "item_id")?.value;
          if (freeItem && !seller.items[freeItem]) errors.push(`${where}: offer ${offer.id} benefit item ${freeItem} is not in the catalogue sent so far`);
        }
      }
    }

    if (step.api === "catalog_status") {
      // Not a callback, so it has its own message_id (only a request and its callback share one).
      if (!onSearchIds.size) errors.push(`${where}: no /on_search before this /catalog_status`);
      if (usedIds.has(context.message_id)) {
        errors.push(`${where}: /catalog_status needs a new message_id, ${context.message_id} is already used`);
      }
      // The path must point to a seller, item and channel sent so far.
      const checkPath = (path, label, needItem) => {
        const target = parsePath(path);
        const seller = catalog[target.provider];
        if (!seller) return errors.push(`${where}: ${label} ${path} is not a seller of the catalogue`);
        if (!needItem && !target.item) return;
        const item = seller.items[target.item];
        if (!item) return errors.push(`${where}: ${label} ${path} is not an item of the catalogue`);
        if (target.channel && !item.channels.has(target.channel)) {
          errors.push(`${where}: ${label} ${path} - the item has no seller price on ${target.channel}`);
        }
      };
      const status = data.message?.catalog_status || {};
      for (const listing of status.listings || []) checkPath(listing.path, "listing", true);
      for (const ref of data.message?.refs || []) checkPath(ref.path, `${ref.code} link`, ref.code === "ITEM-LINK");
      for (const error of data.errors || []) {
        if (error.type === "ITEM-ERROR") checkPath(error.path, "ITEM-ERROR", true);
        if (error.type === "PROVIDER-ERROR") checkPath(error.path, "PROVIDER-ERROR", false);
      }
    }
    usedIds.add(context.message_id);
  });
}

module.exports = function run({ spec }) {
  const errors = [];
  const flows = Array.isArray(spec.flows) ? spec.flows : Object.values(spec.flows || {});
  for (const flow of flows) checkFlow(flow, errors);
  return errors;
};
