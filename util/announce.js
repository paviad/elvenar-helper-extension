// Announces a release once the Chrome Web Store has published it: publishes the draft GitHub
// release and posts the Discord announcement through the channel's webhook.
//
// Usage: npm run announce <version> [-- --dry-run]
//   --dry-run     only reads: says what it would do.
//   --no-discord  publish the GitHub release only.
//
// Exit codes: 0 done (or nothing left to do), 3 Chrome has not published the version yet,
// 1 anything else went wrong.
//
// Each step looks first: the GitHub release is published only while it is still a draft, and the
// Discord post is recorded in tmp/announced-v<version>.json so it is never posted twice.
//
// Reads the CHROME_* keys deploy-chrome.js uses from secrets/env.bat, and, for the post, the
// announcement channel's webhook URL from secrets/auto-announcement-discord-webhook.txt.
// The post is the part of tmp/discord-announcement-v<version>.txt above "apple change log".

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const NOT_YET = 3;
const DISCORD_LIMIT = 2000;
const GITHUB_POST_DELAY_SECONDS = 60;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const noDiscord = args.includes('--no-discord');
const version = args.find((a) => !a.startsWith('--'));
if (!version || !/^\d+\.\d+\.\d+(\.\d+)?$/.test(version)) {
  console.error('❌ Error: Missing or malformed version number.');
  console.error('Usage: npm run announce <version> [-- --dry-run]');
  process.exit(1);
}
const tag = `v${version}`;
const repoRoot = path.join(__dirname, '..');

// --- Secrets (read as the other deploy scripts do; never printed) ---

