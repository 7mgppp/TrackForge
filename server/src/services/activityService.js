import { Activity } from '../models/index.js';

export async function recordActivity({
  actor,
  project,
  issue = null,
  action,
  metadata = {},
}) {
  return Activity.create({
    actor,
    project,
    issue,
    action,
    metadata,
  });
}
