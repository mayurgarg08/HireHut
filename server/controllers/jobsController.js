import { getPostedContent } from "../services/postedContent.js";
import { jobSources, toJob } from "../services/sources/openings.js";
import { collect, dedupe, visitorOf } from "../services/sources/cache.js";

// GET /api/jobs: HireHut posts first, then real openings from every configured source
export const getJobs = async (req, res) => {
  const [posted, openings] = await Promise.all([getPostedContent("job"), collect(jobSources(visitorOf(req)))]);

  const external = dedupe(openings, (o) => `${o.title} ${o.company}`)
    .sort((a, b) => b.postedAt - a.postedAt)
    .map(toJob);

  res.json({ count: posted.length + external.length, data: [...posted, ...external] });
};
