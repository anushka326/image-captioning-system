const dropArea = document.getElementById("drop-area");
const inputFile = document.getElementById("inputbtn");
const removeImageButton = document.getElementById("rmv-img-btn");
const captionDiv = document.getElementById("caption");
const feedback = document.getElementById("feedback");
let mediaStream;
let captureTimeout;
let audioContext;
let file;

if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  document.getElementById('cameraButton').disabled = true;
  feedback.textContent = "Camera not supported in this browser";
}

// Open file picker when the Browse button is clicked
function browseBtnCLicked() {
  inputFile.click();
}

// Handle file selection via input element
function inputChanged() {
  file = inputFile.files[0];
  dropArea.classList.add("active");
  showFile(file);
}

// Handle drag over event
function dragOver(event) {
  event.preventDefault();
  dropArea.classList.add("active");
  dropArea.querySelector("header").textContent = "Release to Upload File";
  dropArea.style.backgroundColor = "#e8e8ff";
}

// Handle drag leave event
function dragLeave() {
  dropArea.classList.remove("active");
  dropArea.querySelector("header").textContent = "Drag & Drop to Upload File";
  dropArea.style.backgroundColor = "#f3f0fd";
}

// Handle file drop
function dropped(event) {
  event.preventDefault();
  file = event.dataTransfer.files[0];
  showFile(file);
}

function showFile(file) {
  captionDiv.textContent = "";
  const validExtensions = ["image/jpeg", "image/jpg", "image/png"];

  if (validExtensions.includes(file.type)) {
    const fileReader = new FileReader();
    fileReader.onload = () => {
      dropArea.innerHTML = `<img src="${fileReader.result}" alt="Uploaded Image" class="imageDiv">`;
      const imgElement = dropArea.querySelector('img');
      imgElement.style.maxWidth = '100%';
      imgElement.style.height = 'auto';
      removeImageButton.style.display = "block";
      removeImageButton.style.alignSelf = "center";
    };
    fileReader.readAsDataURL(file);
  } else {
    alert("Please upload a valid image file!");
    dropArea.classList.remove("active");
  }
}

// Remove uploaded image
function rmvButtonClicked() {
  dropArea.innerHTML = `<header>Drag & Drop or</header>`;
  
  let browseButton = document.createElement('button');
  browseButton.classList.add('btn-primary', 'btn');
  browseButton.innerText = 'Browse Image';
  browseButton.onclick = browseBtnCLicked;
  dropArea.appendChild(browseButton);

  let cameraButton = document.createElement('button');
  cameraButton.classList.add('btn', 'btn-primary');
  cameraButton.id = 'cameraButton';
  cameraButton.innerText = 'Click with Camera';
  dropArea.appendChild(cameraButton);

  removeImageButton.style.display = "none";
  file = null;
  feedback.textContent = "No image selected";
  captionDiv.textContent = ""; // Clear caption when image is removed
}

// Camera functionality

document.addEventListener('mousedown', startCameraCapture);
document.addEventListener('touchstart', startCameraCapture);
document.addEventListener('mouseup', cancelCapture);
document.addEventListener('touchend', cancelCapture);;

async function startCameraCapture(event) {
  if (event.target.id !== 'cameraButton') return;
  event.preventDefault();
  
  try {
    // Request camera access
    mediaStream = await navigator.mediaDevices.getUserMedia({ 
      video: { facingMode: "environment" },
      audio: false
    });
    
    // Create video preview
    const video = document.createElement('video');
    video.srcObject = mediaStream;
    video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    await video.play();
    
    // Update UI
    dropArea.innerHTML = '';
    dropArea.appendChild(video);
    feedback.textContent = "Camera ready. Keep holding for 3 seconds...";
    
    // Start countdown with audio feedback
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    startCountdown();
    
  } catch (error) {
    feedback.textContent = "Camera access required. Please enable permissions.";
    console.error("Camera error:", error);
  }
}


function captureImage(video, stream) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  
  // Stop camera stream
  stream.getTracks().forEach(track => track.stop());
  
  // Display captured image
  const imageUrl = canvas.toDataURL('image/jpeg');
  dropArea.innerHTML = `<img src="${imageUrl}" alt="Captured image" style="max-width:100%;">`;
  removeImageButton.style.display = "block";
  file = imageUrl;
  
  feedbackElement.textContent = "Image captured successfully!";
}

function startCountdown() {
  // Initial beep
  playTone(440);
  
  if (navigator.vibrate) navigator.vibrate(100);

  // Progress updates
  let seconds = 3;
  const countdownInterval = setInterval(() => {
    feedback.textContent = `Capturing in ${seconds}...`;
    playTone(523.25 + (3 - seconds) * 100); // Rising pitch
    if (seconds-- <= 0) clearInterval(countdownInterval);
  }, 1000);

  // Set final capture timeout
  captureTimeout = setTimeout(() => {
    captureImage();
    clearInterval(countdownInterval);
  }, 3000);
}

function captureImage() {
  const video = dropArea.querySelector('video');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  // Set canvas dimensions
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  
  // Draw video frame to canvas
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  // Convert to data URL
  const imageUrl = canvas.toDataURL('image/jpeg', 0.8);
  
  // Update UI
  dropArea.innerHTML = `<img src="${imageUrl}" alt="Captured photo" style="max-width:100%">`;
  removeImageButton.style.display = "block";
  file = imageUrl;
  
  // Audio confirmation
  playTone(880, 0.5);
  feedback.textContent = "Image captured successfully!";
  
  // Cleanup
  mediaStream.getTracks().forEach(track => track.stop());
}

function cancelCapture() {
  clearTimeout(captureTimeout);
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop());
  }
  feedback.textContent = "Generated Caption";
  playTone(220, 0.2);
}

function playTone(frequency, duration = 0.3) {
  if (!audioContext) return;
  
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.value = frequency;
  gainNode.gain.value = 0.1;
  
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

// Generate caption
function generateCaption() {
  fetch('/generate_caption', {
    method: 'POST'
  })
  .then(response => response.json())
  .then(data => {
      captionDiv.textContent = "Generated Caption: " + data.caption;
  })
  .catch(error => {
      console.error(error);
  });
}


// Speak caption
function speakCaption() {
  if (!captionDiv.textContent) {
    alert("No caption available. Please generate a caption first.");
    return;
  }
  
  const captionText = captionDiv.textContent.replace("Generated Caption: ", "");
  const speech = new SpeechSynthesisUtterance(captionText);
  window.speechSynthesis.speak(speech);
}

// Event listeners
document.getElementById("generateCaptionButton").addEventListener("click", generateCaption);
document.getElementById("speakCaptionButton").addEventListener("click", speakCaption);

// Initialize speech synthesis
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    // Voices loaded
  };
} else {
  console.warn("Speech synthesis not supported");
}