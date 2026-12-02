const repository = process.env.GITHUB_REPOSITORY;
const pullRequestNumber = process.env.PR_NUMBER;
const token = process.env.GITHUB_TOKEN;

if (!repository || !pullRequestNumber || !token) {
  throw new Error('GITHUB_REPOSITORY, PR_NUMBER and GITHUB_TOKEN are required.');
}

const response = await fetch(
  `https://api.github.com/repos/${repository}/issues/${pullRequestNumber}/comments?per_page=100`,
  {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  },
);
if (!response.ok) throw new Error(`Unable to read PR deployment comments: HTTP ${response.status}`);

const comments = await response.json();
const successfulDeployments = comments.filter((comment) =>
  comment.body?.includes('Cloudflare Pages') &&
  comment.body?.includes('Deploy successful!') &&
  comment.body?.includes('Preview URL:'),
);
const latest = successfulDeployments.at(-1);
if (!latest) throw new Error('No successful Cloudflare Pages preview comment is available yet.');

const match = latest.body.match(/Preview URL:<\\/strong><\\/td><td>\\s*<a href=['"]([^'"]+)['"]/i);
if (!match) throw new Error('The latest Cloudflare deployment comment did not contain a preview URL.');

process.stdout.write(match[1]);
