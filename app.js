// Canvas Setup
const bgCanvas = document.getElementById('bg-canvas');
const bgCtx = bgCanvas.getContext('2d');
const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas.getContext('2d');

let width = window.innerWidth;
let height = window.innerHeight;

// Set Canvas Dimensions
function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  bgCanvas.width = width;
  bgCanvas.height = height;
  confettiCanvas.width = width;
  confettiCanvas.height = height;
}

window.addEventListener('resize', resize);
resize();

// ----------------------------------------------------
// 1. BACKGROUND FLOATING PARTICLES (AUDIO REACTIVE)
// ----------------------------------------------------
const particles = [];
const particleCount = 45;

class Particle {
  constructor() {
    this.reset();
    this.y = Math.random() * height; // Distribute initially across screen
  }

  reset() {
    this.x = Math.random() * width;
    this.y = height + Math.random() * 20;
    this.size = Math.random() * 3 + 1.2;
    this.speedY = Math.random() * 0.7 + 0.3;
    this.speedX = Math.random() * 0.6 - 0.3;
    this.alpha = Math.random() * 0.45 + 0.15;
    this.hue = Math.random() > 0.5 ? 335 : 42; // Pink / Gold mix
  }

  update(bass = 0) {
    // Particles move faster when the bass hits
    const speedMultiplier = 1 + bass * 3.5;
    this.y -= this.speedY * speedMultiplier;
    this.x += this.speedX * (1 + bass);
    
    // Smooth boundary bounce
    if (this.x < 0 || this.x > width) this.speedX *= -1;
    
    if (this.y < -15) {
      this.reset();
    }
  }

  draw(bass = 0, treble = 0) {
    bgCtx.beginPath();
    // Swell size based on bass volume
    const currentSize = this.size * (1 + bass * 0.9);
    bgCtx.arc(this.x, this.y, currentSize, 0, Math.PI * 2);
    
    // Shift color and alpha dynamically
    const shiftedHue = (this.hue + treble * 65) % 360;
    bgCtx.fillStyle = `hsla(${shiftedHue}, 85%, 72%, ${this.alpha + bass * 0.25})`;
    bgCtx.shadowBlur = currentSize * (2 + treble * 5);
    bgCtx.shadowColor = `hsla(${shiftedHue}, 85%, 72%, 0.65)`;
    bgCtx.fill();
  }
}

// Initialize Background Particles
for (let i = 0; i < particleCount; i++) {
  particles.push(new Particle());
}

// ----------------------------------------------------
// 2. CONFETTI SYSTEM
// ----------------------------------------------------
const confettiPieces = [];
const confettiColors = [
  '#ff4a86', // Rose pink
  '#ffd700', // Gold
  '#bf94ff', // Light purple
  '#ffffff', // White glow
  '#ff85a2'  // Rose gold pastel
];

class Confetti {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 8 + 4;
    this.color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
    this.speedX = Math.random() * 10 - 5;
    this.speedY = Math.random() * -12 - 5;
    this.gravity = 0.35;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 10 - 5;
    this.opacity = 1;
  }

  update() {
    this.speedY += this.gravity;
    this.x += this.speedX;
    this.y += this.speedY;
    this.rotation += this.rotationSpeed;
    this.opacity -= 0.012;
  }

  draw() {
    confettiCtx.save();
    confettiCtx.translate(this.x, this.y);
    confettiCtx.rotate((this.rotation * Math.PI) / 180);
    confettiCtx.globalAlpha = this.opacity;
    confettiCtx.fillStyle = this.color;
    confettiCtx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    confettiCtx.restore();
  }
}

function spawnConfettiExplosion() {
  const centerX = width / 2;
  const centerY = height / 2;
  for (let i = 0; i < 120; i++) {
    confettiPieces.push(new Confetti(centerX, centerY + 100));
  }
}

// ----------------------------------------------------
// 3. AUDIO REACTIVE ENGINE (WEB AUDIO API)
// ----------------------------------------------------
let audioCtx = null;
let analyser = null;
let dataArray = null;
let bassLevel = 0;
let trebleLevel = 0;
let isPlaying = false;

// Audio HTML Element
const audio = new Audio('Sirens, Logdrums.mp3');
audio.loop = true;

function initAudio() {
  if (audioCtx) return;
  // Initialize Web Audio Context
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const source = audioCtx.createMediaElementSource(audio);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64; // Small size for responsive performance
  const bufferLength = analyser.frequencyBinCount;
  dataArray = new Uint8Array(bufferLength);
  source.connect(analyser);
  analyser.connect(audioCtx.destination);
}

function updateAudioData() {
  if (!analyser) return;
  analyser.getByteFrequencyData(dataArray);
  
  // Bass range (frequencies 0 - 6)
  let bassSum = 0;
  for (let i = 0; i < 6; i++) {
    bassSum += dataArray[i];
  }
  bassLevel = (bassSum / 6) / 255; // Normalize 0 to 1
  
  // Treble range (frequencies 18 - 28)
  let trebleSum = 0;
  for (let i = 18; i < 28; i++) {
    trebleSum += dataArray[i];
  }
  trebleLevel = (trebleSum / 10) / 255; // Normalize 0 to 1
}

