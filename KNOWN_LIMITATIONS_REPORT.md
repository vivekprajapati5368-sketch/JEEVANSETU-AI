# JEEVANSETU AI – Known Limitations & Real-World Deployment Considerations

**Platform**: JEEVANSETU AI  
**Scope**: Production-Ready Prototype & Municipal Integration Foundation  
**Date**: November 2026  

---

## 1. Municipal Traffic Signal Control (ATCS / ITMS)
- **Current State**: JEEVANSETU AI features a functional **Simulated Green Corridor Interface** for traffic police officers to review emergency routes and toggle corridor statuses (`GREEN_CORRIDOR_ACTIVE`, `CLEARED`, `CONGESTED`).
- **Limitation**: Direct hardware-level physical traffic light switching requires integration with municipal Adaptive Traffic Control Systems (such as CoSiCoSt, SCATS, or Sydney Coordinated Adaptive Traffic System) operated by state police departments.
- **Remediation**: The backend includes standardized REST webhook hooks (`/api/traffic/alerts/{id}/clearance`) ready for immediate plug-and-play binding to municipal smart city ITMS APIs once formal security clearances are granted.

---

## 2. Speech Recognition & Microphone Permissions
- **Current State**: Utilizes the modern browser **Web Speech API** for zero-cost, zero-latency multi-lingual emergency voice transcription in Hindi, English, and Bengali.
- **Limitation**: In strict enterprise environments or browsers with disabled microphone permissions, speech capture cannot initialize.
- **Remediation**: The system provides an instant text fallback directly inside the Voice Assistant modal, and the manual One-Tap Emergency SOS form requires zero audio permissions.

---

## 3. High-Traffic Tile Rendering (OpenStreetMap)
- **Current State**: OpenStreetMap (OSM) public tile servers deliver high-fidelity maps with zero billing or credit cards.
- **Limitation**: OSM public tile servers enforce standard fair-use usage policies and should not receive tens of millions of commercial tile requests per day from a single IP.
- **Remediation**: For national-scale municipal deployments, a dedicated self-hosted tile cache server (e.g., using TileServer GL or OpenMapTiles with Docker) can be plugged in by changing a single tile URL string in `LeafletMap.tsx`.

---

## 4. Government e-RaktKosh API Access
- **Current State**: Features a complete, compliant blood bank inventory management system reflecting real-world blood availability across all 8 blood groups in Delhi NCR.
- **Limitation**: Official write-access to the National Health Mission's e-RaktKosh central database requires state medical council MOUs and government VPN white-listing.
- **Remediation**: Database schemas are aligned with e-RaktKosh API schemas to enable simple bi-directional sync upon institutional onboarding.
