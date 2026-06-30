<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# FixMyCity

**🌐 Live Demo:** [https://fixmycity-101964605269.us-west1.run.app/](https://fixmycity-101964605269.us-west1.run.app/)

**FixMyCity** is an AI-powered civic issue reporting application designed to bridge the gap between citizens and city administration. By leveraging Google's Gemini AI, the application intelligentizes the process of reporting, analyzing, and resolving local civic issues.

## 🚀 Key Features

### 🏢 Citizen Reporting & Gamification
* **AI-Powered Issue Reporting:** Citizens can report issues by uploading photos and optional voice memos. The built-in AI vision model automatically detects the issue type, assesses severity (Critical/Medium/Low), and assigns it to the appropriate city department.
* **Semantic Deduplication:** When a report is filed, the app uses text embeddings (`text-embedding-004`) to semantically search the local registry and detect duplicate reports within the same geolocation, avoiding redundant dispatches.
* **Civic Hero Leaderboard:** A gamified leaderboard that ranks top-contributing citizens based on their total reported issues, upvotes from the community, and active participation.
* **Automated Complaint Letters:** Automatically drafts professional, formal complaint letters to specific city departments based on the AI-extracted details.

### 🏛️ Administrator Triage & Resolution
* **Admin Triage Queue:** A dedicated portal for city administrators to manage issues. Includes features like bulk status updates, department-based filtering, and Service Level Agreement (SLA) tracking to ensure critical issues are addressed on time.
* **Resolution Verification (Before & After):** When an issue is marked resolved, AI vision tools can compare the original "before" photo to an uploaded "after" photo to verify if the civic issue has been adequately repaired.
* **Multi-Model Evaluation Panel:** For observability and AI transparency, admins can run parallel evaluations across multiple Gemini models (e.g., `gemini-1.5-flash`, `gemini-1.5-pro`, `gemini-2.0-flash-exp`) in real-time to compare agreement and accuracy.
* **Predictive Insights Dashboard:** A realtime analytics dashboard featuring charts on issue distributions (by severity and category) alongside AI-generated predictive insights, community hotspot identification, and risk mitigation recommendations based on recent trends.
* **Interactive Heatmaps:** View the spatial density of civic issues across an interactive map to visually identify clusters of infrastructure decay.

## 🛠️ Technology Stack

* **Frontend:** React 19, TypeScript, TailwindCSS, Vite
* **Backend:** Express.js (TypeScript), Vite Middleware for local dev, Google GenAI SDK (`@google/genai`)
* **Database & Auth:** Firebase (Firestore & Authentication)
* **Icons & UI:** Lucide React, Recharts (Charts), Framer Motion (Animations)
* **AI Models:** Gemini Vision Models, Gemini Text-Embedding-004

## ⚙️ Getting Started

### Prerequisites
* Node.js (v20+ recommended)
* A Gemini API Key
* (Optional) Firebase project and Google Maps API key for full features

### Installation

1. **Clone the repository** (or navigate to the project directory):
   ```bash
   cd fixmycity
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory and add your keys (you can use `.env.example` as a template):
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   
   # Optional: Firebase and Maps Configuration
   VITE_FIREBASE_API_KEY="your-firebase-api-key"
   VITE_FIREBASE_PROJECT_ID="your-project-id"
   VITE_GMAPS_API_KEY="your-google-maps-api-key"
   # Add other variables as seen in .env.example
   ```

4. **Run the Development Server:**
   ```bash
   npm run dev
   ```
   The application will be accessible at `http://localhost:3000`.

### Building for Production

To build the application for production:
```bash
npm run build
```
Start the production server:
```bash
npm run start
```

## 🧠 AI Capabilities In-Depth

* **Vision Analysis Pipeline:** Uses Gemini models to scan photos for hazards, categorize them securely, and extract descriptive data.
* **Heuristic Fallback:** Engineered to fallback on intelligent text-parsing heuristics and default models if API quotas are exceeded, ensuring the app remains functional under heavy load.
* **Intelligent Routing & SLAs:** Automatically routes issues to the correct department (e.g., Sanitation, Roads & Infrastructure) based on visual data, attaching estimated resolution SLA timers based on calculated severity.

## 📄 License

This project is open-source and ready for customization.
