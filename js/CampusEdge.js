// ============================================================
// CampusEdge.js
// Represents a walking path between two campus buildings
// ============================================================

class CampusEdge {
 
    // isAccessible — false if path has stairs (wheelchair inaccessible)
   
    constructor(from, to, distance, isAccessible, coords = null,
                access = isAccessible ? 'verified' : 'unknown') {
        this.from         = from;
        this.to           = to;
        this.distance     = distance;
        this.access       = access;
        this.isAccessible = access === 'verified';
        this.coords       = coords;
    }
}