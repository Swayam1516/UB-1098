# Disaster Management Web Application

An advanced web application to handle disaster management, including real-time alerts, SOS emergency functions, interactive live mapping, resource management, and AI-based risk predictions.

## Project Structure

- `backend/`: Node.js, Express, Socket.io, and JWT authentication.
- `frontend/`: Vanilla HTML, CSS, Bootstrap 5, Chart.js, Leaflet.js map.
- `database/`: Contains the `schema.sql` for MySQL database.

## Prerequisites

- Node.js installed (v16+)
- MySQL Server installed and running

## Setup Instructions

### 1. Database Setup

1. Open your MySQL client (e.g., phpMyAdmin, MySQL Workbench, or CLI).
2. Create a new database or run the provided schema file.
3. Import the `database/schema.sql` file to create the necessary tables structure.

### 2. Backend Setup

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd disaster-management-app/backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure the environment variables:
   - Ensure the `.env` file exists in the `backend/` directory with your database credentials. (A default one is provided but you may need to update `DB_PASSWORD` if your local MySQL root has a password).
4. Start the backend server:
   ```bash
   npm run dev
   ```
   The backend should now be running on `http://localhost:5000`. Keep this terminal window open.

### 3. Frontend Setup

The frontend uses standard HTML/CSS/JS and does not require a build step.

1. You can simply open `disaster-management-app/frontend/index.html` directly in your web browser.
2. Alternatively, for the best experience (and to allow Service Workers to function properly for offline mode), use a lightweight local server like Live Server (VS Code extension) or Python's HTTP server:
   ```bash
   cd disaster-management-app/frontend
   npx serve .
   ```
   Then open the provided local URL (usually `http://localhost:3000`) in your browser.

## Features Usage Summary

- **Authentication:** Admin, Rescue Team, Volunteer, and Citizen roles.
- **Map:** View alerts and relief camps dynamically.
- **SOS:** Click the red SOS button to broadcast your location to rescue teams.
- **Chatbot:** Click the chat icon to ask disaster-related FAQs.
