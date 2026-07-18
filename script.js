/**
 * Cozy & Comforting Interactive Mobile Web App
 * Core script handling navigation, gesture interaction, Web Audio synth, physics, and canvas particles.
 */

// --- Global States ---
let currentSlide = 0;
const totalSlides = 3;
const slidesWrapper = document.getElementById('slides-wrapper');
const indDots = document.querySelectorAll('.ind-dot');

// --- Slide Navigation Helpers ---
function goToSlide(index) {
  if (index < 0 || index >= totalSlides) return;
  currentSlide = index;
  
  // Transition wrapper (each slide is 100vw / max 480px, percentages slide horizontally)
  slidesWrapper.style.transform = `translateX(-${currentSlide * (100 / totalSlides)}%)`;
  
  // Update indicator dots
  indDots.forEach((dot, idx) => {
    dot.classList.toggle('active', idx === currentSlide);
  });
  
  // Update slide active state for animation triggers
  document.querySelectorAll('.slide').forEach((slide, idx) => {
    slide.classList.toggle('active', idx === currentSlide);
  });
}

// Hook up slide navigation buttons
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const target = parseInt(btn.getAttribute('data-target'));
    if (!isNaN(target)) {
      goToSlide(target);
    }
  });
});

document.getElementById('restart-btn').addEventListener('click', () => {
  goToSlide(0);
});

// --- Swipe Gesture Support for Mobile ---
let touchStartX = 0;
let touchEndX = 0;

slidesWrapper.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

slidesWrapper.addEventListener('touchend', (e) => {
  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
}, { passive: true });

function handleSwipe() {
  const swipeThreshold = 50; // min pixels to trigger swipe
  const diff = touchStartX - touchEndX;
  
  // Don't swipe right from Slide 0 unless slide-to-unlock is completed
  // (We enforce using the slide-to-unlock for page 1 to make it engaging, but let them swipe backward)
  if (diff > swipeThreshold) {
    // Swipe Left -> Go Next (only if not on slide 0)
    if (currentSlide > 0) {
      goToSlide(currentSlide + 1);
    }
  } else if (diff < -swipeThreshold) {
    // Swipe Right -> Go Prev
    goToSlide(currentSlide - 1);
  }
}


// --- Slide 1: Interactive Slide-to-Unlock ---
const slideThumb = document.getElementById('slide-thumb');
const slideTrack = slideThumb.parentElement;
let isDraggingThumb = false;
let startThumbX = 0;

// Mouse & Touch events for the slider
slideThumb.addEventListener('mousedown', startSliderDrag);
slideThumb.addEventListener('touchstart', startSliderDrag, { passive: true });

window.addEventListener('mousemove', sliderDrag);
window.addEventListener('touchmove', sliderDrag, { passive: false });

window.addEventListener('mouseup', stopSliderDrag);
window.addEventListener('touchend', stopSliderDrag);

function startSliderDrag(e) {
  isDraggingThumb = true;
  startThumbX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
  slideThumb.style.transition = 'none';
}

function sliderDrag(e) {
  if (!isDraggingThumb) return;
  
  // Prevent scrolling on mobile while sliding
  if (e.cancelable) e.preventDefault();
  
  const currentX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
  const deltaX = currentX - startThumbX;
  
  const trackWidth = slideTrack.clientWidth;
  const thumbWidth = slideThumb.clientWidth;
  const maxDrag = trackWidth - thumbWidth - 8; // Margin buffer
  
  let newLeft = Math.max(4, Math.min(maxDrag, deltaX + 4));
  slideThumb.style.left = `${newLeft}px`;
  
  // Visual opacity feedback on track text
  const progress = newLeft / maxDrag;
  const trackText = slideTrack.querySelector('.slide-track-text');
  if (trackText) trackText.style.opacity = `${1 - progress}`;
}

