// Opens a GitHub issue from a workflow, at most once per title while it's open.
// Needs GITHUB_TOKEN (with issues: write) and GITHUB_REPOSITORY, which GitHub
// Actions provides. Without them (running locally) it prints the issue instead.

async function gh(path, opts = {}) {
    const res = await fetch('https://api.github.com' + path, {
        ...opts,
        headers: {
            Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'Content-Type': 'application/json',
            ...(opts.headers || {})
        }
    });
    if (!res.ok) throw new Error(`GitHub ${opts.method || 'GET'} ${path}: ${res.status} ${await res.text()}`);
    return res.json();
}

async function openIssueOnce(title, body) {
    const repo = process.env.GITHUB_REPOSITORY;
    if (!process.env.GITHUB_TOKEN || !repo) {
        console.log(`--- Would open issue: ${title}\n${body}\n---`);
        return { dryRun: true };
    }
    const open = await gh(`/repos/${repo}/issues?state=open&per_page=100`);
    const existing = open.find(i => i.title === title && !i.pull_request);
    if (existing) {
        console.log(`Issue already open: #${existing.number} ${title}`);
        return existing;
    }
    const issue = await gh(`/repos/${repo}/issues`, { method: 'POST', body: JSON.stringify({ title, body }) });
    console.log(`Opened issue #${issue.number}: ${title}`);
    return issue;
}

module.exports = { openIssueOnce };
