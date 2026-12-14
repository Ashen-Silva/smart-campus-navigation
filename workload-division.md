# Smart Campus Navigator | Team MemoryLeak
## Workload division for the University of Moratuwa OOP project

**Four phases · Five contributors · Twenty work packages**

The goal is a demo that another student can run, with trustworthy directions and staff privacy that works from the screen through to the database. Each person owns implementation, tests and a short viva explanation for their part.

[Phase 1](#phase-1) · [Phase 2](#phase-2) · [Phase 3](#phase-3) · [Phase 4](#phase-4) · [Final demo](#demo) · [Backlog](#backlog)

| Member | 1 · Working baseline | 2 · Correctness | 3 · Connected features | 4 · Release evidence |
|---|---|---|---|---|
| **Ashen** | A1 Server and startup | A2 Account roles and tokens | A3 Session lifecycle and integration | A4 Clean install and release |
| **Nivini** | N1 Directory coverage | N2 Login and role-aware UI | N3 Mobile, keyboard and contrast | N4 Usability tests and use cases |
| **Achira** | C1 Graph audit | C2 Survey and reconnect Back Gate | C3 Access rules and routing tests | C4 Field checks and algorithm report |
| **Akash** | K1 Map startup and GPS | K2 One route renderer | K3 Mode changes, ETA and staff destinations | K4 Offline shell and device checks |
| **Dinol** | D1 Safe demo data and staff board | D2 Staff permissions and privacy | D3 Staff controls and freshness | D4 API tests and data diagrams |

**Planning assumption.** These assignments follow file boundaries. No prior individual expertise or commit history was assumed. Allow roughly 2, 3, 3 and 2 focused sessions per person respectively. Schedule the field visit early. If the survey takes longer, pair Akash with Achira and let Ashen handle the offline smoke test. Keep ownership clear even when pairing.

### Before editing the linked repository

1. Ashen confirms the shared repository and default branch. Everyone starts from the same revision. Compare the files below with that revision first. The reviewed copy had no Git metadata.
2. Use one branch per package, such as `phase-2/achira-back-gate`. Work in parallel within a phase. Open a pull request with the package ID, files changed, test results and one screenshot or response example where relevant.
3. Review in a circle. Ashen reviews Dinol, Dinol reviews Nivini, Nivini reviews Akash, Akash reviews Achira, and Achira reviews Ashen. Run the combined checks after merging.
4. Use fictional staff and a disposable database. Keep secrets, exact personal locations and real staff records out of screenshots, commits and test fixtures.

### Shared decisions that prevent merge conflicts

| Area | Agreement |
|---|---|
| Paths | All paths below are relative to the repository root. **New** means create the file. Search by method name because line numbers will move. |
| Browser | Keep the existing classic script tags. Nivini owns `index.html` and `style.css` except Dinol's `#tab-staff` block and Akash's `#tab-map` block and service worker registration. Ashen owns `app.js` and dependency files. |
| Map | Achira owns `CampusData.js`, `CampusEdge.js`, `CampusGraph.js` and `MapManager._buildGraph()`. Akash owns the remaining map methods and `MapSearch.js`. Coordinate the single shared file before merging. |
| Location IDs | Use strings throughout. `"0"` is University Grounds, `"6"` is Library, `"21"` is Main Gate, `"23"` is Back Gate. IDs starting with `road_node_` are internal. CSE shares `"9"` with Sumanadasa. |
| Data | For this release, use `js/CampusData.js` for routing and named places. Directory entries enrich those IDs. MongoDB stores accounts and staff. Do not mix IDs from the separate seeded map into the browser graph. |
| Accounts | Guest is a browser mode. Public signup always creates a student. Staff accounts have one linked `staffId`. Admin accounts are provisioned separately. Students can read public profiles. Only the linked staff member controls their location and privacy. Admin can reset stale statuses while preserving privacy. |
| Example code | Paste complete blocks only at the indicated locations. Method fragments belong inside the named class. Replace old handlers to avoid double execution. The examples are implementation guidance. They do not change the repository. |

**Baseline from the local review.** The browser graph had 184 nodes, 192 undirected paths and 24 named destinations. Of 276 unordered pairs, 23 failed, all involving Back Gate. All edges were labelled accessible. The directory had nine detailed entries. The existing GPS button already calls `MapSearch.locateUser()`. The current test command is a placeholder and `sw.js` has a stray slash.

<a id="phase-1"></a>
## Phase 1 — Establish a repeatable baseline

**Aim:** Each teammate can run the same version, reproduce the current failures and work without touching shared records.

### A1 · Ashen — Start the frontend and backend together

**Edit** `package.json`, `server.js`, `js/LoginManager.js`. **New** `.env.example`.

- [ ] Set `main` to `server.js`. Replace the scripts property with the following. Keep the other package fields. Use Node 22.12+ or Node 24 for this plan.
  
```json
"scripts": {
  "start": "node server.js",
  "test": "node --test",
  "seed:demo": "node seed.js"
}
```

- [ ] In `server.js` remove the existing standalone `mongoose.connect(...)` and bottom `app.listen(...)`. After `app.use(express.json())` add the following. Only serve public assets. Keep the project root, server code and seed files private.

```js
const path = require('node:path');
app.use('/js', express.static(path.join(__dirname, 'js')));
for (const file of ['index.html', 'app.js', 'style.css', 'manifest.json', 'sw.js',
                    'icon-192.png', 'icon-512.png']) {
  app.get('/' + file, (req, res) => res.sendFile(path.join(__dirname, file)));
}
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});
```

At the bottom, after the routes, add the following. Move `require('dotenv').config()` to the first line and remove its other occurrence.

```js
async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET?.trim()) {
    throw new Error('Set MONGO_URI and JWT_SECRET in .env');
  }
  await mongoose.connect(process.env.MONGO_URI);
  const port = Number(process.env.PORT || 3000);
  return app.listen(port, () => console.log('http://localhost:' + port));
}
if (require.main === module) {
  start().catch(err => {
    console.error('Startup failed', err.name);
    process.exitCode = 1;
  });
}
module.exports = app;
```

- [ ] Change login and signup in `js/LoginManager.js` to `/api/login` and `/api/auth/signup`. Dinol changes staff URLs. Remove unrestricted CORS middleware once the browser uses the same origin. Remove the unused `mangodb` package and unused `cors` via `npm uninstall mangodb cors` after removing imports. Commit the updated lockfile.
- [ ] Put these keys in `.env.example`. Generate a private secret locally using `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Set it only in the ignored `.env`. A local MongoDB service must be running for this example.

```dotenv
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/campus_demo
JWT_SECRET=
```

**Done when** `npm ci` then `npm start` serves the login screen and `/api/health` reports ready. Test missing configuration separately. Do not run the old seed command. **Handoff** Share the working URL and Node version with everyone.

### N1 · Nivini — Make every named destination searchable

**Edit** `js/DirectoryManager.js` and `index.html`.

- [ ] Keep the existing detailed entries. Immediately after the closing bracket of `CAMPUS_DIRECTORY`, before the helpers, add basic entries for unmapped places. This runs after `CampusData.js` loads.

```js
const coveredIds = new Set(CAMPUS_DIRECTORY.map(b => b.nodeId));
for (const p of window.campusPlaces) {
  if (!p.name.trim() || p.id.startsWith('road_node_') || coveredIds.has(p.id)) continue;
  CAMPUS_DIRECTORY.push({
    nodeId: p.id, name: p.name, shortName: p.name, type: 'Campus location',
    icon: '📍', description: 'Room details pending verification.',
    accessible: null, floors: null, rooms: []
  });
  coveredIds.add(p.id);
}
```

- [ ] In `_cardHTML()` show “Details pending” for `building.floors === null`. Skip the empty floor section. Treat unverified accessibility as unknown. Remove unsupported badges even on older entries. A building entrance and a path to it need separate checks.
- [ ] In `_applyFilters()` include the canonical map name in the search match. Build a `Map` from place ID to name once in the constructor so “Sumanadasa” and “CSE” both find node 9.
- [ ] Remove the duplicate `id="signup-section"` from `#signup-modal`. Update its CSS selector without overriding `.hidden`.

**Done when** all 24 named IDs appear, road nodes stay hidden, Library retains its rooms and Back Gate opens the right marker even before routing is fixed. **Handoff** Give Achira a list of disputed names or entrances.

### C1 · Achira — Capture the actual graph failures

**New** `tests/graph-helper.cjs` and `tests/graph.test.cjs`. Run from the repository root. The helper loads only the team's trusted local scripts and skips Leaflet setup.

```js
// tests/graph-helper.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
module.exports = function loadGraph() {
  const context = vm.createContext({ window: {}, console });
  for (const name of ['CampusData', 'CampusNode', 'CampusEdge', 'CampusGraph', 'MapManager']) {
    const file = path.join(__dirname, '..', 'js', name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  return vm.runInContext(`
    (() => {
      const manager = Object.create(MapManager.prototype);
      manager.graph = new CampusGraph();
      manager._buildGraph();
      return { graph: manager.graph, places: window.campusPlaces,
               paths: window.campusPaths, CampusGraph, CampusEdge, CampusNode };
    })()
  `, context);
};
```

```js
// tests/graph.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const loadGraph = require('./graph-helper.cjs');

test('named destinations are connected', () => {
  const { graph, places, paths } = loadGraph();
  assert.equal(graph.nodes.size, places.length, 'duplicate place ID');
  assert.equal(graph.edges.length, 2 * paths.length, 'missing endpoint');
  const ids = places.filter(p => p.name.trim()).map(p => p.id);
  const missing = [];
  let pairs = 0;
  for (const [i, a] of ids.entries()) {
    for (const b of ids.slice(i + 1)) {
      pairs++;
      if (!graph.dijkstra(a, b, false)) missing.push([a, b]);
    }
  }
  console.log({ pairs, missing: missing.length });
  assert.deepEqual(missing, []);
});
```

- [ ] Run `node --test tests/graph.test.cjs`. Save the initial failure in `docs/graph-audit.md`. Keep the target at zero missing pairs. This test is expected to fail until C2. Keep the failing test on the feature branch until the fix merges if the main branch must stay green.
- [ ] Identify all nodes reachable from `"23"` and mark potential missing junctions on a survey map. Check isolated segments, duplicate edges and invalid coordinates.

**Done when** another member can reproduce the count and identify the affected component. **Handoff** Ask Akash to walk the candidate connections with you.

### K1 · Akash — Make the map reliable on first open

**Edit** `js/MapManager.js`, `js/MapSearch.js`, `sw.js` and the map block of `index.html`.

- [ ] Delete the single stray `/` between the install and fetch listeners in `sw.js`. Temporarily disable registration in `index.html` until K4, so old cached files cannot mask changes. Unregister any previous worker for the local demo origin in browser developer tools.
- [ ] Keep the existing tab-switch resize in `UIManager`. In `MapManager` after `this._populateDropdowns()` add a resize when a previously hidden map becomes visible.

```js
this.mapResize = new ResizeObserver(() => {
  const el = this.map.getContainer();
  if (el.clientWidth && el.clientHeight) this.map.invalidateSize({ pan: false });
});
this.mapResize.observe(this.map.getContainer());
```

- [ ] In `MapSearch.locateUser()` reuse the existing geolocation call. Before `setView`, check `this.leafletMap.options.maxBounds.contains([lat, lng])`. For a point outside the campus bounds, explain that manual start selection is available. Handle permission denied and timeout. No location should be uploaded.
- [ ] Put the clickable GPS SVG in a labelled `button type="button"`. Move `onclick="locateMe()"` to the button so it runs once.

**Done when** guest entry, logged-in entry, tab switching and phone rotation show a full map. GPS denial leaves the dropdowns usable. `node --check sw.js` passes. **Handoff** Record a first-load screenshot for Nivini.

### D1 · Dinol — Make demo seeding safe and connect the board

**Edit** `seed.js` and `js/StaffLocatorBoard.js`.

- [ ] Change `require('./models/User')` to `require('./models/user')` for case-sensitive systems. Remove all three `deleteMany` calls, embedded credentials, the unneeded sample map write and old real-person fixtures. Replace the old seeding body. Use a separate demo database and a fictional profile.

```js
// Inside seedData(), after loading dotenv and before any write
await mongoose.connect(process.env.MONGO_URI);
if (mongoose.connection.name !== 'campus_demo') {
  throw new Error('Demo seeding requires the campus_demo database');
}
const profile = await AcademicStaff.findOneAndUpdate(
  { name: 'Dr Demo', department: 'Demo Department' },
  { $setOnInsert: { currentStatus: 'UnknownStatus', location: 'Unknown' } },
  { upsert: true, new: true, setDefaultsOnInsert: true }
);
console.log('Demo profile ready', profile.id);
```

- [ ] Replace forced process exits with `seedData().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(() => mongoose.disconnect())`. Let errors reach this handler. During A2, use `profile._id` when adding the demo account.
- [ ] Change both staff fetches to relative URLs. Use `fetch('/api/staff')` for public profiles. For writes use `'/api/staff/' + encodeURIComponent(staffId) + '/location'`. Render staff fields using `textContent`. Distinguish an empty list from an unavailable API.

**Done when** running `npm run seed:demo` twice creates one fictional profile and leaves unrelated demo records unchanged. **Handoff** Send Ashen the seed structure and Nivini a sample public response without credentials.

**Phase 1 exit check** — Everyone can start the app. The team has a baseline graph report, safe demo data, working guest map and searchable destinations. The known connectivity failure is recorded.

<a id="phase-2"></a>
## Phase 2 — Fix account permissions, privacy and route connectivity

**Merge order** — Agree on the response below first. A2 supplies authentication to D2 and N2. C2 and K2 can proceed independently. Keep staff writes disabled in the UI until the server checks are merged. In Phase 1, use only fictional records on an isolated demo instance.

| Request | Success response or rule |
|---|---|
| `POST /api/auth/signup`, `POST /api/login` | `{ token, role, staffId }` with a string ID or null. Never return a password. |
| `GET /api/staff` and `GET /api/staff/:id` | Public profile with `_id, name, department, currentStatus, location, privacyMode, locationNodeId, lastUpdated`. Hidden or expired profiles have no usable location ID or timestamp. |
| `PUT /api/staff/:id/location` | Linked staff only. Body contains `currentStatus` and a named `locationNodeId`. Reject privacy status here. |
| `PUT /api/staff/:id/privacy/enable` or `/disable` | Linked staff only. No location required. Disabling must never restore a previous location. |
| `POST /api/staff/reset` | Admin only. Preserve private profiles. |
| Error handling | 400 invalid body or ID, 401 missing or expired login, 403 disallowed action, 404 missing record, 409 duplicate username or conflicting privacy state. Standardize on `{ message }`. |

### A2 · Ashen — Issue consistent accounts and tokens

**Edit** `models/user.js`, `routes/authRoutes.js`, `server.js`, `middleware/auth.js`. **New** `services/session.js`.

- [ ] Replace the existing role definition with these fields inside the user schema. Keep the existing password hashing hook. For an existing database, plan a reviewed migration from `user` to `student`. Never infer staff privileges from a username.

```js
role: { type: String, enum: ['student', 'staff', 'admin'], default: 'student' },
staffId: {
  type: mongoose.Schema.Types.ObjectId, ref: 'AcademicStaff',
  required: function () { return this.role === 'staff'; }
}
```

- [ ] Use one response builder from both endpoints. Call only after a successful save or password check.

```js
// services/session.js
const jwt = require('jsonwebtoken');
module.exports = function session(user) {
  const role = user.role;
  const staffId = role === 'staff' ? String(user.staffId) : null;
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return { token, role, staffId };
};
```

- [ ] In signup, read only username and password, validate strings and lengths, trim the username, force `role: 'student'` and catch duplicate key code 11000. In login, remove the plaintext comparison and every fallback secret. Use `await bcrypt.compare(password, user.password)`. Reset legacy demo passwords through the save hook. Do not trim passwords.
- [ ] Replace `middleware/auth.js` with a middleware that authenticates and loads the account. Dinol adds resource checks in D2. Merge both changes together.

```js
const jwt = require('jsonwebtoken');
const User = require('../models/user');
module.exports = async function authenticate(req, res, next) {
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  const denied = () => res.status(401).json({ message: 'Please sign in again.' });
  if (!token) return denied();
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return denied();
  }
  if (typeof claims.userId !== 'string' || !/^[a-f\d]{24}$/i.test(claims.userId)) return denied();
  const user = await User.findById(claims.userId).select('role staffId');
  if (!user) return denied();
  req.user = user;
  next();
};
```

**Done when** student signup and login return the same keys, expired tokens return 401 and users cannot choose elevated roles. **Handoff** Share response examples with Nivini and Dinol. Dinol creates demo staff and admin accounts in `seed.js` using `new User(...).save()` only when missing, passwords from uncommitted environment variables and the linked demo profile.

### N2 · Nivini — Keep login, logout and visible controls consistent

**Edit** `js/LoginManager.js`, `js/UIManager.js` and the header in `index.html`.

- [ ] Add a `button` with `id="logout-btn"` beside `#contrast-toggle`. In `LoginManager` replace both successful login/signup blocks with `this.enter(data)`. Replace the guest handler with `this.enter({ role: 'guest' })`. Remove all old token storage calls. Keep this demo session in memory. A refresh returns to login.

```js
// Inside LoginManager
enter({ token = null, role, staffId = null }) {
  localStorage.removeItem('token'); // remove old builds' token
  window.sessionUser = { token, role, staffId };
  window.currentUserRole = role;
  this.passwordInput.value = '';
  this.signupPasswordInput.value = '';
  this.showApp(); // already dispatches appReady
}
```

- [ ] In the constructor bind the new button and the `sessionExpired` event to one logout routine. Clear in-memory state and reload to discard old map popups and staff data. Do not also dispatch `appReady` inside `enter`.
- [ ] In `UIManager.applyRoleRestrictions()` show the public staff list to guests, open the map by default for guests and keep the dashboard for signed-in accounts. Dinol owns the edit controls. Remove password `.trim()` in both forms and show signup errors inline.
- [ ] Move the signup toggle logic from the inline script into the login manager, removing its original listeners. Add visible labels for the four inputs and keyboard form submission without duplicate calls.

**Done when** guest and student can browse but never see staff edit controls. Switching from a staff session to guest removes the previous identity. **Handoff** Give Dinol and Ashen `window.sessionUser` and the exact event names.

### C2 · Achira — Reconnect Back Gate with field evidence

**Edit** `js/CampusData.js`. **New** `docs/path-survey.md`.

- [ ] In the audit, find the component attached to `"23"` via `road_node_46`. Walk from Back Gate toward the connected paths with Akash. Check the junction from both directions. Do not connect the nearest coordinate across a wall, fence or closed gate.
- [ ] Use this table for each checked segment. Keep photos free of identifiable people. Record campus restrictions, stairs, entrance access, ramps, slope concerns and surface condition.

| From ID | To ID | Observed connection | Access evidence | Checked by / date | Follow-up |
|---|---|---|---|---|---|
| `23` | `road_node_46` | Existing data link | Pending survey | — | Check gate and next junction |

- [ ] Add verified bends as new unique `road_node_...` entries in `window.campusPlaces`. Add a single pair per two-way connection in `window.campusPaths`. The graph already creates the reverse. The following is a **shape example only**. Substitute field data and omit the example placeholders.

```js
// Place object in window.campusPlaces
{ id: "road_node_NEW", name: "", aliases: [], lat: measuredLat, lng: measuredLng, info: "" }
// Two entries in window.campusPaths, replacing an old segment if subdividing it
["existing_A", "road_node_NEW"],
["road_node_NEW", "existing_B"]
```

- [ ] Run the C1 audit. Compare the displayed route against the walked path. If the gate is genuinely unusable, document the restriction, mark it unavailable in the planner and explicitly test that condition. Keep it visible in the audit.

**Done when** all 276 standard pairs connect if the gate is open, or each remaining exception has a documented physical reason. **Handoff** Give Akash one reproducible route through the repaired junction and the updated survey.

### K2 · Akash — Use one route renderer

**Edit** `js/MapManager.js`. Keep Achira's `_buildGraph()` changes separate.

- [ ] Use the existing `findRouteFromDropdowns` implementation as the starting point. Rename its main body to `renderRoute(fromId, toId)`. Keep the public wrapper because `updateRoute()` calls it. Replace the duplicated marker routing method with the second wrapper below.

```js
findRouteFromDropdowns(fromId, toId) {
  return this.renderRoute(fromId, toId);
}

_findAndDrawRoute() {
  const [start, end] = this.selectedNodes;
  this.selectedNodes = [];
  if (start && end) this.renderRoute(start.id, end.id);
}
```

- [ ] In `renderRoute` clear any previous line and route message before checking IDs. Resolve nodes and reject identical endpoints with an explanatory message. Restore gate icons for IDs 21–23. Set both select values and store `this.activeRoute = { fromId, toId }` before calling Dijkstra so a failed accessible route can be retried in standard mode.
- [ ] Keep the existing polyline and distance bar. Restore the marker popup if desired using the same computed result. On failure clear the line and preserve the chosen endpoints. Use readable destination names only. Clear `activeRoute` in `resetRoute()`.
- [ ] Update the global `updateRoute()` so clearing one select also removes the old result while preserving the other value. Reset any half-completed marker selection when a dropdown is used.

**Done when** Library → Main Gate gives identical distance and geometry through markers and dropdowns. Clearing, selecting the same destination twice or choosing an unreachable pair leaves no stale line. **Handoff** Share the `renderRoute` signature with Nivini and Dinol.

### D2 · Dinol — Enforce ownership and privacy at the API

**Edit** `routes/staffRoutes.js`, `models/Staff.js` and `seed.js`. **New** `services/places.js`.

- [ ] Replace the old role middleware import with `const authenticate = require('../middleware/auth')`. Add the following guards above the routes. Use `authenticate, ownsProfile` on all three individual writes. Set `Cache-Control: no-store` on staff and authentication responses. Use `authenticate, adminOnly` on reset. Leave public reads filtered through `getPublicProfile()`.

```js
function ownsProfile(req, res, next) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ message: 'Invalid profile ID' });
  }
  if (req.user.role !== 'staff' || !req.user.staffId ||
      String(req.user.staffId) !== req.params.id.toLowerCase()) {
    return res.status(403).json({ message: 'Only your own profile can be changed.' });
  }
  next();
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  next();
}
```

- [ ] Use the same named IDs as the map. For the current data-only browser script this is a small CommonJS adapter. Load only the team's own trusted static data. If the data is later converted to JSON, directly import that JSON instead.

```js
// services/places.js
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/CampusData.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context);
module.exports = new Map(context.window.campusPlaces
  .filter(p => p.name.trim() && !p.id.startsWith('road_node_'))
  .map(p => [p.id, p.name]));
```

- [ ] Add `locationNodeId: { type: String, default: null }` to the schema. Change `updateLocation(location, status)` to `updateLocation(location, status, nodeId)` and assign the ID with the location. Allow only `InOffice`, `InLecture` and `InTransit` with a named ID. For `UnknownStatus` clear the ID and location. Reject `PrivacyMode_DoNotDisturb` here. Derive the display name from `places.get(locationNodeId)`. Remove the old name fallback and any dependency on `req.body.location`.
- [ ] In `enablePrivacy()`, `disablePrivacy()` and `systemReset()` clear `locationNodeId`. Make `systemReset()` return early for private users. Never change privacy during admin reset. In the schema options enable `optimisticConcurrency: true` and turn version conflicts into 409 responses so an old save cannot override a newer privacy change.
- [ ] Replace `getPublicProfile()` with the following. For legacy records, normalize any Do Not Disturb status to `privacyMode: true` before using the demo. Thirty minutes is a proposed demo expiry. Agree on the value before the demo. Old records without a known node stay hidden until updated.

```js
AcademicStaffSchema.methods.getPublicProfile = function () {
  const base = { _id: this._id, name: this.name, department: this.department,
    privacyMode: this.privacyMode, locationNodeId: null, lastUpdated: null };
  if (this.privacyMode || this.currentStatus === 'PrivacyMode_DoNotDisturb') {
    return { ...base, privacyMode: true, currentStatus: 'PrivacyMode_DoNotDisturb',
      location: 'Hidden' };
  }
  const age = Date.now() - new Date(this.lastUpdated).getTime();
  if (!this.locationNodeId || this.currentStatus === 'UnknownStatus' ||
      !Number.isFinite(age) || age < 0 || age >= 30 * 60 * 1000) {
    return { ...base, currentStatus: 'UnknownStatus', location: 'Unknown' };
  }
  return { ...base, currentStatus: this.currentStatus, location: this.location,
    locationNodeId: this.locationNodeId, lastUpdated: this.lastUpdated };
};
```

**Done when** turning privacy on hides the location in both list and detail responses. Turning it off leaves the location unknown. Students and unrelated staff cannot edit it. **Handoff** Give Nivini a fictional public, private and expired profile to check.

**Phase 2 exit check** — Run the graph audit. Use two separate browser sessions to verify account boundaries. Check the actual JSON as well as the interface. Keep the staff editor hidden until D3 is complete. Use HTTP tests for writes until then.

<a id="phase-3"></a>
## Phase 3 — Connect the features

**Aim:** A student can find a lecturer's recent public location, select a starting point, request a route and understand any limitations. Staff can withdraw their location.

### A3 · Ashen — Centralize authenticated requests and test integration

**Edit** `app.js` and `index.html`. **New** `js/ApiClient.js` and `tests/health.test.cjs`.

- [ ] Add `<script src="js/ApiClient.js"></script>` before `js/LoginManager.js`. This helper is for same-origin authenticated writes. Login errors stay in the login form. Pass the returned response to the caller for inline messages.

```js
// js/ApiClient.js
class ApiClient {
  static async write(path, body = {}, method = 'PUT') {
    const token = window.sessionUser?.token;
    if (!token || !path.startsWith('/api/staff/')) throw new Error('Sign in required');
    const response = await fetch(path, {
      method, redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    if (response.status === 401) window.dispatchEvent(new Event('sessionExpired'));
    return response;
  }
}
```

- [ ] Keep one instance of each manager in `app.js`. Initialize the map and search before wiring navigation from other screens. If Leaflet fails to load, show a map unavailable message and still initialize login, directory and staff. Separate API readiness from “Map loaded” in `#system-status`.
- [ ] Add a test for the exported Express app without connecting to a database. This test runs in its own Node test process.

```js
// tests/health.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../server');
test('disconnected database is reported', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(url + '/api/health');
  assert.equal(response.status, 503);
  assert.equal((await response.json()).ready, false);
});
```

**Done when** only expired sessions trigger logout. A 403 displays the reason and leaves the user signed in. **Handoff** Tell Dinol when `ApiClient.write` is available and run the staff-to-map flow with Akash.

### N3 · Nivini — Make search and navigation usable on a phone and keyboard

**Edit** `index.html`, `style.css`, `js/UIManager.js` and `js/DirectoryManager.js`.

- [ ] Preserve each navigation `li`, ID and `data-target` because the current selectors depend on them. Put a real button inside each `li`. Keep the listener on `li` so the existing click handler and programmatic clicks still work. Set `aria-current="page"` on the selected button and remove it on the others.
- [ ] Add labels for From, To, directory search, availability and location. Add `aria-live="polite"` to `#route-info` and `#staff-update-msg`. Avoid announcing the entire staff list on every refresh. Move hard-coded inline colours and width constraints to CSS where necessary.
- [ ] Start with these rules at the end of `style.css`. Inspect the actual sidebar and main container at 360, 768 and 1280 pixels, and override their fixed widths or margins where needed.

```css
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 3px;
}
.nav-links button { color: inherit; background: transparent; border: 0; font: inherit; }
[data-theme="high-contrast"] #route-planner,
[data-theme="high-contrast"] #staff-update-section {
  background: #000;
  color: #fff;
}
@media (max-width: 600px) {
  #route-planner > * { flex-basis: 100%; min-width: 0; }
  #route-planner select, #staff-update-form input, #staff-update-form select {
    width: 100%; max-width: 100%; box-sizing: border-box;
  }
  button, select { min-height: 44px; }
  .staff-details { min-width: 0; overflow-wrap: anywhere; }
}
```

- [ ] In `_handleNavigate` call Akash's `prepareDestination(nodeId)` once it exists. Keep any directory-specific marker logic without adding a second tab change. Replace untrusted search strings in empty-state HTML with text nodes.

**Done when** Tab and Enter can take a guest from login to a Library route, the focus indicator remains visible and a phone user can reach Clear and the map without horizontal page scrolling. **Handoff** Send issues with screen width and reproduction steps to each owner.

### C3 · Achira — Implement verified access rules

**Edit** `js/CampusData.js`, `js/CampusEdge.js`, `js/CampusGraph.js`, `js/MapManager.js` inside `_buildGraph` and `tests/graph.test.cjs`.

- [ ] Store paths as `[fromId, toId, access]`. Missing third values mean `"unknown"`. Use `"stairs"` for verified stairs, `"blocked"` for other wheelchair barriers and `"verified"` only for surveyed suitable segments. Omit paths closed to everyone from the routable graph. Do not mark an unvisited path verified to force a result.
- [ ] Add a sixth constructor parameter to `CampusEdge` after `coords = null`. For compatibility use `access = isAccessible ? "verified" : "unknown"`. Set `this.access = access` and `this.isAccessible = access === "verified"`. In `CampusGraph.addEdge` pass `edge.access` after `reverseCoords` when constructing the reverse edge.
- [ ] Replace the hard-coded `true` edge creation in `MapManager._buildGraph` inside the node check.

```js
const access = path[2] ?? 'unknown';
if (!['verified', 'stairs', 'blocked', 'unknown'].includes(access)) {
  throw new Error('Unexpected path classification ' + access);
}
this.graph.addEdge(new CampusEdge(fromId, toId, dist, access === 'verified', null, access));
```

- [ ] Keep the existing Dijkstra signature. For a small OOP extension define these classes above `CampusGraph` in the same file. At the start of `dijkstra` select `const policy = accessibleOnly ? new VerifiedAccess() : new StandardWalk()`. Replace just the edge-skip condition with `if (!policy.allows(edge)) continue;`. Both strategies use the same distance calculation.

```js
class StandardWalk {
  allows(edge) { return true; }
}
class VerifiedAccess extends StandardWalk {
  allows(edge) { return edge.isAccessible === true; }
}
```

- [ ] Append this **synthetic** test. It proves the algorithm takes a longer allowed path independently of the campus survey. Add a second test for an unknown-only crossing and a third checking both directions of every classified edge.

```js
// Append to tests/graph.test.cjs
test('verified mode detours around stairs', () => {
  const { CampusGraph, CampusNode, CampusEdge } = loadGraph();
  const g = new CampusGraph();
  for (const id of ['A', 'B', 'C']) g.addNode(new CampusNode(id, id, 0, 0));
  g.addEdge(new CampusEdge('A', 'B', 10, false, null, 'stairs'));
  g.addEdge(new CampusEdge('A', 'C', 8, true, null, 'verified'));
  g.addEdge(new CampusEdge('C', 'B', 7, true, null, 'verified'));
  assert.equal(g.dijkstra('A', 'B', false).totalDistance, 10);
  assert.equal(g.dijkstra('A', 'B', true).totalDistance, 15);
  assert.deepEqual(Array.from(g.dijkstra('B', 'A', true).path), ['B', 'C', 'A']);
});
```

**Done when** every verified-mode result uses only verified edges. Identical standard and accessible routes are acceptable where appropriate. A missing verified route must return null. **Handoff** Share the access labels and one checked path or an explicit coverage gap with Akash.

### K3 · Akash — Recalculate routes and accept destinations from other tabs

**Edit** `js/MapManager.js`. Add this method inside the class. Dinol and Nivini call it with a string ID. The chosen start is preserved.

```js
prepareDestination(id) {
  const node = this.graph.nodes.get(String(id));
  if (!node?.label || node.id.startsWith('road_node_')) return false;
  const from = document.getElementById('from-select');
  const to = document.getElementById('to-select');
  const previous = from.value;
  this.resetRoute();
  document.getElementById('nav-map').click();
  to.value = node.id;
  if (previous && previous !== node.id) from.value = previous;
  requestAnimationFrame(() => {
    this.map.invalidateSize();
    if (from.value) this.renderRoute(from.value, node.id);
    else {
      this.map.setView([node.lat, node.lng], 18);
      from.focus();
    }
  });
  return true;
}
```

- [ ] In `_addControls()` after changing `accessibleMode`, set `aria-pressed` on the mode button and rerun the current request. Add the following inside the existing click callback.

```js
btn.setAttribute('aria-pressed', String(this.accessibleMode));
if (this.activeRoute) {
  const { fromId, toId } = this.activeRoute;
  this.renderRoute(fromId, toId);
}
```

- [ ] In `_drawAllEdges()` use `edge.access` for colour, dash style and tooltip. Only push actual stairs into `stairLines`. Use text labels in the legend. Clarify that hiding stair lines affects display only. On failure in verified mode display “No verified accessible route is available for these locations.” Never silently fall back.
- [ ] Optional if the core checks pass, display `Math.ceil(result.totalDistance / 75)` minutes for standard walking routes, labelled as a rough estimate at 75 metres per minute. Keep verified-mode results distance-only until a suitable estimate is agreed.

**Done when** both route entry methods react immediately to a mode change. Staff and directory links select the same ID. An unavailable route never leaves a previous line visible. **Handoff** Tell Dinol the method returns false for unusable IDs.

### D3 · Dinol — Connect staff controls, refresh and navigation

**Edit** `js/StaffLocatorBoard.js` and the `#tab-staff` section of `index.html`.

- [ ] Remove the lecturer picker for staff and the Do Not Disturb option inside `#staff-status`. Replace the free-text location field with `<select id="staff-location"></select>`. Add `<button id="privacy-toggle" type="button">Enable privacy</button>` outside the form but inside the staff section. Populate named places once using `new Option(p.name, p.id)`. Preserve ID `"0"`. Make selection optional for UnknownStatus.
- [ ] On `appReady` reveal the editor only to linked staff. Get privacy state from their public profile. Disable normal edits while private. Keep the privacy button usable. Remove stale `staffSelect` and `localStorage` references. Replace the old submit request and bind the separate privacy action to these methods.

```js
// Inside StaffLocatorBoard
async saveOwn(action, body = {}) {
  const user = window.sessionUser;
  if (user?.role !== 'staff' || !user.staffId) return;
  const path = '/api/staff/' + encodeURIComponent(user.staffId) + '/' + action;
  const res = await ApiClient.write(path, body);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Update failed');
  await this.fetchRealData();
}
async saveLocation() {
  const currentStatus = this.staffStatus.value;
  const locationNodeId = currentStatus === 'UnknownStatus' ? null : this.staffLocation.value;
  await this.saveOwn('location', { currentStatus, locationNodeId });
}
async changePrivacy(isCurrentlyPrivate) {
  await this.saveOwn(isCurrentlyPrivate ? 'privacy/disable' : 'privacy/enable');
}
```

- [ ] In each event listener prevent default form submission, disable the active button while saving, catch errors into `this.updateMsg.textContent` and restore the correct enabled state in `finally`. Use `POST /api/staff/reset` only behind a separate confirmation for admins if you add that control.
- [ ] Replace the constructor's immediate fetch with a single refresh on `appReady`. Refresh every 20 seconds while the staff tab is visible, immediately on returning to it and after writes. Cancel older requests with `AbortController` before a newer fetch. Ignore aborted results. Never recreate the form or overwrite unsaved inputs during refresh.
- [ ] Render the server timestamp and a destination button only on a fresh public profile. Add this after constructing each `profileDiv` in `renderBoard()`. Clear old cards and disable navigation on a failed refresh. Refresh a profile before navigating so newly private data is not reused.

```js
if (!staff.privacyMode && staff.locationNodeId && staff.lastUpdated) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Navigate to lecturer';
  button.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/staff/' + encodeURIComponent(staff._id),
        { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const fresh = await res.json();
      if (fresh.privacyMode || !fresh.locationNodeId ||
          !window.campusMap?.prepareDestination(fresh.locationNodeId)) {
        await this.fetchRealData();
        return;
      }
    } catch {
      button.disabled = true;
      button.textContent = 'Location unavailable';
    }
  });
  profileDiv.append(button);
}
```

**Done when** a staff update appears in a second open staff tab within one refresh interval plus network time. Privacy removes the destination, and its button cannot reuse an older location. **Handoff** Give Ashen and Nivini the two-session demonstration steps.

**Phase 3 exit check** — Use a fictional staff account and a student session. Publish Library, navigate from Main Gate, toggle route mode, enable privacy, refresh the student view and verify the location disappears. Disable privacy and confirm that a new update is required.

<a id="phase-4"></a>
## Phase 4 — Prove the release works and prepare the viva

Each member submits their own evidence. A passing unit test, browser observation and field observation answer different questions. Label each result accordingly.

### A4 · Ashen — Rehearse a clean install and assemble the release

**Edit** `README.md` and `.env.example`. **New** `docs/release.md` and `docs/architecture.md`.

- [ ] Fix the incomplete installation block in the README. Use the confirmed repository URL, Node version, database prerequisites, account provisioning and screenshots of fictional data. Include the demo-only staff and admin password variable names agreed with Dinol, with blank values. Document the difference between student signup and provisioned accounts.
- [ ] From a fresh checkout use the following PowerShell sequence. Create a new local `.env` only if one does not exist. Set a private secret and demo passwords before seeding.

```powershell
npm ci
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
}
# Fill in the local settings and start the disposable MongoDB service first.
npm run seed:demo
npm test
node --check sw.js
npm start
```

From a second terminal run `Invoke-RestMethod http://localhost:3000/api/health`. Adjust the port if needed. Check the map in a fresh browser profile so cached assets cannot conceal missing files.

- [ ] Draw the class diagram with input from each owner. Include `MapManager → CampusGraph → CampusNode/CampusEdge`, the selected routing policy, `StaffLocatorBoard → ApiClient`, and the account to staff relationship. Explain which logic runs in the browser and which checks the server enforces.
- [ ] In the release notes record commit, environment, commands, known gaps, test counts and evidence links. Check the lockfile, case-sensitive imports and ignored secrets. Review the final contribution table with everyone.

**Done when** a teammate who did not set up the development environment can follow the README without verbal help. **Deliver** clean-install log, architecture diagram, release notes and merged evidence index.

### N4 · Nivini — Run usability tests and document user flows

**New** `docs/usability.md` and `docs/use-cases.md`. Fix issues in the files from N1–N3.

- [ ] Give a tester three tasks without coaching. Find the Library, locate the CSE Department and navigate to a fictional lecturer. Record the first point of confusion. Repeat after fixes.
- [ ] Fill out the table. Use actual evidence and mark untested rows pending.

| Test | Expected result | Actual / evidence |
|---|---|---|
| Guest, keyboard only | Reach map, choose endpoints and clear route | Pending |
| 360 px screen | No clipped actions or sideways page scrolling | Pending |
| 200% zoom, high contrast | Read route result and see focus | Pending |
| Search CSE and Sumanadasa | Both lead to node 9 | Pending |
| Empty search and unmatched query | Clear feedback and easy recovery | Pending |
| Login, logout, guest | No previous editing controls or profile data | Pending |
| Public, hidden and expired staff | Only a fresh public location can be selected | Pending |

- [ ] Run this optional browser-console check on the loaded app. Follow up manually on duplicates and missing labels. The check alone does not establish accessibility.

```js
const ids = Array.from(document.querySelectorAll('[id]'), el => el.id);
console.log('Duplicate IDs', ids.filter((id, i) => ids.indexOf(id) !== i));
console.log('Inputs needing a label check',
  [...document.querySelectorAll('input, select, textarea')].filter(el =>
    !el.labels?.length && !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')
  ));
```

**Done when** each issue has a reproducible example, owner and retest result. **Deliver** guest, student, staff and admin use cases, phone screenshots and a keyboard test record.

### C4 · Achira — Verify route quality and explain the algorithm

**Edit** `tests/graph.test.cjs`, `docs/graph-audit.md` and `docs/path-survey.md`. **New** `docs/routing.md`.

- [ ] Append the test below. It checks that a verified path can be reconstructed using allowed edges with the reported total. Keep the synthetic detour test because the following test alone could pass with zero verified routes.

```js
// Append to tests/graph.test.cjs
test('verified results contain only allowed segments', () => {
  const { graph, places } = loadGraph();
  const ids = places.filter(p => p.name.trim()).map(p => p.id);
  let available = 0;
  for (const [i, a] of ids.entries()) {
    for (const b of ids.slice(i + 1)) {
      const result = graph.dijkstra(a, b, true);
      if (!result) continue;
      available++;
      assert.equal(result.path[0], a);
      assert.equal(result.path.at(-1), b);
      let sum = 0;
      for (let j = 1; j < result.path.length; j++) {
        const edges = graph.getNeighbours(result.path[j - 1])
          .filter(e => e.to === result.path[j] && e.isAccessible);
        assert.ok(edges.length);
        sum += Math.min(...edges.map(e => e.distance));
      }
      assert.equal(sum, result.totalDistance);
    }
  }
  console.log({ available });
});
```

- [ ] Compare standard and verified coverage. Count unknown edges separately. Verify the actual recorded survey tags against the dataset. Walk Main Gate → Library, Back Gate → a confirmed connected place, and a surveyed alternative if one exists. Record distances, detours, barriers and date. Do not infer wheelchair suitability from the test suite.
- [ ] Explain Dijkstra with one traced example. Include initialization, relaxation, predecessor reconstruction, positive distances and the unreachable case. The current code sorts an array repeatedly and scans the edge array in `getNeighbours`. Discuss those costs explicitly. Do not claim the complexity of a heap implementation. Mention the per-segment rounding in `_calcDistance`.

**Done when** the report contains before/after counts, limitations and a trace that matches the implementation. **Deliver** survey table, automated test results and a one-minute explanation of strategy polymorphism.

### K4 · Akash — Deliver a predictable offline fallback

**Edit** `sw.js`, `manifest.json` and the registration script in `index.html`. **New** `offline.html`, `icon-192.png`, `icon-512.png` and `docs/device-tests.md`.

- [ ] Provide correctly sized original project icons and check their paths. Create a standalone `offline.html` with inline styling, a clear offline message, a retry link to `/` and any verified static campus information the team chooses. Never include staff data.
- [ ] Replace the old worker with this minimal navigation fallback. Remove the disconnected slash and old cache-first handlers. This deliberately supports an offline information page only. Full offline map routing and tile packs are separate work.

```js
const CACHE = 'smart-campus-v2';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add('/offline.html')));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('smart-campus-') && k !== CACHE)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || req.mode !== 'navigate' ||
      url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
});
```

- [ ] Ask Ashen to add `'offline.html'` to the explicit public file list in A1 before enabling registration. Restore the existing registration once, verify it in a secure context such as localhost and check the console for errors.
- [ ] Visit online first and wait for activation. Reload offline, reconnect and retry. Test denied GPS, slow connection, rotating the device, switching tabs and expired sessions. Inspect Cache Storage for accidental staff or login responses.

**Done when** an offline reload shows the fallback, online retry returns to the application, and no private API data is cached by the worker. **Deliver** device matrix, screenshots and an honest offline coverage statement.

### D4 · Dinol — Automate privacy checks and document data ownership

**New** `tests/staff.test.cjs`, `tests/staff-api.test.cjs`, `docs/staff-api.md` and `docs/data-model.md`.

- [ ] Start with these model tests. They create unsaved Mongoose objects and need no database connection.

```js
// tests/staff.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const Staff = require('../models/Staff');
const person = () => new Staff({ name: 'Dr Demo', department: 'Demo Department' });

test('privacy blocks updates and does not restore an old destination', () => {
  const p = person();
  p.updateLocation('Library', 'InOffice', '6');
  assert.equal(p.getPublicProfile().locationNodeId, '6');
  p.enablePrivacy();
  assert.equal(p.updateLocation('Gym', 'InTransit', '19').success, false);
  p.systemReset();
  const hidden = p.getPublicProfile();
  assert.equal(hidden.privacyMode, true);
  assert.equal(hidden.location, 'Hidden');
  assert.equal(hidden.locationNodeId, null);
  assert.equal(hidden.lastUpdated, null);
  p.disablePrivacy();
  assert.equal(p.getPublicProfile().location, 'Unknown');
  assert.equal(p.getPublicProfile().locationNodeId, null);
});

test('old location becomes unknown', () => {
  const p = person();
  p.updateLocation('Library', 'InOffice', '6');
  p.lastUpdated = new Date(Date.now() - 31 * 60 * 1000);
  assert.equal(p.getPublicProfile().locationNodeId, null);
  assert.equal(p.getPublicProfile().location, 'Unknown');
});
```

- [ ] In `tests/staff-api.test.cjs` use the exported app and an isolated test database. Use `TEST_MONGO_URI` targeting `campus_test`, separate from demo data. Skip with an explicit reason when unavailable. In the final report distinguish skipped tests from passes. Create unique fictional fixtures and remove only those fixtures in teardown. Close the server and disconnect.
- [ ] Use two staff profiles, a student and an admin. Check these cases through HTTP, including the JSON returned by both public routes.

| Scenario | Expected outcome |
|---|---|
| Signup requests an elevated role | Account remains student |
| Wrong password or expired session | 401 |
| Student write or another staff member's write | 403 |
| Own update with valid named ID | 200 and matching public location |
| Road node, invalid ID or privacy via location form | 400 |
| Own privacy enable then public list and detail | No usable location, timestamp or destination |
| Update during privacy | 409, still hidden |
| Student reset / admin reset | 403 / 200, private records stay private |
| Disable privacy | Unknown until next update |
| Stale profile | No navigation destination |

- [ ] Draw the account–staff link and sequence for enable privacy → public read → UI refresh. Explain the model methods, ownership checks and how the public response differs from the stored document.

**Done when** all required HTTP cases have recorded results and the two model tests pass. **Deliver** API matrix, relationship diagram, privacy sequence diagram and any remaining risk notes.

<a id="demo"></a>
## Final demo and sign-off

| Presenter | Show on screen | Explain |
|---|---|---|
| Ashen | Start app, check health, log in as student | Startup, authentication and integration |
| Nivini | Search CSE, inspect rooms, choose a destination by keyboard | Directory data, UI state and accessible controls |
| Achira | Show Back Gate audit and the synthetic detour test | Graph, strategy choice and field limitations |
| Akash | Route through two entry methods, toggle modes, clear and retry | Shared rendering and the difference between hiding stairs and filtering routes |
| Dinol | Publish Library in one session, navigate in another, then enable privacy | Server-side ownership, public profiles and expiry |

**Suggested rehearsal** — Allow roughly 90 seconds each plus time for questions. Use a second browser profile for staff. If no campus detour has been verified, demonstrate the synthetic test separately and show the real coverage limitation.

### Team checklist

- [ ] Ashen records the tested commit, setup commands, test totals, skipped cases and release limitations.
- [ ] Nivini confirms mobile and keyboard navigation, directory coverage and visible error messages.
- [ ] Achira confirms every missing standard route is fixed or physically explained and access claims match field notes.
- [ ] Akash verifies both route inputs, mode switching, no-route behaviour, GPS denial and the offline fallback.
- [ ] Dinol verifies public responses, ownership, expiry, privacy and reset with fictional accounts.
- [ ] Everyone reviews their own contribution entry and can explain a design decision, a bug and its test.

### Pull request template

```markdown
## Package ID and owner
## What changed
## Files and shared interface changes
## How to reproduce
## Expected and actual results
## Evidence and remaining limitations
## Reviewer and dependent package
```

<a id="backlog"></a>
## Backlog after the assessed release

Keep these separate from the four phase commitments unless the marking rubric requires one of them. Finish the core checks first.

| Owner | Optional follow-up | Starting point |
|---|---|---|
| Ashen | Consolidate the legacy map endpoint and add admin data tools | `server.js`, `models/Map.js`, a versioned map import |
| Nivini | Favourites, recent destinations and Sinhala/Tamil interface text | `DirectoryManager`, `UIManager` and a translations file |
| Achira | Faster routing, temporary closures and richer access classifications | Adjacency lists, priority queue and survey updates |
| Akash | GPS-assisted start selection, directions and verified offline map support | `MapSearch.locateUser`, route geometry and approved offline assets |
| Dinol | Moderated student reports, live notifications and staff search | Separate report model, confirmation workflow and staff directory |

**Scope boundary** — Existing role names, ports and map records may differ once the shared GitHub project is linked. Review those differences before applying snippets. This guide describes planned work. Only record completion after the checks have actually been run.
