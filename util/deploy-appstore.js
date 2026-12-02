// Takes a macOS build that is already uploaded to App Store Connect through to "Waiting for
// Review": waits for Apple to finish processing it, answers the export-compliance question,
// creates the macOS App Store version, fills in What's New, attaches the build and submits the
// version for review.
//
// Every step looks first and acts only when needed, so a run that stopped halfway, or a version
// partly done by hand, can be finished by running it again.
//
// Usage: npm run deploy:appstore <version> [-- --dry-run]
//   --dry-run  only reads: says what it would do, and does not wait for processing.
//
// What's New comes from the "apple change log" section of tmp/discord-announcement-v<version>.txt.
//
// Needs an App Store Connect API key (App Manager role) in secrets/env.bat:
//   set ASC_KEY_ID=...        the key's ID
//   set ASC_ISSUER_ID=...     the issuer ID shown above the key list
//   set ASC_KEY_FILE=...      the .p8 file, relative to secrets/ or absolute

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const BUNDLE_ID = 'com.paviad.ElvenAssist';
const PLATFORM = 'MAC_OS';
const API = 'https://api.appstoreconnect.apple.com';
const POLL_SECONDS = 60;
const PROCESSING_TIMEOUT_MINUTES = 90;

// Version states in which the version can still be edited and submitted.
const EDITABLE_STATES = new Set([
  'PREPARE_FOR_SUBMISSION',
  'DEVELOPER_REJECTED',
  'REJECTED',
  'METADATA_REJECTED',
  'INVALID_BINARY',
]);

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const version = args.find((a) => !a.startsWith('--'));
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('❌ Error: Missing or malformed version number.');
  console.error('Usage: npm run deploy:appstore <version> [-- --dry-run]');
  process.exit(1);
}

// --- Secrets (read as the other deploy scripts do; never printed) ---

const secretsDir = path.join(__dirname, '../secrets');
const envPath = path.join(secretsDir, 'env.bat');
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
const missingKeys = ['ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_KEY_FILE'].filter((k) => !secrets[k] || !secrets[k].trim());
if (missingKeys.length > 0) {
  console.error('❌ Error: Missing or blank keys in env.bat:', missingKeys.join(', '));
  process.exit(1);
}
const keyPath = path.resolve(secretsDir, secrets.ASC_KEY_FILE);
if (!fs.existsSync(keyPath)) {
  console.error('❌ Error: the file named by ASC_KEY_FILE was not found.');
  process.exit(1);
}
const privateKey = crypto.createPrivateKey(fs.readFileSync(keyPath, 'utf8'));

// --- What's New ---

const announcementPath = path.join(__dirname, `../tmp/discord-announcement-v${version}.txt`);
if (!fs.existsSync(announcementPath)) {
  console.error('❌ Error: announcement not found:', announcementPath);
  process.exit(1);
}
const announcement = fs.readFileSync(announcementPath, 'utf8').split(/\r?\n/);
const appleIndex = announcement.findIndex((line) => line.trim().toLowerCase() === 'apple change log');
const whatsNew =
  appleIndex < 0
    ? ''
    : announcement
        .slice(appleIndex + 1)
        .map((line) => line.trim())
        .filter(Boolean)
        .join('\n');
if (!whatsNew) {
  console.error(`❌ Error: no "apple change log" lines in ${announcementPath}`);
  process.exit(1);
}
if (whatsNew.length > 4000) {
  console.error(`❌ Error: What's New is ${whatsNew.length} characters; App Store Connect takes at most 4000.`);
  process.exit(1);
}

// --- API ---

const base64url = (buf) =>
  Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