function playSong() {
  initAudio();
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  audio.play()
    .then(() => {
      isPlaying = true;
      document.getElementById('avatar-img').style.animationPlayState = 'running';
      document.getElementById('play-icon').innerText = '⏸️';
    })
    .catch(err => console.log("Audio play failed or blocked by browser:", err));
}

function togglePlay() {
  if (isPlaying) {
    audio.pause();
    isPlaying = false;
    document.getElementById('avatar-img').style.animationPlayState = 'paused';
    document.getElementById('play-icon').innerText = '▶️';
  } else {
    playSong();
  }
}

// ----------------------------------------------------
// 4. MAIN ANIMATION LOOP
// ----------------------------------------------------
function animate() {
  // Clear canvases
  bgCtx.clearRect(0, 0, width, height);
  confettiCtx.clearRect(0, 0, width, height);
  
  // Capture real-time frequencies
  updateAudioData();
  
  // Make card wrapper pulse to music (scale only, 3D tilt is handled via mouse events)
  const cardInner = document.getElementById('card-inner');
  const cardContainer = document.getElementById('card-container');
  if (cardInner && cardContainer) {
    // If not flipped and hovered, mousemove handles transform.
    // If we want audio beat pulse, we can apply it to card-container to avoid conflicting with card-inner tilt.
    const scale = 1 + bassLevel * 0.035;
    cardContainer.style.transform = `scale(${scale})`;
    
    // Dynamic glows based on treble/sirens on active card faces
    const activeFace = cardContainer.classList.contains('flipped') 
      ? document.querySelector('.card-back') 
      : document.querySelector('.card-front');
      
    if (activeFace) {
      const borderGlowWidth = 20 + trebleLevel * 45;
      activeFace.style.boxShadow = `
        0 30px 60px rgba(0, 0, 0, 0.5),
        inset 0 1px 0 rgba(255, 255, 255, 0.12),
        0 0 ${borderGlowWidth}px hsl(var(--primary-hue) 85% 62% / ${0.08 + trebleLevel * 0.2})
      `;
    }
    
    // Pulse the vinyl wrapper shadow to the bass logdrum beats
    const discWrapper = document.getElementById('disc-wrapper');
    if (discWrapper) {
      discWrapper.style.boxShadow = `
        0 15px 35px rgba(0, 0, 0, 0.5),
        inset 0 2px 4px rgba(255, 255, 255, 0.2),
        0 0 ${10 + bassLevel * 35}px hsl(var(--secondary-hue) 90% 58% / ${0.2 + bassLevel * 0.6})
      `;
    }
  }

  // Render Background
  particles.forEach(p => {
    p.update(bassLevel);
    p.draw(bassLevel, trebleLevel);
  });

  // Render Confetti
  for (let i = confettiPieces.length - 1; i >= 0; i--) {
    const c = confettiPieces[i];
    c.update();
    c.draw();
    if (c.opacity <= 0 || c.y > height) {
      confettiPieces.splice(i, 1);
    }
  }

  requestAnimationFrame(animate);
}

// Start rendering loop
animate();

// ----------------------------------------------------
// 5. 3D PARALLAX TILT EFFECT
// ----------------------------------------------------
const cardContainer = document.getElementById('card-container');
const cardInner = document.getElementById('card-inner');

cardContainer.addEventListener('mousemove', (e) => {
  // Disable tilt during card flip states or on small mobile screens
  if (cardContainer.classList.contains('flipped') || window.innerWidth < 480) {
    return;
  }
  
  const rect = cardContainer.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const xc = rect.width / 2;
  const yc = rect.height / 2;
  
  // Tilt amount - max 12 degrees rotation
  const rotateX = (yc - y) / 12;
  const rotateY = (x - xc) / 12;
  
  cardInner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
});

cardContainer.addEventListener('mouseleave', () => {
  // Snap back smoothly
  if (cardContainer.classList.contains('flipped')) {
    cardInner.style.transform = 'rotateY(180deg)';
  } else {
    cardInner.style.transform = 'rotateY(0deg)';
  }
});

// ----------------------------------------------------
// 6. INTERACTIVE STATE TRANSITIONS (3D FLIP)
// ----------------------------------------------------
const ageBadge = document.getElementById('age-badge');
const personalizedMsg = document.getElementById('personalized-msg');
const wishInput = document.getElementById('wish-input');

// Messages tailored for 16 vs 17
const greetings = {
  16: "Happy Sweet 16, Fatsum Peace Akos! 🎈\n\nHappy birthday to the trouble maker, habitual insultive tongue... just kidding, I know you have changed! 😉\n\nHere's to unlocking a beautiful chapter of life. May this milestone year bring you endless opportunities, amazing new discoveries, and moments that make you smile every single day. Keep shining bright!\n\nWith best wishes,\n— Max ✨",
  17: "Wishing you a spectacular 17th Birthday, Fatsum Peace Akos! 💫\n\nHappy birthday to the trouble maker, habitual insultive tongue... just kidding, I know you have changed! 😉\n\nYou are just one step away from adulthood, making this year incredibly special. Chase your dreams, cherish every single moment, and let this year be your most extraordinary adventure yet!\n\nWith best wishes,\n— Max ✨"
};