function stopSliderDrag() {
  if (!isDraggingThumb) return;
  isDraggingThumb = false;
  
  const trackWidth = slideTrack.clientWidth;
  const thumbWidth = slideThumb.clientWidth;
  const maxDrag = trackWidth - thumbWidth - 8;
  const currentLeft = parseFloat(slideThumb.style.left) || 4;
  
  slideThumb.style.transition = 'left 0.3s cubic-bezier(0.25, 1, 0.5, 1)';
  
  // If dragged past 85%, unlock slide 2
  if (currentLeft / maxDrag > 0.85) {
    slideThumb.style.left = `${maxDrag}px`;
    setTimeout(() => {
      goToSlide(1);
      // Reset thumb
      setTimeout(() => {
        slideThumb.style.left = '4px';
        const trackText = slideTrack.querySelector('.slide-track-text');
        if (trackText) trackText.style.opacity = '1';
      }, 500);
    }, 200);
  } else {
    // Snap back
    slideThumb.style.left = '4px';
    const trackText = slideTrack.querySelector('.slide-track-text');
    if (trackText) trackText.style.opacity = '1';
  }
}


// --- Slide 1: Guided Breathing Cycle ---
const breathingContainer = document.querySelector('.breathing-container');
const breathText = document.getElementById('breath-text');
const breathSubtext = document.getElementById('breath-subtext');

const breathingIntervals = [
  { state: 'inhale', text: 'Breathe In...', subtext: 'Fill your chest with calm, fresh energy.', duration: 4000 },
  { state: 'hold', text: 'Hold...', subtext: 'Savor this quiet moment of stillness.', duration: 4000 },
  { state: 'exhale', text: 'Breathe Out...', subtext: 'Release all your worries, strain, and stress.', duration: 4000 }
];

let breathingStep = 0;

function runBreathingCycle() {
  const step = breathingIntervals[breathingStep];
  
  // Reset classes
  breathingContainer.classList.remove('inhale', 'hold', 'exhale');
  
  // Add current state class
  breathingContainer.classList.add(step.state);
  
  // Set Text
  breathText.style.opacity = 0;
  setTimeout(() => {
    breathText.innerText = step.text;
    breathText.style.opacity = 1;
    breathSubtext.innerText = step.subtext;
  }, 300);
  
  // Schedule next step
  setTimeout(() => {
    breathingStep = (breathingStep + 1) % breathingIntervals.length;
    runBreathingCycle();
  }, step.duration);
}

// Start breathing cycle
runBreathingCycle();


// --- Slide 2: Polaroid Physics Sway ---
const polaroids = [
  { id: 'polaroid-1', element: document.getElementById('polaroid-1'), angle: -4, velocity: 0, targetAngle: -4, isDragging: false, startX: 0, startY: 0 },
  { id: 'polaroid-2', element: document.getElementById('polaroid-2'), angle: 5, velocity: 0, targetAngle: 5, isDragging: false, startX: 0, startY: 0 }
];

polaroids.forEach(p => {
  const card = p.element.querySelector('.polaroid-card');
  
  // Interaction bindings
  card.addEventListener('pointerdown', (e) => {
    p.isDragging = true;
    p.startX = e.clientX;
    p.startY = e.clientY;
    p.targetAngle = p.angle;
    card.setPointerCapture(e.pointerId);
  });

  card.addEventListener('pointermove', (e) => {
    if (!p.isDragging) return;
    const deltaX = e.clientX - p.startX;
    // Calculate rotation angle based on drag delta (sensitivity factor of 0.15)
    p.angle = p.targetAngle + deltaX * 0.15;
    // Constrain angle so it doesn't flip upside down
    p.angle = Math.max(-45, Math.min(45, p.angle));
    p.element.style.transform = `rotate(${p.angle}deg)`;
  });

  card.addEventListener('pointerup', (e) => {
    p.isDragging = false;
    card.releasePointerCapture(e.pointerId);
    // Give it a little push velocity based on drag length
    const deltaX = e.clientX - p.startX;
    p.velocity = deltaX * 0.2;
  });
  
  card.addEventListener('pointercancel', () => {
    p.isDragging = false;
  });
});

