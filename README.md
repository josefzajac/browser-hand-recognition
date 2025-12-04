# Minority Report Interface

A web-based "Minority Report" style interface where users can use hand gestures (via webcam) to grab and move virtual objects on the screen. Built with MediaPipe and Vanilla JavaScript.

## Features

-   **Real-time Hand Tracking**: Uses MediaPipe HandLandmarker for robust skeletal tracking.
-   **Gesture Interaction**: Pinch your thumb and index finger to grab and move objects.
-   **Sci-Fi Aesthetic**: Dark mode, glassmorphism UI, and HUD-style visual feedback.
-   **Physics**: Simple momentum and friction when throwing objects.

## Prerequisites

-   Node.js (v16+)
-   A webcam

## Installation

1.  Clone the repository (or navigate to the project directory).
2.  Install dependencies:
    ```bash
    npm install
    ```

## Running the App

1.  Start the development server:
    ```bash
    npm run dev
    ```
2.  Open your browser and navigate to the URL shown (usually `http://localhost:5173`).
3.  **Allow camera access** when prompted.

## How to Use

1.  **Wait for Initialization**: The system will load the AI models ("INITIALIZING NEURAL LINK...").
2.  **Pinch to Grab**: Bring your index finger and thumb close together while hovering over a data block.
3.  **Move**: Keep pinching and move your hand to drag the object.
4.  **Release**: Separate your fingers to drop the object.

## Troubleshooting

-   **Camera Access Denied**: Ensure your browser has permission to access the camera and no other application is using it.
-   **Performance**: Enable hardware acceleration in your browser settings for best performance.
