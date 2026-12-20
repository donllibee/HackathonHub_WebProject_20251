const normalizeRegistrationStatus = require('../utils/registrationStatus');
const Registration = require('../models/Registration');
const Hackathon = require('../models/Hackathon');

const hackathonFields = '_id title archived registrationDeadline startDate endDate registrationUrl';

// Calendar data for the signed-in user's tracked hackathons. Only the
// caller's own registrations are read; Admin has no bypass.
exports.get = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const registrations = await Registration.find({ userId: req.user._id })
    .select('_id hackathonId status')
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  const ids = [...new Set(registrations.map(item => String(item.hackathonId)))];
  const hackathons = ids.length
    ? await Hackathon.find({ _id: { $in: ids } }).select(hackathonFields).lean()
    : [];
  const byId = new Map(hackathons.map(hackathon => [String(hackathon._id), hackathon]));
  const items = registrations
    .filter(item => byId.has(String(item.hackathonId)))
    .map(item => ({
      registrationId: item._id,
      status: normalizeRegistrationStatus(item.status),
      hackathon: byId.get(String(item.hackathonId)),
    }))
    .sort((a, b) => new Date(a.hackathon.startDate) - new Date(b.hackathon.startDate)
      || String(a.hackathon._id).localeCompare(String(b.hackathon._id)));
  res.json({ data: items });
};