const token = () => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: secrets.ASC_KEY_ID, typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({ iss: secrets.ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }),
  );
  const signature = crypto.sign('sha256', Buffer.from(`${header}.${payload}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${header}.${payload}.${base64url(signature)}`;
};

class ApiError extends Error {}

const api = async (method, urlPath, body) => {
  if (dryRun && method !== 'GET') {
    throw new Error(`dry run must not ${method} ${urlPath}`);
  }
  const res = await fetch(API + urlPath, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const details = (json.errors || [])
      .map((e) => `  - ${e.code || ''} ${e.title || ''}: ${e.detail || ''}`.trimEnd())
      .join('\n');
    throw new ApiError(`${method} ${urlPath.split('?')[0]} failed: HTTP ${res.status}\n${details}`);
  }
  return json;
};

const q = (params) =>
  '?' +
  Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const step = (n, text) => console.log(`\n[${n}/6] ${text}`);
const would = (text) => console.log(`   (dry run) would ${text}`);

// --- Steps ---

const findApp = async () => {
  const { data } = await api('GET', `/v1/apps${q({ 'filter[bundleId]': BUNDLE_ID, limit: 1 })}`);
  if (!data.length) throw new Error(`No app with bundle id ${BUNDLE_ID} on this account.`);
  return data[0];
};

const latestBuild = async (appId) => {
  const { data } = await api(
    'GET',
    `/v1/builds${q({
      'filter[app]': appId,
      'filter[preReleaseVersion.version]': version,
      'filter[preReleaseVersion.platform]': PLATFORM,
      sort: '-uploadedDate',
      limit: 1,
    })}`,
  );
  return data[0];
};

const waitForBuild = async (appId) => {
  step(1, `Waiting for build ${version} to finish processing`);
  const deadline = Date.now() + PROCESSING_TIMEOUT_MINUTES * 60 * 1000;
  for (;;) {
    const build = await latestBuild(appId);
    const state = build?.attributes.processingState;
    if (state === 'VALID') {
      console.log(`   ✅ Build ${build.attributes.version} is processed.`);
      return build;
    }
    if (state === 'FAILED' || state === 'INVALID') {
      throw new Error(`Build ${build.attributes.version} processing ended as ${state}.`);
    }
    if (dryRun) {
      console.log(`   Build is ${build ? state : 'not listed yet'}; a real run would wait for it.`);
      return build;
    }
    if (Date.now() > deadline) {
      throw new Error(`Build still ${state || 'not listed'} after ${PROCESSING_TIMEOUT_MINUTES} minutes.`);
    }
    console.log(`   ${build ? state : 'not listed yet'}; checking again in ${POLL_SECONDS} s`);
    await sleep(POLL_SECONDS * 1000);
  }
};

const answerEncryption = async (build) => {
  step(2, 'Export compliance');
  if (!build) return would('answer it once the build is listed');
  if (build.attributes.usesNonExemptEncryption === false) {
    return console.log('   ✅ Already answered: no non-exempt encryption.');
  }
  if (build.attributes.usesNonExemptEncryption === true) {
    throw new Error('The build is marked as using non-exempt encryption; that needs documents, not this script.');
  }
  if (dryRun) return would('answer "None of the algorithms mentioned above"');
  await api('PATCH', `/v1/builds/${build.id}`, {
    data: { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } },
  });
  console.log('   ✅ Answered: none of the algorithms.');
};

const versionState = (v) => v.attributes.appVersionState || v.attributes.appStoreState;

const findOrCreateVersion = async (appId) => {
  step(3, `macOS App Store version ${version}`);
  const { data } = await api(
    'GET',
    `/v1/apps/${appId}/appStoreVersions${q({ 'filter[platform]': PLATFORM, 'filter[versionString]': version })}`,
  );
  if (data.length) {
    console.log(`   ✅ Exists, state ${versionState(data[0])}.`);
    return data[0];
  }
  // App Store Connect allows one editable version at a time; refuse to guess about another one.
  const { data: open } = await api(
    'GET',
    `/v1/apps/${appId}/appStoreVersions${q({ 'filter[platform]': PLATFORM, limit: 20 })}`,
  );
  const other = open.find((v) => EDITABLE_STATES.has(versionState(v)));
  if (other) {
    throw new Error(
      `Version ${other.attributes.versionString} is still open (${versionState(other)}). Finish or remove it in App Store Connect first.`,
    );
  }
  if (dryRun) {
    would('create it');
    return undefined;
  }
  const { data: created } = await api('POST', '/v1/appStoreVersions', {
    data: {
      type: 'appStoreVersions',
      attributes: { platform: PLATFORM, versionString: version },
      relationships: { app: { data: { type: 'apps', id: appId } } },
    },
  });
  console.log('   ✅ Created.');
  return created;
};

