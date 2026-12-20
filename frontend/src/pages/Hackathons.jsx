import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Filters from '../features/hackathons/Filters.jsx';
import HackathonCard from '../features/hackathons/HackathonCard.jsx';
import ListResults from '../features/hackathons/ListResults.jsx';
import useHackathons from '../features/hackathons/useHackathons.js';
export default function Hackathons() {
  const [query] = useSearchParams();
  const [revision, setRevision] = useState(0);
  const state = useHackathons(query, false, revision);
  return <section><p className="mb-3 text-sm font-semibold text-hh-deep">Connect. Build. Achieve.</p><h1 className="text-3xl font-bold">Khám phá Hackathon</h1><p className="mt-2 text-slate-600">Tìm cuộc thi phù hợp với chủ đề và lịch của bạn.</p><Filters />
    <ListResults state={state} retry={() => setRevision(value => value + 1)}><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{state.data?.items.map(item => <HackathonCard key={item._id} item={item} />)}</div></ListResults>
  </section>;
}
