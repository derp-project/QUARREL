const PAGE_SIZE = 100;

/** The few GitHub API calls the workflow makes. */
export function createGithubClient({ apiUrl, repository, token }) {
  async function request(method, endpoint, body) {
    const response = await fetch(`${apiUrl}/repos/${repository}${endpoint}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        // Battles outlast an idle connection, and reusing one that GitHub has closed fails.
        Connection: 'close',
        'User-Agent': 'quarrel-postal',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: body && JSON.stringify(body)
    });
    if (!response.ok) throw new Error(`${method} ${endpoint} returned ${response.status}: ${await response.text()}`);
    return response.status === 204 ? null : response.json();
  }

  return {
    /** Every open issue, oldest first, without pull requests. */
    async listOpenIssues() {
      const issues = [];
      for (let page = 1; ; page += 1) {
        const batch = await request('GET', `/issues?state=open&sort=created&direction=asc&per_page=${PAGE_SIZE}&page=${page}`);
        issues.push(...batch.filter((issue) => !issue.pull_request));
        if (batch.length < PAGE_SIZE) return issues.sort((a, b) => a.number - b.number);
      }
    },
    comment: (issue, body) => request('POST', `/issues/${issue}/comments`, { body }),
    close: (issue, reason) => request('PATCH', `/issues/${issue}`, { state: 'closed', state_reason: reason }),
    startWorkflow: (file, ref) => request('POST', `/actions/workflows/${file}/dispatches`, { ref })
  };
}