const envPath = path.join(__dirname, '../secrets/env.bat');
if (!fs.existsSync(envPath)) {
  console.error('❌ Error: env.bat not found at:', envPath);
  process.exit(1);
}
const secrets = {};
fs.readFileSync(envPath, 'utf8')
  .split(/\r?\n/)
  .forEach((line) => {
    const match = line.match(/^\s*set\s+([A-Z_0-9]+)=(.*)$/i);
    if (match) {
      let value = match[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      secrets[match[1]] = value;
    }
  });
const requiredKeys = [
  'CHROME_EXTENSION_ID',
  'CHROME_PUBLISHER_ID',
  'CHROME_CLIENT_ID',
  'CHROME_CLIENT_SECRET',
  'CHROME_REFRESH_TOKEN',
];
const missingKeys = requiredKeys.filter((k) => !secrets[k] || !secrets[k].trim());
if (missingKeys.length > 0) {
  console.error('❌ Error: Missing or blank keys in env.bat:', missingKeys.join(', '));
  process.exit(1);
}
const webhookPath = path.join(__dirname, '../secrets/auto-announcement-discord-webhook.txt');
const webhookUrl = fs.existsSync(webhookPath) ? fs.readFileSync(webhookPath, 'utf8').trim() : '';
const webhookProblem = () => {
  if (!webhookUrl) return 'secrets/auto-announcement-discord-webhook.txt is missing or blank.';
  if (!/^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\/\S+$/.test(webhookUrl)) {
    return 'secrets/auto-announcement-discord-webhook.txt does not hold a Discord webhook URL alone.';
  }
  return undefined;
};

// --- Announcement text ---

const announcementPath = path.join(__dirname, `../tmp/discord-announcement-v${version}.txt`);
if (!fs.existsSync(announcementPath)) {
  console.error('❌ Error: announcement not found:', announcementPath);
  process.exit(1);
}
const lines = fs.readFileSync(announcementPath, 'utf8').split(/\r?\n/);
const appleIndex = lines.findIndex((line) => line.trim().toLowerCase() === 'apple change log');
const post = (appleIndex < 0 ? lines : lines.slice(0, appleIndex)).join('\n').trim();
if (!post) {
  console.error(`❌ Error: nothing to post in ${announcementPath}`);
  process.exit(1);
}
if (post.length > DISCORD_LIMIT) {
  console.error(`❌ Error: the announcement is ${post.length} characters; Discord takes at most ${DISCORD_LIMIT}.`);
  process.exit(1);
}

const recordPath = path.join(__dirname, `../tmp/announced-v${version}.json`);
const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : {};

const would = (text) => console.log(`   (dry run) would ${text}`);

// --- Steps ---

/** The versions the Chrome Web Store lists in a revision status, whatever its exact shape. */
const crxVersions = (revision) =>
  (revision?.distributionChannels || []).map((channel) => channel.crxVersion).filter(Boolean);

const checkChrome = async () => {
  console.log('\n[1/3] Chrome Web Store');
  const { default: chromeWebstoreUpload } = await import('chrome-webstore-upload');
  const store = chromeWebstoreUpload({
    extensionId: secrets.CHROME_EXTENSION_ID,
    publisherId: secrets.CHROME_PUBLISHER_ID,
    clientId: secrets.CHROME_CLIENT_ID,
    clientSecret: secrets.CHROME_CLIENT_SECRET,
    refreshToken: secrets.CHROME_REFRESH_TOKEN,
  });
  const status = await store.get();
  const published = status.publishedItemRevisionStatus;
  const submitted = status.submittedItemRevisionStatus;
  const publishedVersions = crxVersions(published);
  console.log(`   Published: ${publishedVersions.join(', ') || 'none'} (${published?.state || 'no state'})`);
  if (submitted) {
    console.log(`   Submitted: ${crxVersions(submitted).join(', ') || '?'} (${submitted.state || 'no state'})`);
  }
  if (status.takenDown) {
    throw new Error('The Chrome Web Store reports the item as taken down.');
  }
  if (!publishedVersions.includes(version)) {
    return false;
  }
  console.log(`   ✅ ${version} is live.`);
  return true;
};

const publishGithubRelease = () => {
  console.log('\n[2/3] GitHub release');
  const view = JSON.parse(
    execFileSync('gh', ['release', 'view', tag, '--json', 'isDraft,url'], { encoding: 'utf8', cwd: repoRoot }),
  );
  if (!view.isDraft) {
    return console.log(`   ✅ Already published: ${view.url}`);
  }
  if (dryRun) return would(`publish the draft ${tag}`);
  execFileSync('gh', ['release', 'edit', tag, '--draft=false'], { stdio: 'inherit', cwd: repoRoot });
  const after = JSON.parse(
    execFileSync('gh', ['release', 'view', tag, '--json', 'isDraft,url'], { encoding: 'utf8', cwd: repoRoot }),
  );
  if (after.isDraft) throw new Error(`${tag} is still a draft after publishing it.`);
  console.log(`   ✅ Published: ${after.url}`);
  return true;
};

const postDiscord = async () => {
  console.log('\n[3/3] Discord');
  if (record.discordMessageId) {
    return console.log(`   ✅ Already posted (message ${record.discordMessageId}).`);
  }
  console.log(post.replace(/^/gm, '   | '));
  const problem = webhookProblem();
  if (dryRun) {
    if (problem) console.log(`   ⚠️ ${problem} A real run would stop here.`);
    return would('post this to the announcement channel');
  }
  if (problem) throw new Error(problem);
  const res = await fetch(`${webhookUrl}?wait=true`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // No pings, whatever the text happens to contain.
    body: JSON.stringify({ content: post, allowed_mentions: { parse: [] } }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Discord refused the post: HTTP ${res.status} ${text.slice(0, 300)}`);
  const message = JSON.parse(text);
  record.discordMessageId = message.id;
  record.postedAt = new Date().toISOString();
  fs.writeFileSync(recordPath, JSON.stringify(record, null, 2));
  console.log(`   ✅ Posted (message ${message.id}).`);
};

(async () => {
  console.log('\n==========================================');
  console.log(`    Announce ${version}${dryRun ? ' (dry run)' : ''}`);
  console.log('==========================================');
  try {
    if (!(await checkChrome())) {
      console.log(`\n⏳ Chrome has not published ${version} yet. Nothing else was done.`);
      process.exit(NOT_YET);
    }
    const justPublished = publishGithubRelease() === true;
    if (noDiscord) {
      console.log('\n[3/3] Discord\n   Skipped (--no-discord).');
    } else {
      if (justPublished && !record.discordMessageId) {
        // GitHub's own webhook posts the release to the same channel a few seconds after it is
        // published; let that land first, so the announcement follows it.
        console.log(`\n   Waiting ${GITHUB_POST_DELAY_SECONDS} s for GitHub's release post to reach Discord first...`);
        await new Promise((resolve) => setTimeout(resolve, GITHUB_POST_DELAY_SECONDS * 1000));
      }
      await postDiscord();
    }
    console.log(dryRun ? '\n✅ Dry run complete; nothing was changed.' : `\n✅ [SUCCESS] ${version} is announced.`);
  } catch (err) {
    console.error(`\n❌ [FAIL] ${err.message}`);
    process.exit(1);
  }
})();
