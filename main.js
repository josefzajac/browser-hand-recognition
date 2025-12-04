import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { InteractiveObject } from './objects.js';

const video = document.getElementById('webcam');
const canvas = document.getElementById('output_canvas');
const ctx = canvas.getContext('2d');
const loadingScreen = document.getElementById('loading');
const statusIndicator = document.querySelector('.status-indicator');

let handLandmarker = undefined;
let webcamRunning = false;
let lastVideoTime = -1;
let results = undefined;

// Objects
const objects = [
    new InteractiveObject(100, 100, 200, 150, 'DATA FILE 01', 'text'),
    new InteractiveObject(400, 200, 200, 150, 'EVIDENCE A', 'text'),
    new InteractiveObject(700, 150, 200, 150, 'SUSPECT PROFILE', 'text')
];

// Hand State
const handState = {
    Left: { isPinching: false, grabbedObject: null },
    Right: { isPinching: false, grabbedObject: null }
};

async function createHandLandmarker() {
    try {
        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                delegate: "GPU"
            },
            runningMode: "VIDEO",
            numHands: 2
        });
        loadingScreen.style.display = 'none';
        statusIndicator.textContent = 'SYSTEM ACTIVE';
        statusIndicator.style.background = 'rgba(0, 243, 255, 0.2)';
        startWebcam();
    } catch (error) {
        console.error("Error loading MediaPipe:", error);
        loadingScreen.textContent = "SYSTEM FAILURE: " + error.message;
    }
}

function startWebcam() {
    if (!handLandmarker) {
        return;
    }

    const constraints = { video: { width: 1280, height: 720 } };

    navigator.mediaDevices.getUserMedia(constraints).then((stream) => {
        video.srcObject = stream;
        video.addEventListener("loadeddata", predictWebcam);
        webcamRunning = true;
    }).catch(err => {
        console.error("Error accessing webcam:", err);
        loadingScreen.textContent = "CAMERA ACCESS DENIED";
        loadingScreen.style.display = 'block';
    });
}

async function predictWebcam() {
    // console.log("predictWebcam loop running"); // Commented out to avoid spam, but good for first check
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    if (lastVideoTime !== video.currentTime) {
        lastVideoTime = video.currentTime;
        results = handLandmarker.detectForVideo(video, performance.now());
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Objects
    for (const obj of objects) {
        obj.update();
        obj.draw(ctx);
    }

    // Process Hands
    if (results.landmarks) {
        for (let i = 0; i < results.landmarks.length; i++) {
            const landmarks = results.landmarks[i];
            // Mirror coordinates for screen rendering to match CSS flipped video
            const screenLandmarks = landmarks.map(p => ({ ...p, x: 1 - p.x }));

            // handedness might be missing or different order, but usually matches landmarks index
            // Safely access handedness
            const handedness = results.handedness[i] ? results.handedness[i][0].categoryName : (i === 0 ? "Left" : "Right");

            drawHandHUD(screenLandmarks);
            processHand(screenLandmarks, handedness);
        }
    }

    if (webcamRunning) {
        window.requestAnimationFrame(predictWebcam);
    }
}

function drawHandHUD(landmarks) {
    // Draw sci-fi connections
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.3)';
    ctx.lineWidth = 1;

    // Connect all points to wrist (0)
    const wrist = landmarks[0];
    for (let i = 1; i < landmarks.length; i++) {
        ctx.beginPath();
        ctx.moveTo(wrist.x * canvas.width, wrist.y * canvas.height);
        ctx.lineTo(landmarks[i].x * canvas.width, landmarks[i].y * canvas.height);
        ctx.stroke();
    }

    // Highlight fingertips
    const fingertips = [4, 8, 12, 16, 20];
    ctx.fillStyle = '#00f3ff';
    for (const idx of fingertips) {
        const p = landmarks[idx];
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, 2 * Math.PI);
        ctx.fill();
    }
}

function processHand(landmarks, handedness) {
    // Ensure we have a state for this hand
    if (!handState[handedness]) {
        handState[handedness] = { isPinching: false, grabbedObject: null };
    }
    const state = handState[handedness];

    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];

    const x1 = thumbTip.x * canvas.width;
    const y1 = thumbTip.y * canvas.height;
    const x2 = indexTip.x * canvas.width;
    const y2 = indexTip.y * canvas.height;

    const distance = Math.hypot(x2 - x1, y2 - y1);
    const midpoint = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };

    const PINCH_THRESHOLD = 50;
    const isPinching = distance < PINCH_THRESHOLD;

    // Visual feedback for pinch
    if (isPinching) {
        ctx.strokeStyle = '#bc13fe';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(midpoint.x, midpoint.y, 10, 0, 2 * Math.PI);
        ctx.fillStyle = '#bc13fe';
        ctx.fill();
    }

    if (isPinching) {
        if (!state.isPinching) {
            // Just started pinching
            // Check collision
            for (const obj of objects) {
                if (obj.checkHover(midpoint.x, midpoint.y) && !obj.isGrabbed) {
                    state.grabbedObject = obj;
                    obj.isGrabbed = true;
                    obj.grabOffset = { x: midpoint.x - obj.x, y: midpoint.y - obj.y };
                    obj.targetScale = 1.1;
                    break; // Grab only one
                }
            }
        } else {
            // Continuing to pinch
            if (state.grabbedObject) {
                const obj = state.grabbedObject;
                const newX = midpoint.x - obj.grabOffset.x;
                const newY = midpoint.y - obj.grabOffset.y;

                // Calculate velocity (simple)
                obj.velocity.x = newX - obj.x;
                obj.velocity.y = newY - obj.y;

                obj.x = newX;
                obj.y = newY;
            }
        }
        state.isPinching = true;
    } else {
        // Not pinching
        if (state.isPinching && state.grabbedObject) {
            // Just released
            state.grabbedObject.isGrabbed = false;
            state.grabbedObject.targetScale = 1.0;
            state.grabbedObject = null;
        }
        state.isPinching = false;
    }
}

createHandLandmarker();
