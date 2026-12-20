// Read compatibility only. Writes must still validate the two current statuses.
module.exports = status => status === 'preparing' ? 'saved' : status;