function selectAge(age) {
  // Update badge and message
  ageBadge.innerText = age;
  personalizedMsg.innerHTML = greetings[age].replace(/\n/g, '<br>');
  
  // Trigger 3D Card Flip to back face
  cardContainer.classList.add('flipped');
  cardInner.style.transform = 'rotateY(180deg)';
  
  // Confetti celebration
  setTimeout(() => {
    spawnConfettiExplosion();
  }, 350); // Delay confetti slightly for peak flip reveal timing
  
  // Play the birthday mix automatically on button tap
  playSong();
}

function resetGreeting() {
  // Flip card back to front face
  cardContainer.classList.remove('flipped');
  cardInner.style.transform = 'rotateY(0deg)';
  wishInput.value = '';
  
  // Pause the audio when returning to front page
  if (isPlaying) {
    togglePlay();
  }
}

// ----------------------------------------------------
// 7. KEYBOARD TYPING EMOJI SPARKLES
// ----------------------------------------------------
const bubblesList = ["✨", "⭐", "🎈", "💖", "💫", "🧁", "🎁"];

wishInput.addEventListener('input', () => {
  const rect = wishInput.getBoundingClientRect();
  // Spawn sparkles randomly along the top border of the text box
  const x = rect.left + Math.random() * rect.width;
  const y = rect.top;
  
  const el = document.createElement('div');
  el.classList.add('type-bubble');
  el.innerText = bubblesList[Math.floor(Math.random() * bubblesList.length)];
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  
  // Assign random horizontal drift velocity
  const dx = (Math.random() * 40 - 20) + 'px';
  el.style.setProperty('--dx', dx);
  
  document.body.appendChild(el);
  
  // Cleanup floating particle
  setTimeout(() => {
    el.remove();
  }, 1100);
});

// ----------------------------------------------------
// 8. BUTTON CLICK EXPLOSION SPARKS
// ----------------------------------------------------
document.addEventListener('click', (e) => {
  if (e.target.closest('.btn') || e.target.closest('.player-btn') || e.target.closest('.disc-wrapper')) {
    createClickExplosion(e.clientX, e.clientY);
  }
});

function createClickExplosion(x, y) {
  for (let i = 0; i < 12; i++) {
    const el = document.createElement('div');
    el.classList.add('click-spark');
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    
    // Explode sparks radially
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 55 + 20;
    const tx = Math.cos(angle) * distance + 'px';
    const ty = Math.sin(angle) * distance + 'px';
    
    el.style.setProperty('--tx', tx);
    el.style.setProperty('--ty', ty);
    
    document.body.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 700);
  }
}

// ----------------------------------------------------
// 9. INTERACTIVE WISH JAR RELEASE LOGIC
// ----------------------------------------------------
const wishContainer = document.getElementById('wish-particles-container');

function releaseWish() {
  const wishText = wishInput.value.trim();
  if (!wishText) return;

  // Simple validation to check if she is typing insults towards Max
  const lowerWish = wishText.toLowerCase();
  const containsInsult = lowerWish.includes('insult') || 
                         lowerWish.includes('stupid') || 
                         lowerWish.includes('idiot') || 
                         lowerWish.includes('hate') || 
                         lowerWish.includes('fool') ||
                         lowerWish.includes('max is');
  
  if (containsInsult) {
    wishInput.value = '';
    wishInput.placeholder = "No insults allowed! Wish not granted! 🛑";
    setTimeout(() => {
      wishInput.placeholder = "My birthday wish is...";
    }, 3000);
    return;
  }
  
  // Create sparkle effects in the wish input section
  const rect = wishInput.getBoundingClientRect();
  const containerRect = wishContainer.getBoundingClientRect();
  
  const startX = rect.left - containerRect.left + rect.width / 2;
  const startY = rect.top - containerRect.top + rect.height / 2;
  
  for (let i = 0; i < 20; i++) {
    createSparkle(startX, startY);
  }
  
  // Clear input
  wishInput.value = '';
  
  // Change placeholder temporarily to indicate it was sent to the cosmos
  wishInput.placeholder = "Wish sent to the stars! ✨";
  setTimeout(() => {
    wishInput.placeholder = "My birthday wish is...";
  }, 2500);
}

function createSparkle(x, y) {
  const el = document.createElement('div');
  el.classList.add('jar-sparkle');
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.random() * 80 + 40;
  const targetX = Math.cos(angle) * distance;
  const targetY = Math.sin(angle) * distance - 30; // slightly drift upward
  
  el.style.setProperty('--x', `${targetX}px`);
  el.style.setProperty('--y', `${targetY}px`);
  
  wishContainer.appendChild(el);
  
  setTimeout(() => {
    el.remove();
  }, 1500);
}
