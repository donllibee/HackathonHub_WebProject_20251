const { fetchDevpostHackathons, mapDevpostHackathon } = require('../devpostSync');

module.exports = {
  name: 'devpost',
  async fetchCandidates(options = {}) {
    const rawItems = await fetchDevpostHackathons({
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs,
    });
    const items = [];
    for (const raw of rawItems) {
      const mapped = mapDevpostHackathon(raw);
      if (mapped) items.push(mapped);
    }
    return { fetched: rawItems.length, items, skipped: rawItems.length - items.length };
  },
};
