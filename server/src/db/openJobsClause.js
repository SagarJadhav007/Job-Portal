/** SQL fragment: open jobs visible on the candidate job board */
export const OPEN_JOBS_VISIBLE_TO_CANDIDATES_CLAUSE = `
  j.status = 'open'
  AND NOT EXISTS (
    SELECT 1 FROM applications a
    WHERE a.job_id = j.id AND a.status = 'accepted'
  )
`;