// Physics updates in requestAnimationFrame
function updatePolaroidsPhysics() {
  polaroids.forEach(p => {
    if (!p.isDragging) {
      // Damped harmonic oscillator pulling back towards rest position (0 degrees)
      const springRestoringForce = -0.05 * p.angle;
      const damping = 0.97; // Decay factor
      
      p.velocity += springRestoringForce;
      p.velocity *= damping;
      p.angle += p.velocity;
      
      p.element.style.transform = `rotate(${p.angle}deg)`;
    }
  });
  requestAnimationFrame(updatePolaroidsPhysics);
}

requestAnimationFrame(updatePolaroidsPhysics);


// --- Fullscreen Canvas Particle System ---
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

let particles = [];
const cuteEmojis = ['💖', '✨', '🧸', '🌸', '🌟', '🍀', '🐱', '🍯', '🤍', '🍰'];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
  constructor(x, y, type = 'emoji', emojiStr = null) {
    this.x = x;
    this.y = y;
    this.type = type; // 'emoji' or 'sparkle'
    this.emoji = emojiStr || cuteEmojis[Math.floor(Math.random() * cuteEmojis.length)];
    
    this.scale = type === 'emoji' ? 0.5 + Math.random() * 0.8 : 3 + Math.random() * 6;
    this.opacity = 1;
    
    // Velocities
    this.vx = type === 'emoji' ? (Math.random() - 0.5) * 2 : (Math.random() - 0.5) * 8;
    this.vy = type === 'emoji' ? -1 - Math.random() * 2.5 : -4 - Math.random() * 8;
    this.gravity = type === 'emoji' ? 0 : 0.25;
    
    // Wave motion for emojis
    this.waveFrequency = 0.02 + Math.random() * 0.03;
    this.waveAmplitude = 0.5 + Math.random() * 1.5;
    this.wavePhase = Math.random() * Math.PI * 2;
    
    this.rotation = (Math.random() - 0.5) * 0.5;
    this.rotationSpeed = (Math.random() - 0.5) * 0.05;
    
    this.color = `hsl(${Math.random() * 40 + 340}, 100%, 75%)`; // Cozy warm pinks/golds
    this.life = 1;
    this.decay = type === 'emoji' ? 0.008 + Math.random() * 0.008 : 0.015 + Math.random() * 0.015;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    
    if (this.type === 'emoji') {
      this.x += Math.sin(this.y * this.waveFrequency + this.wavePhase) * this.waveAmplitude;
      this.rotation += this.rotationSpeed;
    }
    
    this.life -= this.decay;
    this.opacity = Math.max(0, this.life);
  }
  
  draw() {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    
    if (this.type === 'emoji') {
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);
      ctx.font = `${Math.floor(24 * this.scale)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.emoji, 0, 0);
    } else {
      // Draw premium glows/stars for hugs
      ctx.fillStyle = this.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.scale * this.life, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }
}

function spawnEmoji(x, y) {
  particles.push(new Particle(x, y, 'emoji'));
}

function spawnHugSparkles(x, y) {
  // Sparkle burst
  for (let i = 0; i < 35; i++) {
    particles.push(new Particle(x, y, 'sparkle'));
  }
  // Also throw in a few big heart emojis
  for (let i = 0; i < 8; i++) {
    particles.push(new Particle(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40, 'emoji', '💖'));
  }
}

// Particle rendering loop
function renderParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  particles.forEach((p, idx) => {
    p.update();
    p.draw();
    if (p.life <= 0) {
      particles.splice(idx, 1);
    }
  });
  
  requestAnimationFrame(renderParticles);
}
requestAnimationFrame(renderParticles);

// Spawn emojis on tap/click anywhere (especially Slide 1 breathing page)
window.addEventListener('click', (e) => {
  // Prevent spawning if tapping navigation buttons, slider, or sound toggles
  if (e.target.closest('#sound-toggle') || 
      e.target.closest('.nav-btn') || 
      e.target.closest('#slide-thumb') || 
      e.target.closest('#hug-btn') || 
      e.target.closest('#restart-btn')) {
    return;
  }
  spawnEmoji(e.clientX, e.clientY);
});

window.addEventListener('touchstart', (e) => {
  if (e.target.closest('#sound-toggle') || 
      e.target.closest('.nav-btn') || 
      e.target.closest('#slide-thumb') || 
      e.target.closest('#hug-btn') || 
      e.target.closest('#restart-btn')) {
    return;
  }
  const x = e.touches[0].clientX;
  const y = e.touches[0].clientY;
  spawnEmoji(x, y);
}, { passive: true });

// Hug Button Sparkles Trigger
const hugBtn = document.getElementById('hug-btn');
hugBtn.addEventListener('click', (e) => {
  const rect = hugBtn.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  
  spawnHugSparkles(centerX, centerY);
  
  // Play a chime chord when hugging
  if (audioSynth) {
    audioSynth.playChord();
  }
});


// --- Web Audio API Ambient Music Box Synth ---
class AmbientSynth {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.timerId = null;
    this.pentatonicScale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00]; // C Major Pentatonic
  }
  
  init() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Create delay/echo effect nodes
    this.delayNode = this.ctx.createDelay(2.0);
    this.feedbackNode = this.ctx.createGain();
    this.filterNode = this.ctx.createBiquadFilter();
    
    this.delayNode.delayTime.value = 0.6; // 600ms echo time
    this.feedbackNode.gain.value = 0.45;  // Fade feedback
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = 1200; // Warm, non-harsh cut-off
    
    // Connect nodes
    // Synth -> Filter -> Delay -> Feedback -> Filter -> Destination (creates delay loop)
    this.delayNode.connect(this.feedbackNode);
    this.feedbackNode.connect(this.delayNode);
    
    this.filterNode.connect(this.ctx.destination);
    this.delayNode.connect(this.filterNode);
  }
  
  playNote(frequency) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    
    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    // Use warm triangle waves, resembling a chime or wooden music box
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, time);
    
    // Slow, soothing envelope: gentle attack, long decay
    gainNode.gain.setValueAtTime(0, time);
    gainNode.gain.linearRampToValueAtTime(0.12, time + 0.15); // soft swell
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 3.5); // long release
    
    osc.connect(gainNode);
    gainNode.connect(this.filterNode); // direct warm sound
    gainNode.connect(this.delayNode);  // echo chain
    
    osc.start(time);
    osc.stop(time + 3.6);
  }
  
  playChord() {
    if (!this.ctx) return;
    // Play a beautiful, gentle C major 9 triad chord (C, E, G, D)
    const baseFreqs = [261.63, 329.63, 392.00, 587.33];
    baseFreqs.forEach(freq => {
      this.playNote(freq);
    });
  }
  
  startScheduler() {
    this.isPlaying = true;
    
    const scheduleNextNote = () => {
      if (!this.isPlaying) return;
      
      // Randomly pick a note from pentatonic scale
      const randomNote = this.pentatonicScale[Math.floor(Math.random() * this.pentatonicScale.length)];
      this.playNote(randomNote);
      
      // Schedule next note with humanized random timing (1.2s to 3.5s spacing)
      const nextDelay = 1200 + Math.random() * 2300;
      this.timerId = setTimeout(scheduleNextNote, nextDelay);
    };
    
    // Trigger immediate chord, then start notes
    this.playChord();
    this.timerId = setTimeout(scheduleNextNote, 2000);
  }
  
  stopScheduler() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}

const audioSynth = new AmbientSynth();
const soundToggleBtn = document.getElementById('sound-toggle');

soundToggleBtn.addEventListener('click', () => {
  if (!audioSynth.ctx) {
    audioSynth.init();
  }
  
  if (audioSynth.isPlaying) {
    audioSynth.stopScheduler();
    soundToggleBtn.classList.remove('playing');
    soundToggleBtn.querySelector('i').setAttribute('data-lucide', 'music');
  } else {
    audioSynth.startScheduler();
    soundToggleBtn.classList.add('playing');
    soundToggleBtn.querySelector('i').setAttribute('data-lucide', 'volume-2');
  }
  lucide.createIcons(); // Redraw Lucide icon states
});