const setWhatsNew = async (appVersion) => {
  step(4, "What's New");
  console.log(whatsNew.replace(/^/gm, '   | '));
  if (!appVersion) return would('fill it in on every localization of the new version');
  const { data: locs } = await api('GET', `/v1/appStoreVersions/${appVersion.id}/appStoreVersionLocalizations`);
  for (const loc of locs) {
    if ((loc.attributes.whatsNew || '').trim() === whatsNew) {
      console.log(`   ✅ ${loc.attributes.locale}: already set.`);
      continue;
    }
    if (dryRun) {
      would(`set it for ${loc.attributes.locale}`);
      continue;
    }
    await api('PATCH', `/v1/appStoreVersionLocalizations/${loc.id}`, {
      data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { whatsNew } },
    });
    console.log(`   ✅ ${loc.attributes.locale}: set.`);
  }
};

const attachBuild = async (appVersion, build) => {
  step(5, 'Build');
  if (!appVersion || !build) return would('attach the build');
  const { data: current } = await api('GET', `/v1/appStoreVersions/${appVersion.id}/relationships/build`);
  if (current?.id === build.id) return console.log('   ✅ Already attached.');
  if (dryRun) return would(`attach build ${build.attributes.version}`);
  await api('PATCH', `/v1/appStoreVersions/${appVersion.id}/relationships/build`, {
    data: { type: 'builds', id: build.id },
  });
  console.log(`   ✅ Attached build ${build.attributes.version}.`);
};

const submit = async (appId, appVersion) => {
  step(6, 'Submit for review');
  if (!appVersion) return would('create a review submission with the version and submit it');
  const { data: submissions } = await api(
    'GET',
    `/v1/reviewSubmissions${q({
      'filter[app]': appId,
      'filter[platform]': PLATFORM,
      'filter[state]': 'READY_FOR_REVIEW,WAITING_FOR_REVIEW,IN_REVIEW,UNRESOLVED_ISSUES',
      limit: 10,
    })}`,
  );
  const holdsVersion = async (submission) => {
    const { data: items } = await api(
      'GET',
      `/v1/reviewSubmissions/${submission.id}/items${q({ include: 'appStoreVersion' })}`,
    );
    return items.some((item) => item.relationships?.appStoreVersion?.data?.id === appVersion.id);
  };
  for (const s of submissions) {
    if (s.attributes.state !== 'READY_FOR_REVIEW' && (await holdsVersion(s))) {
      return console.log(`   ✅ Already submitted (${s.attributes.state}).`);
    }
  }
  let draft = submissions.find((s) => s.attributes.state === 'READY_FOR_REVIEW');
  if (dryRun) {
    return would(`${draft ? 'use the open draft submission' : 'create a submission'}, add the version and submit it`);
  }
  if (!draft) {
    ({ data: draft } = await api('POST', '/v1/reviewSubmissions', {
      data: {
        type: 'reviewSubmissions',
        attributes: { platform: PLATFORM },
        relationships: { app: { data: { type: 'apps', id: appId } } },
      },
    }));
  }
  if (!(await holdsVersion(draft))) {
    await api('POST', '/v1/reviewSubmissionItems', {
      data: {
        type: 'reviewSubmissionItems',
        relationships: {
          reviewSubmission: { data: { type: 'reviewSubmissions', id: draft.id } },
          appStoreVersion: { data: { type: 'appStoreVersions', id: appVersion.id } },
        },
      },
    });
  }
  await api('PATCH', `/v1/reviewSubmissions/${draft.id}`, {
    data: { type: 'reviewSubmissions', id: draft.id, attributes: { submitted: true } },
  });
  console.log('   ✅ Submitted for review.');
};

(async () => {
  console.log('\n==========================================');
  console.log(`    App Store Connect: macOS ${version}${dryRun ? ' (dry run)' : ''}`);
  console.log('==========================================');
  try {
    const app = await findApp();
    const build = await waitForBuild(app.id);
    await answerEncryption(build);
    const appVersion = await findOrCreateVersion(app.id);
    if (appVersion && !EDITABLE_STATES.has(versionState(appVersion))) {
      console.log(`\n✅ Version ${version} is already past submission (${versionState(appVersion)}). Nothing to do.`);
      return;
    }
    await setWhatsNew(appVersion);
    await attachBuild(appVersion, build);
    await submit(app.id, appVersion);
    console.log(
      dryRun
        ? '\n✅ Dry run complete; nothing was changed.'
        : `\n✅ [SUCCESS] macOS ${version} is submitted for review.`,
    );
  } catch (err) {
    console.error(`\n❌ [FAIL] ${err.message}`);
    process.exit(1);
  }
})();
