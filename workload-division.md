# Smart Campus Navigator | Team MemoryLeak
## Workload division for the University of Moratuwa OOP project

**Four phases · Five contributors · Twenty work packages with a campus mapping track**

The goal is a demo that another student can run, with trustworthy directions and staff privacy that works from the screen through to the database. Each person owns implementation, tests and a short viva explanation for their part.

[Phase 1](#phase-1) · [Phase 2](#phase-2) · [Phase 3](#phase-3) · [Phase 4](#phase-4) · [Map survey](#map-survey) · [Map tools](#map-tools) · [Map UI](#map-ui) · [Map tests](#map-tests) · [Final demo](#demo) · [Backlog](#backlog)

| Member | 1 · Working baseline | 2 · Correctness | 3 · Connected features | 4 · Release evidence |
|---|---|---|---|---|
| **Ashen** | A1 Server and startup | A2 Account roles and tokens | A3 Session lifecycle and integration | A4 Clean install and release |
| **Nivini** | N1 Directory coverage | N2 Login and role-aware UI | N3 Mobile, keyboard and contrast | N4 Usability tests and use cases |
| **Achira** | C1 Graph audit | C2 Survey and reconnect Back Gate | C3 Access rules and routing tests | C4 Field checks and algorithm report |
| **Akash** | K1 Map startup and GPS | K2 One route renderer | K3 Mode changes, ETA and staff destinations | K4 Offline shell and device checks |
| **Dinol** | D1 Safe demo data and staff board | D2 Staff permissions and privacy | D3 Staff controls and freshness | D4 API tests and data diagrams |

**Where to start on mapping** — Each phase ends with a five-person map table. Read [field procedure](#map-survey) and [one-time setup](#map-tools) before changing coordinates. For the pilot, finish the original C1 audit first, then migrate the data, then survey. The map tables extend the original tasks.

**Planning assumption.** These assignments follow file boundaries. No prior individual expertise or commit history was assumed. Allow roughly 2, 3, 3 and 2 focused sessions per person respectively. Schedule the field visit early. If the survey takes longer, pair Akash with Achira and let Ashen handle the offline smoke test. Keep ownership clear even when pairing.

### Before editing the linked repository

1. Ashen confirms the shared repository and default branch. Everyone starts from the same revision. Compare the files below with that revision first. The map pilot starts from the existing browser graph on the shared revision.
2. Use one branch per package, such as `phase-2/achira-back-gate`. Work in parallel within a phase. Open a pull request with the package ID, files changed, test results and one screenshot or response example where relevant.
3. Review in a circle. Ashen reviews Dinol, Dinol reviews Nivini, Nivini reviews Akash, Akash reviews Achira, and Achira reviews Ashen. Run the combined checks after merging.
4. Use fictional staff and a disposable database. Keep secrets, exact personal locations and real staff records out of screenshots, commits and test fixtures.

### Shared decisions that prevent merge conflicts

| Area | Agreement |
|---|---|
| Paths | All paths below are relative to the repository root. **New** means create the file. Search by method name because line numbers will move. |
| Browser | Keep the existing classic script tags. Nivini owns `index.html` and `style.css` except Dinol's `#tab-staff` block and Akash's `#tab-map` block and service worker registration. Ashen owns `app.js` and dependency files. |
| Map | Ashen maintains the map build scripts and regenerates `js/CampusData.js`. Achira owns the source point and path layers, `CampusEdge.js`, `CampusGraph.js` and `MapManager._buildGraph()`. Akash owns the remaining map methods and `MapSearch.js`. Nivini owns the building layer and the search changes in N3. Coordinate shared file edits before merging. |
| Location IDs | Use strings throughout. `"0"` is University Grounds, `"6"` is Library, `"21"` is Main Gate, `"23"` is Back Gate. IDs starting with `road_node_` are internal. CSE shares `"9"` with Sumanadasa. |
| Data | Edit `data/campus/*.geojson` after migration. The generated `js/CampusData.js` supplies routing, named places and footprints. Directory entries enrich those IDs. MongoDB stores accounts and staff. Do not mix IDs from the separate seeded map into the browser graph. |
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
               paths: window.campusPaths, buildings: window.campusBuildings, CampusGraph, CampusEdge, CampusNode };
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

### Map work 1 of 4 — Establish the survey and editing workflow

Start with **Main Gate (21) → Library (6)**. Include both approaches and the actual public door. Survey **Back Gate (23)** separately. Plan one extra paired field session and one integration session for the pilot. Expand to the other destinations in batches only after a second person can repeat this process.

| Owner | Work alongside the original task | Deliverable and review |
|---|---|---|
| Ashen · A1 | Create the two [map tools](#map-tools), run the one-time migration on a clean branch, then run the build and check. | Commit the three source layers, scripts and generated JS together. Achira checks 184 points and 192 paths. |
| Nivini · N1 | Prepare `docs/place-register.md` with ID, official label, aliases, public door, sign text and verification status. Keep existing IDs even if coordinates move. | Match all 24 destinations, including CSE at node 9. Review with Dinol. |
| Achira · C1 | Save the original graph audit before migration. Mark the gate, route choices, crossings, changes of level and disconnected sections on a working copy. | Give Akash a survey route and the IDs to inspect. Repeat C1 after migration. |
| Akash · K1 | Capture current desktop and phone screenshots at zoom 17 and 19. Mark decorative map layers separately from the routing graph. | Give Nivini a list of overlapping labels, misleading lines and markers that appear inside buildings. |
| Dinol · D1 | Prepare `docs/map-observations.md` using the [field template](#map-survey). Record source permissions and ensure all sheets omit personal location data. | Check one sample observation with Ashen. Keep staff records out of map files. |

**Map checkpoint** — On the pilot branch run the graph audit before and after the conversion. Named IDs, endpoint pairs and the known Back Gate failure should match. Coordinate order must be correct. Keep unverified paths labelled unknown. Merge the C3 access handling and K3 styling with the new data before presenting the map to users.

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

**Edit** `data/campus/points.geojson` and `data/campus/paths.geojson`. **New** `docs/path-survey.md`.

- [ ] In the audit, find the component attached to `"23"` via `road_node_46`. Walk from Back Gate toward the connected paths with Akash. Check the junction from both directions. Do not connect the nearest coordinate across a wall, fence or closed gate.
- [ ] Use this table for each checked segment. Keep photos free of identifiable people. Record campus restrictions, stairs, entrance access, ramps, slope concerns and surface condition.

| From ID | To ID | Observed connection | Access evidence | Checked by / date | Follow-up |
|---|---|---|---|---|---|
| `23` | `road_node_46` | Existing data link | Pending survey | — | Check gate and next junction |

- [ ] Use the [GeoJSON procedure](#map-survey). Draw bends as LineString vertices and actual junctions as new road points. Split incident lines at each junction, then run `node tools/build-map.cjs`. The graph creates the reverse link. Keep source files and generated output together.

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

### Map work 2 of 4 — Survey, draw and review the pilot

Walk in pairs using the [survey and QGIS instructions](#map-survey). Record the date and source for every change. Keep existing features beyond the pilot in the source layers.

| Owner | Field and editing work | Deliverable and review |
|---|---|---|
| Ashen · A2 | Check the proposed edits against current IDs. Coordinate a single merge of points, paths and buildings before rebuilding. | Review changed counts and a small diff of endpoint IDs. Reject unexplained deletions. |
| Nivini · N2 | With Dinol, identify the public Library entrance and signs. Draw the verified footprint and capture alternate names. | Own `buildings.geojson`. Give Achira the door coordinates and ID before connecting paths. |
| Achira · C2 | With Akash, walk the pilot and Back Gate approaches. Edit `points.geojson` and `paths.geojson`. Split at actual junctions and changes of access. | Snap line endpoints to reviewed points. Record a missing or closed connection explicitly in the survey. |
| Akash · K2 | Independently trace major bends, crossings and stair segments. Compare each route on the map against the direction walked. | Annotate `docs/path-survey.md` with segment IDs, screenshots and corrections. Send geometry changes to Achira. |
| Dinol · D2 | Check public entry hours, barriers and door IDs with Nivini. Reconcile notes against place IDs used in public staff profiles. | Record unresolved entrances and disputed access claims. Withhold verification until evidence agrees. |

**Map checkpoint** — Demonstrate a continuous route to a surveyed door and inspect the return journey. If access cannot be confirmed, document the gap and keep that segment out of verified mode. No invented shortcut to make the tests pass.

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

**Edit** `data/campus/paths.geojson`, `js/CampusEdge.js`, `js/CampusGraph.js`, `js/MapManager.js` inside `_buildGraph` and `tests/graph.test.cjs`.

- [ ] The map builder exports paths as `[fromId, toId, access, coords]`. Set access explicitly in the source. Older two-field arrays default to `"unknown"` in the browser. Use `"stairs"` for verified stairs, `"blocked"` for other wheelchair barriers and `"verified"` only for surveyed suitable segments. Omit paths closed to everyone from the routable graph. Do not mark an unvisited path verified to force a result.
- [ ] Add a sixth constructor parameter to `CampusEdge` after `coords = null`. For compatibility use `access = isAccessible ? "verified" : "unknown"`. Set `this.access = access` and `this.isAccessible = access === "verified"`. In `CampusGraph.addEdge` pass `edge.access` after `reverseCoords` when constructing the reverse edge.
- [ ] In `MapManager._calcDistance()` change `return Math.floor(R * c);` to `return R * c;`. In `_buildGraph()` replace **both** the old `const dist` line and the line creating the edge inside the node check. Sum every bend and round once per edge. Existing `CampusGraph.addEdge()` already reverses coordinates. Preserve the sixth access argument on reverse edges.

```js
const coords = path[3] || [[nodeA.lat,nodeA.lng],[nodeB.lat,nodeB.lng]];
let metres = 0;
for (let i=1; i<coords.length; i++) {
  metres += this._calcDistance(...coords[i-1], ...coords[i]);
}
const dist = Math.max(1, Math.round(metres));
const access = path[2] ?? 'unknown';
if (!['verified','stairs','blocked','unknown'].includes(access)) {
  throw new Error('Unexpected path classification ' + access);
}
this.graph.addEdge(new CampusEdge(fromId, toId, dist, access === 'verified', coords, access));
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

### Map work 3 of 4 — Connect map geometry to the app

| Owner | Implementation | Acceptance check |
|---|---|---|
| Ashen · A3 | Add [build commands](#map-tools) to `package.json`. Rebuild before the server starts during development and restart it after map changes so the D2 adapter sees current IDs. | A stale generated file fails `npm run map:check`. The staff API and browser agree on the Library ID. |
| Nivini · N3 | Add [alias lookup](#map-ui) to directory and map search. Provide a keyboard route to the same destination as a polygon click. | Searching CSE, Sumanadasa or a verified alternate name finds the corresponding place without listing junctions. |
| Achira · C3 | Use the revised C3 implementation below for curved paths, reverse geometry and distance. Keep the access classification for each direction. | A bent path is longer than its direct chord. The reverse trip follows the same bends in reverse order. |
| Akash · K3 | Install [Leaflet layers](#map-ui) for buildings and doors. Add a legend for verified, unknown, stairs and other barriers. | Building clicks set the right destination. Switching off buildings leaves routing intact and route lines visible. |
| Dinol · D3 | Use [map integrity tests](#map-tests) to verify door IDs and staff destinations. Recheck privacy before moving the map to a lecturer. | Fresh staff location, directory item and polygon all lead to the same ID. Hidden or expired staff have no route action. |

**Map checkpoint** — Run the integrated demonstration with a mock lecturer at the Library, then repeat as a guest using search. Test both directions and both modes. Confirm the app never substitutes an ordinary path when verified mode fails.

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
- [ ] Explain Dijkstra with one traced example. Include initialization, relaxation, predecessor reconstruction, positive distances and the unreachable case. The current code sorts an array repeatedly and scans the edge array in `getNeighbours`. Discuss those costs explicitly. Do not claim the complexity of a heap implementation. Explain why rounding happens once per graph edge after adding all bends.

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

### Map work 4 of 4 — Field acceptance and handover

| Owner | Final work | Evidence required |
|---|---|---|
| Ashen · A4 | Rebuild from a clean checkout. Compare the generated file, test output and approved source layers. Document the revision and rollback procedure. | `docs/map-release.md` with commit, survey date, counts, gaps and review signatures. |
| Nivini · N4 | Ask someone unfamiliar with the pilot to find the door using a phone, then repeat with keyboard controls. | Record wrong turns, unreadable signs, time to choose a destination and a retest for each correction. |
| Achira · C4 | Rewalk both pilot directions with a second reviewer. Compare displayed distance against an independent measurement. Check routes for fence crossings and missed turns. | Attach the [acceptance table](#map-release), graph coverage and justification for every unavailable segment. |
| Akash · K4 | Test layer controls, GPS denied, missing base tiles, high contrast, rotation and route reset. | Save phone and desktop evidence. Confirm an unavailable background never appears as proof of a clear path. |
| Dinol · D4 | Run the map tests on the release branch. Verify staff links after an entrance moves and confirm there are no names of real staff or device traces in the layers. | Submit a negative test report for missing IDs, invalid geometry, stale output and private location actions. |

**Map checkpoint** — Release only the surveyed coverage as verified. Publish unresolved locations with their limitations. Repeat this workflow by campus area until all 24 original destinations have a recorded outcome.

<a id="map-survey"></a>
## Campus map handbook

**Scope** — Outdoor pedestrian routes to public entrances. Building outlines provide context. A route ends at a mapped door, gate or outdoor meeting point. The pilot does not provide indoor directions, floor routing or automatic turn-by-turn navigation.

**Editing flow** — Field observations → reviewed GeoJSON layers → generated `js/CampusData.js` → graph, Leaflet, directory and public staff destinations. The browser keeps its existing script order. The generated file contains only static assignments so the existing C1 helper and D2 adapter can still read it.

### Field sheet and survey method

Copy this header into `docs/map-observations.md`. One row represents one observation. These examples are pending checks from the current graph.

| Item | Existing link | Observed public access | Coordinates and reported GPS accuracy | Surface, stairs, slope, width, hours | Source / date / reviewer | Decision |
|---|---|---|---|---|---|---|
| Main Gate | `21 ↔ road_node_139` | Pending | — | — | — | Unknown |
| Library | `6 ↔ road_node_98` | Pending | — | — | — | Unknown |
| Back Gate | `23 ↔ road_node_46` | Pending | — | — | — | Unknown |

1. **Prepare.** Use campus plans the team has permission to reuse or your own survey. Record source, permission, date and attribution. Retain the existing map attribution. Do not commit private plans, photos with identifiable people or raw GPS histories.
2. **Walk and mark.** Record coordinates at the public threshold, junctions, crossings, turns and changes of access. Record the device accuracy and repeat uncertain readings. Compare with signs and visible features. If uncertainty spans two possible paths, recheck in person before drawing a connection.
3. **Check access separately.** Record stairs, ramps, steep slopes, narrow sections, kerbs, gates, surface and opening restrictions. Ask the relevant campus office or access reviewer to confirm suitability where needed. A missing report of stairs alone cannot justify verified access. `unknown` stays available only for ordinary walking on an otherwise known public link. Remove closed, restricted or unconfirmed walking links from the routable layer and record them in the field sheet.
4. **Review.** One person draws, the second walks the result without coaching. Resolve conflicting observations before verification. If a building has several doors, use one confirmed primary public door for the existing ID. Record alternatives for later review. Never join separate doors through an assumed indoor corridor.

### GeoJSON editing in QGIS

After Ashen runs the initializer, open the points and paths layers in a local QGIS project. Use a working copy or a local GeoPackage for editing. Create a new Polygon layer for buildings if the empty collection has no geometry type. Save only the reviewed exports under `data/campus/`.

| File | Geometry and required text fields | Meaning |
|---|---|---|
| `points.geojson` | Point · `id, name, kind, aliases, info, source, checked` | Preserve original numeric IDs as strings. `kind` is `place`, `gate`, `entrance` or `junction`. Internal `road_node_…` IDs have blank names. Separate aliases with a vertical bar. |
| `paths.geojson` | LineString · `id, from, to, access, source, checked, note` | One two-way link per endpoint pair. Draw from the first point to the second. Use `unknown`, `verified`, `stairs` or `blocked`. Here `blocked` means an observed wheelchair barrier on an ordinary walkable link. |
| `buildings.geojson` | Polygon · `id, name, entry, source, checked` | Stable building ID such as `b_library`. `entry` points to a surveyed `entrance` ID. Keep holes for courtyards. |

- [ ] Export **WGS 84, EPSG:4326**, 2D, UTF-8, GeoJSON FeatureCollection. Use the same precision for every layer, for example seven decimal places. Precision controls rounding, not measurement accuracy. Coordinates in files are `[longitude, latitude]`. The builder converts lines once for Leaflet. Polygon coordinates stay in GeoJSON order.
- [ ] Set ID and endpoint fields to text before editing. Enable vertex snapping to points. Move a point and its incident line ends together. Draw intermediate vertices for bends. Split a line at a real junction or access change, use a new unique `road_node_` point and remove the original unsplit edge. A bridge crossing a lower path needs no shared node unless there is an actual connection.
- [ ] For two routes between the same endpoints, introduce a distinct intermediate point on each route. For a one-way restriction exclude the link until directed edges are supported. Use new stable IDs for new features. Never renumber an existing building.
- [ ] Draw building outlines from approved sources, close each outer ring, check for self-intersection and inspect whether the door lies on the correct side. Use QGIS geometry validation and visually inspect route crossings. The script checks structure and endpoint equality, and cannot validate physical access or polygon topology.
- [ ] Set `source` to an observation or approved plan reference and `checked` to `YYYY-MM-DD` for gates, entrances, buildings and classified paths. Give every classified path a field note. Do not attach credentials or staff details. Export **all** features of each edited layer. Check unknown fields were preserved before replacing a source file.

<a id="map-tools"></a>
## Map tools for Ashen and Achira

### A1 · One-time conversion

Create `tools/init-map.cjs`. Run `node tools/init-map.cjs` **once**, before editing the layers. Start from a clean Git revision. The script refuses to overwrite existing layer files. If someone already ran it, pull their committed layers and skip this step. The initial polygons collection is intentionally empty.

```js
// tools/init-map.cjs
const fs = require('node:fs');
const vm = require('node:vm');
const data = { window: {} };
vm.runInNewContext(fs.readFileSync('js/CampusData.js', 'utf8'), data);
const { campusPlaces, campusPaths, campusBuildings } = data.window;
if (campusBuildings) throw Error('Already migrated');
const dir = 'data/campus';
fs.mkdirSync(dir, { recursive: true });
function feature(type, coordinates, properties) {
  return { type: 'Feature', properties, geometry: { type, coordinates } };
}
const points = campusPlaces.map(({ lat, lng, id, name, aliases, info }) =>
  feature('Point', [lng, lat], {
    id, name, aliases: (aliases || []).join('|'), info: info || '',
    kind: name ? 'place' : 'junction', source: 'legacy', checked: ''
  }));
const xy = new Map(points.map(p => [p.properties.id, p.geometry.coordinates]));
const paths = campusPaths.map(([from, to, access, shape], i) =>
  feature('LineString', shape ? shape.map(([lat, lng]) => [lng, lat]) :
    [xy.get(from), xy.get(to)], {
      id: 'walk_' + (i + 1), from, to, access: access || 'unknown',
      source: 'legacy', checked: '', note: ''
    }));
for (const [name, features] of Object.entries({ points, paths, buildings: [] })) {
  const json = JSON.stringify({ type: 'FeatureCollection', features }, null, 2);
  fs.writeFileSync(dir + '/' + name + '.geojson', json + '\n', { flag: 'wx' });
}
console.log(points.length, 'points and', paths.length, 'paths');
```

### A1 and A3 · Validate and generate the browser data

Create `tools/build-map.cjs`. Run `node tools/build-map.cjs` after every export. This replaces the generated JS only after checking the source. The coordinate guard matches the bounds already used in `MapManager._initMap()`. Review both sets of bounds before expanding campus coverage.

```js
// tools/build-map.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
function read(file, type) {
  const fc = JSON.parse(fs.readFileSync('data/campus/' + file + '.geojson', 'utf8'));
  assert.equal(fc.type, 'FeatureCollection');
  assert.ok(Array.isArray(fc.features));
  const seen = new Set();
  for (const f of fc.features) {
    const id = f.properties?.id;
    assert.ok(typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id) &&
      !seen.has(id), file + ' missing or repeated ID ' + id);
    seen.add(id);
    assert.equal(f.type, 'Feature');
    assert.equal(f.geometry?.type, type, id);
  }
  return fc.features.sort((a,b) => a.properties.id < b.properties.id ? -1 : a.properties.id > b.properties.id ? 1 : 0);
}
function position(pair, id) {
  assert.ok(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite), id);
  const [x,y] = pair;
  assert.ok(x >= 79.897 && x <= 79.906 && y >= 6.792 && y <= 6.801,
    id + ' outside existing map bounds or reversed coordinates');
  return pair;
}
function evidence(p) {
  assert.ok(p.source?.trim() && p.source !== 'legacy' &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.checked) &&
    Number.isFinite(Date.parse(p.checked)) &&
    new Date(p.checked).toISOString().slice(0,10) === p.checked,
    p.id + ' needs dated evidence');
}
const points = new Map();
const places = read('points','Point').map(f => {
  const p = f.properties;
  const [lng,lat] = position(f.geometry.coordinates,p.id);
  const junction = p.id.startsWith('road_node_');
  assert.ok(junction ? p.kind === 'junction' && !p.name :
    /^\d+$/.test(p.id) && ['place','entrance','gate'].includes(p.kind) &&
    p.name?.trim() && !/[<>&]/.test(p.name), 'Invalid point ' + p.id);
  if (['entrance','gate'].includes(p.kind)) evidence(p);
  points.set(p.id,[lng,lat]);
  return { id:p.id, name:p.name || '', lat, lng, kind:p.kind,
    aliases:(p.aliases || '').split('|').map(s=>s.trim()).filter(Boolean),
    info:p.info || '' };
});
for (let i=0; i<24; i++) assert.ok(points.has(String(i)), 'Missing original ID ' + i);
const seen = new Set();
const paths = read('paths','LineString').map(f => {
  const p = f.properties;
  const { id, from, to, access } = p;
  const key = [from,to].sort().join('|');
  assert.ok(points.has(from) && points.has(to) && from !== to &&
    !seen.has(key), 'Invalid or duplicate connection ' + id);
  seen.add(key);
  assert.ok(['unknown','verified','stairs','blocked'].includes(access), id);
  if (access !== 'unknown') {
    evidence(p);
    assert.ok(p.note?.trim(), 'Missing observation ' + id);
  }
  const c = f.geometry.coordinates;
  assert.ok(c.length >= 2, id);
  assert.deepEqual(c[0],points.get(from),id + ' start');
  assert.deepEqual(c.at(-1),points.get(to),id + ' end');
  const coords = c.map((pair,i) => {
    const [lng,lat] = position(pair,id);
    if (i) assert.notDeepEqual(pair,c[i-1],id + ' repeated vertex');
    return [lat,lng];
  });
  return [from,to,access,coords];
});
assert.ok(paths.length, 'Empty path layer');
const features = read('buildings','Polygon').map(f => {
  const p = f.properties;
  evidence(p);
  const entry = places.find(x => x.id === p.entry);
  assert.ok(entry?.kind === 'entrance' && p.name?.trim(), 'Check door ' + p.id);
  const rings = f.geometry.coordinates;
  assert.ok(rings.length > 0,p.id);
  for (const ring of rings) {
    assert.ok(ring.length >= 4,p.id);
    ring.forEach(pair => position(pair,p.id));
    assert.deepEqual(ring[0],ring.at(-1),p.id);
  }
  return { type:'Feature', geometry:f.geometry,
    properties:{ id:p.id, name:p.name, entry:p.entry } };
});
const layers = { campusPlaces:places, campusPaths:paths,
  campusBuildings:{ type:'FeatureCollection', features } };
const output = '// Generated by tools/build-map.cjs. Edit data/campus only.\n' +
  Object.entries(layers).map(([key,value]) =>
    'window.' + key + ' = ' + JSON.stringify(value,null,2) + ';\n').join('');
const target = 'js/CampusData.js';
if (process.argv.includes('--check')) {
  assert.ok(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n') === output,
    'Stale map. Run node tools/build-map.cjs');
} else fs.writeFileSync(target,output);
console.log(places.length, 'nodes,', paths.length, 'paths,', features.length, 'buildings');
```

Merge the following entries into A1's `scripts` object in `package.json`. Keep `test` and `seed:demo`. Commit the tools, three source files and generated JS in the same pull request. Run `map:check` **before** `npm start` when verifying a checkout because `prestart` rebuilds it.

```json
"map:build": "node tools/build-map.cjs",
"map:check": "node tools/build-map.cjs --check",
"prestart": "npm run map:build"
```

```powershell
npm run map:check
npm run map:build
npm test
git diff --stat
```

When editing layers, run `map:build` **before** `map:check`. Direct `node server.js` and `node --watch server.js` launch commands skip npm's prestart hook. Run the build first, restart the server and refresh the browser after a data change. If two map branches conflict, reconcile the source features by ID, then regenerate the JS once.

<a id="map-ui"></a>
## Search and map layers

### N3 · Find names and aliases without changing IDs

In `js/MapSearch.js` inside the constructor, directly after setting `this.graph`, add the following index. Use the same index in `DirectoryManager` or share a small helper. Add `CSE` as an alias of `9` in the points layer after checking the directory. The canonical destination stays Sumanadasa.

```js
this.searchNames = new Map(window.campusPlaces
  .filter(p => p.name && !p.id.startsWith('road_node_'))
  .map(p => [p.id, [p.name, ...(p.aliases || [])].join(' ').toLowerCase()]));
```

In `_onType()` replace the current `node.label.toLowerCase().includes(term)` condition with `this.searchNames.get(node.id)?.includes(term)`. In `_showSuggestions()` replace the empty-result branch with the following. Remove the existing user-built regular expression, highlighted HTML and `li.innerHTML` template. Preserve the existing distance calculation, click handler and list append.

```js
if (matches.length === 0) {
  const empty = document.createElement('li');
  empty.textContent = 'No places found for ' + term;
  this.suggestions.append(empty);
  this.suggestions.style.display = 'block';
  return;
}
```

```js
// Inside matches.forEach, immediately after distText is computed
const choice = document.createElement('button');
choice.type = 'button';
choice.textContent = node.label + ' · ' + distText + ' from map centre';
li.append(choice); // native button click bubbles to the existing li handler
```

Test `CSE`, `Library`, `[`, an unmatched name and a cleared input. The suggestion distance describes the view centre. Only the calculated route bar shows walking distance.

### K3 · Draw footprints under the route and mark public doors

In `js/MapManager.js` call `this._addCampusLayers()` immediately after `this._initMap()` and before `this._addMarkers()`. Paste this method inside `MapManager`. It uses K3's `prepareDestination` and leaves existing route markers in place. A polygon click selects its entrance. The existing dropdown supplies keyboard access.

```js
_addCampusLayers() {
  const pane = this.map.createPane('campusFootprints');
  pane.style.zIndex = '350';
  const buildings = L.geoJSON(window.campusBuildings || {
    type: 'FeatureCollection', features: []
  }, {
    pane: 'campusFootprints',
    style: { color:'#244764', weight:1.5, fillColor:'#9dc4dd', fillOpacity:0.55 },
    onEachFeature: (feature, layer) => {
      const { name, entry } = feature.properties;
      const label = document.createElement('span');
      label.textContent = name + ' · Select entrance';
      layer.bindTooltip(label);
      layer.on('click', () => this.prepareDestination(entry));
    }
  }).addTo(this.map);
  const doors = L.layerGroup();
  for (const p of window.campusPlaces.filter(p => p.kind === 'entrance')) {
    L.circleMarker([p.lat,p.lng], {
      radius:13, color:'#005a4f', weight:3, fill:false, interactive:false
    }).addTo(doors);
  }
  doors.addTo(this.map);
  L.control.layers({}, {
    'Building outlines': buildings, 'Entrance rings': doors
  }, { position:'bottomleft', collapsed:true }).addTo(this.map);
}
```

In `_drawAllEdges()` define this lookup before the edge loop. Replace the current two-colour style with `{ ...styles[edge.access || 'unknown'], weight: 2, opacity: 0.75 }` as the second argument to `L.polyline`. Keep the selected route thicker. Replace the old binary tooltip with the actual status. Use `edge.access === 'stairs'` when populating `stairLines`.

```js
const styles = {
  verified: { color:'#11754b', dashArray:null },
  unknown:  { color:'#566575', dashArray:'2 6' },
  stairs:   { color:'#b45309', dashArray:'7 4' },
  blocked:  { color:'#933266', dashArray:'10 3 2 3' }
};
```

Under `#visual-map-placeholder` in `index.html` add a visible text key. Keep the control for showing stairs separate from the route mode switch.

```html
<details id="map-key" open>
  <summary>Map key</summary>
  <p>Blue outline = building. Green ring = surveyed public door.</p>
  <p>Solid green = verified access. Grey dots = unchecked access.
     Orange dashes = stairs. Purple dash-dot = other barrier.</p>
  <p>A thick line shows your selected route. Hiding stairs changes the display only.</p>
</details>
```

<a id="map-tests"></a>
## Dinol and Achira · Regression tests

Create `tests/map.test.cjs` after C3. The C1 helper above already includes the building layer. Run `node --test tests/map.test.cjs` from the project root. The footprint test deliberately fails while the pilot layer is empty. Use a separate pilot branch until a real building and its entry have been reviewed. If Main Gate is confirmed closed, record the closure and substitute another surveyed open gate in the reachability test.

```js
// tests/map.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const loadGraph = require('./graph-helper.cjs');
const { execFileSync } = require('node:child_process');

test('generated JS matches reviewed layers', () => {
  execFileSync(process.execPath, ['tools/build-map.cjs','--check']);
});

test('every path preserves both directions and its classification', () => {
  const { graph, paths } = loadGraph();
  for (const [from,to,access,coords] of paths) {
    const a = graph.getNeighbours(from).find(e => e.to === to);
    const b = graph.getNeighbours(to).find(e => e.to === from);
    assert.ok(a && b, from + ' to ' + to);
    assert.equal(a.access, access);
    assert.equal(b.access, access);
    assert.equal(a.isAccessible, access === 'verified');
    assert.equal(b.isAccessible, a.isAccessible);
    assert.ok(a.distance > 0);
    assert.equal(a.distance, b.distance);
    assert.deepEqual(Array.from(a.coords), Array.from(coords));
    assert.deepEqual(Array.from(b.coords), Array.from(coords).reverse());
  }
});

test('each building has a connected public entrance', () => {
  const { graph, places, buildings } = loadGraph();
  assert.ok(buildings.features.length, 'Pilot footprint still missing');
  for (const {properties: p} of buildings.features) {
    const entry = places.find(x => x.id === p.entry);
    assert.equal(entry?.kind, 'entrance', p.id);
    assert.ok(graph.getNeighbours(entry.id).length, p.id);
    assert.ok(graph.dijkstra('21',entry.id,false), 'Check Main Gate to ' + p.id);
  }
});
```

**Negative checks on a disposable copy** — Change one input at a time. Run `node tools/build-map.cjs` and expect a nonzero exit for swapped coordinates, a nonexistent endpoint, a duplicate link in reverse, an unclosed footprint, or a classified path with no dated observation. Restore the input between checks. For stale output, change a valid alias and run `--check` before rebuilding. Confirm the check passes again after the rebuild. Keep synthetic examples out of the actual campus layers.

<a id="map-release"></a>
## Field acceptance and future corrections

| Scenario | Pass condition | Evidence |
|---|---|---|
| Main Gate ↔ Library | Correct side of road, actual gate and door, same shape in reverse for two-way paths | Walk log and annotated screenshot |
| Back Gate | Confirmed walkable connection or explicit unavailable state with reason | Survey ID and C1 count |
| Mandatory stairs | Verified mode takes a checked detour or reports no verified route | Segment IDs and results in both modes |
| Bend or bridge | Line follows the bend. Crossing lines without a junction cannot exchange routes | Enlarged map detail and graph test |
| Door selection | Footprint, keyboard dropdown, staff action and directory resolve to the same ID | Short recording with fictional staff |
| Distance | Compare with an independently measured walk. Investigate differences over 10% or 15 m, whichever is larger | Record reference method, both measurements and explanation |
| Return visit | A second student reaches the correct entrance without coaching | Reviewer, date and open issues |

The distance threshold is a proposed review trigger. Any wall crossing, unsafe shortcut, false access claim or wrong entrance blocks sign-off regardless of distance accuracy. Track **named places checked / total**, **footprints with confirmed doors**, **verified segments / total**, **unknown segments** and **reachable pairs in each mode**. Report the survey date beside the figures.

**Maintenance** — Log the feature ID and observed issue, verify it with a second person, edit the source feature, rebuild and rerun the checks. Recheck affected staff and directory IDs. Include a small before/after view in the pull request. For a temporary closure remove the affected link from routing, record its ID and review date in the field sheet, and restore it only after rechecking. If a release is wrong, revert the reviewed map change together with its generated output on a new branch and rerun the same checks.

<a id="demo"></a>
## Final demo and sign-off

| Presenter | Show on screen | Explain |
|---|---|---|
| Ashen | Start app, check health, log in as student | Startup, authentication and integration |
| Nivini | Search CSE, inspect rooms, choose a destination by keyboard | Directory data, UI state and accessible controls |
| Achira | Show the pilot survey, Back Gate audit and synthetic detour test | Graph, strategy choice and field limitations |
| Akash | Select a building footprint and route to its door, toggle modes, clear and retry | Shared rendering and the difference between hiding stairs and filtering routes |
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
