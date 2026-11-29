const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const sticker = new Image();
sticker.src = "assets/sticker.png";

const crashSticker = new Image();
crashSticker.src = "assets/crash-sticker.png";

const gameMusic = document.getElementById("gameMusic");
const crashMusic = document.getElementById("crashMusic");

// Bird
const bird = {
  x: 80,
  y: 250,
  width: 42,
  height: 42,
  velocity: 0
};

// Game settings
const gravity = 0.45;
const jumpStrength = -7;
const groundHeight = 40;
const pipeWidth = 55;
const pipeGap = 160;
const pipeSpeed = 2.5;

let pipes = [];
let score = 0;
let best = loadBestScore();
let gameState = "start";
let frame = 0;

function loadBestScore() {
  try {
    const savedScore = Number(localStorage.getItem("stickerBest"));
    return Number.isFinite(savedScore) && savedScore > 0 ? savedScore : 0;
  } catch (error) {
    console.warn("Could not load the saved best score.", error);
    return 0;
  }
}

function saveBestScore() {
  try {
    localStorage.setItem("stickerBest", String(best));
  } catch (error) {
    console.warn("Could not save the best score.", error);
  }
}

// Reset game
function resetGame() {
  bird.y = 250;
  bird.velocity = 0;

  pipes = [];
  score = 0;
  frame = 0;

  gameState = "playing";
  crashMusic.pause();
  crashMusic.currentTime = 0;
  gameMusic.currentTime = 0;
  gameMusic.play().catch(error => {
    console.warn("Could not play the background music.", error);
  });
}

// Player input
function flap() {
  if (gameState === "start") {
    resetGame();
    bird.velocity = jumpStrength;
  } 
  else if (gameState === "playing") {
    bird.velocity = jumpStrength;
  } 
  else if (gameState === "over") {
    resetGame();
    bird.velocity = jumpStrength;
  }
}

// Mouse / touch controls
canvas.addEventListener("pointerdown", function(e) {
  e.preventDefault();
  flap();
});

// Keyboard controls
document.addEventListener("keydown", function(e) {
  if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();

    if (!e.repeat) {
      flap();
    }
  }
});

// Create pipes
function createPipe() {
  const topHeight = Math.random() * 250 + 50;

  pipes.push({
    x: W,
    top: topHeight,
    gap: pipeGap,
    scored: false
  });
}

// Background
function drawBackground() {
  // Sky
  ctx.fillStyle = "#70c5ce";
  ctx.fillRect(0, 0, W, H);

  // Clouds
  drawCloud(60, 100);
  drawCloud(250, 150);
  drawCloud(180, 60);

  // Ground
  ctx.fillStyle = "#ded895";
  ctx.fillRect(0, H - groundHeight, W, groundHeight);

  ctx.fillStyle = "#8bc34a";
  ctx.fillRect(0, H - groundHeight, W, 8);
}

// Cloud
function drawCloud(x, y) {
  ctx.fillStyle = "white";

  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.arc(x + 20, y - 10, 25, 0, Math.PI * 2);
  ctx.arc(x + 45, y, 20, 0, Math.PI * 2);
  ctx.fill();
}

// Draw bird
function drawBird() {
  const image = gameState === "over" ? crashSticker : sticker;

  if (image.complete && image.naturalWidth > 0) {
    const scale = Math.min(
      bird.width / image.naturalWidth,
      bird.height / image.naturalHeight
    );
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;

    ctx.drawImage(
      image,
      bird.x - width / 2,
      bird.y - height / 2,
      width,
      height
    );
    return;
  }

  ctx.fillStyle = gameState === "over" ? "#ef5350" : "#ffd700";
  ctx.beginPath();
  ctx.arc(bird.x, bird.y, 20, 0, Math.PI * 2);
  ctx.fill();
}

// Draw pipes
function drawPipes() {
  pipes.forEach(pipe => {
    const bottomY = pipe.top + pipe.gap;

    ctx.fillStyle = "#2ecc71";

    // Top pipe
    ctx.fillRect(pipe.x, 0, pipeWidth, pipe.top);
    ctx.fillRect(pipe.x - 5, pipe.top - 20, pipeWidth + 10, 20);

    // Bottom pipe
    ctx.fillRect(
      pipe.x,
      bottomY,
      pipeWidth,
      H - bottomY - groundHeight
    );

    ctx.fillRect(
      pipe.x - 5,
      bottomY,
      pipeWidth + 10,
      20
    );

    ctx.strokeStyle = "#229954";
    ctx.lineWidth = 2;

    ctx.strokeRect(pipe.x, 0, pipeWidth, pipe.top);

    ctx.strokeRect(
      pipe.x,
      bottomY,
      pipeWidth,
      H - bottomY - groundHeight
    );
  });
}

// Score
function drawScore() {
  ctx.fillStyle = "white";
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 3;
  ctx.font = "bold 40px Arial";
  ctx.textAlign = "center";

  ctx.strokeText(score, W / 2, 70);
  ctx.fillText(score, W / 2, 70);
}

// Overlay screen
function drawOverlay(title, subtitle) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.fillStyle = "white";

  ctx.font = "bold 32px Arial";
  ctx.fillText(title, W / 2, H / 2 - 40);

  ctx.font = "18px Arial";
  ctx.fillText(subtitle, W / 2, H / 2 + 10);
}

// Collision detection
function collision() {
  const left = bird.x - bird.width / 2;
  const right = bird.x + bird.width / 2;
  const top = bird.y - bird.height / 2;
  const bottom = bird.y + bird.height / 2;

  // Ground or ceiling
  if (bottom >= H - groundHeight || top <= 0) {
    return true;
  }

  // Pipe collision
  for (let pipe of pipes) {
    const bottomPipeY = pipe.top + pipe.gap;

    if (
      right > pipe.x &&
      left < pipe.x + pipeWidth
    ) {
      if (
        top < pipe.top ||
        bottom > bottomPipeY
      ) {
        return true;
      }
    }
  }

  return false;
}

// Game update
function update() {
  if (gameState !== "playing") {
    return;
  }

  frame++;

  // Bird movement
  bird.velocity += gravity;
  bird.y += bird.velocity;

  // Pipe generation
  if (frame % 100 === 0) {
    createPipe();
  }

  // Move pipes
  pipes.forEach(pipe => {
    pipe.x -= pipeSpeed;

    // Score
    if (!pipe.scored && pipe.x + pipeWidth < bird.x) {
      pipe.scored = true;
      score++;

      if (score > best) {
        best = score;
        saveBestScore();
      }
    }
  });

  // Remove old pipes
  pipes = pipes.filter(pipe => pipe.x > -70);

  // Game over
  if (collision()) {
    gameState = "over";
    gameMusic.pause();
    gameMusic.currentTime = 0;
    crashMusic.currentTime = 0;
    crashMusic.play().catch(error => {
      console.warn("Could not play the crash music.", error);
    });
  }
}

// Drawing
function draw() {
  drawBackground();
  drawPipes();
  drawBird();
  drawScore();

  if (gameState === "start") {
    drawOverlay("STICKER FLAPPY", "Click or press SPACE");
  }

  if (gameState === "over") {
    drawOverlay("GAME OVER", "Click to restart");

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "Best Score: " + best,
      W / 2,
      H / 2 + 55
    );
  }
}

// Game loop
function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loop();