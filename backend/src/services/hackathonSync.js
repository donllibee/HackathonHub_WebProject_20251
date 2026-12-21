const { SOURCES } = require('./sources');
const {
  SYNC_INTERVAL_MS, DEDUPE_WINDOW_MS, isSimilarRecord, syncSource, syncAllSources, startHackathonSyncScheduler,
} = require('./sourceSync');

function syncAllHackathons(options = {}) {
  return syncAllSources({ ...options, sources: options.sources || SOURCES });
}

function startHackathonSyncSchedulerDefault(options = {}) {
  const logger = options.logger || console;
  return startHackathonSyncScheduler({
    ...options,
    logger,
    run: options.run || (() => syncAllHackathons({ logger })),
  });
}

module.exports = {
  SOURCES, SYNC_INTERVAL_MS, DEDUPE_WINDOW_MS, isSimilarRecord, syncSource, syncAllSources,
  syncAllHackathons, startHackathonSyncScheduler: startHackathonSyncSchedulerDefault,
};
