class MatrixGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.startScreen = document.getElementById('startScreen');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        this.scoreElement = document.getElementById('score');
        this.livesElement = document.getElementById('lives');
        this.levelElement = document.getElementById('level');
        this.finalScoreElement = document.getElementById('finalScore');
        
        this.setupCanvas();
        this.initGame();
        this.setupEventListeners();
        this.generateMatrixChars();
    }

    setupCanvas() {
        this.canvas.width = Math.min(800, window.innerWidth - 40);
        this.canvas.height = Math.min(600, window.innerHeight - 40);
    }

    initGame() {
        this.gameState = 'start'; // 'start', 'playing', 'gameOver'
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.lastTime = 0;
        
        // Player
        this.player = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 50,
            width: 20,
            height: 20,
            speed: 200
        };
        
        // Matrix rain drops
        this.rainDrops = [];
        this.dropSpeed = 100;
        this.dropSpawnRate = 0.3;
        
        // Game objects (collectibles and enemies)
        this.gameObjects = [];
        this.objectSpawnRate = 0.02;
        
        // Explosion particles
        this.explosions = [];
        
        // Keys
        this.keys = {};
    }

    generateMatrixChars() {
        // Matrix characters including Japanese katakana
        this.matrixChars = [
            'ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク', 'ケ', 'コ',
            'サ', 'シ', 'ス', 'セ', 'ソ', 'タ', 'チ', 'ツ', 'テ', 'ト',
            'ナ', 'ニ', 'ヌ', 'ネ', 'ノ', 'ハ', 'ヒ', 'フ', 'ヘ', 'ホ',
            '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
            'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'
        ];
    }

    setupEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ' && this.gameState === 'start') {
                this.startGame();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        window.addEventListener('resize', () => this.setupCanvas());
    }

    startGame() {
        this.gameState = 'playing';
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.gameLoop();
    }

    restartGame() {
        this.initGame();
        this.startGame();
    }

    gameLoop(currentTime = 0) {
        if (this.gameState !== 'playing') return;
        
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    update(deltaTime) {
        this.updatePlayer(deltaTime);
        this.updateRainDrops(deltaTime);
        this.updateGameObjects(deltaTime);
        this.updateExplosions(deltaTime);
        this.spawnRainDrops();
        this.spawnGameObjects();
        this.checkCollisions();
        this.updateUI();
        this.checkLevelProgression();
    }

    updatePlayer(deltaTime) {
        const speed = this.player.speed * deltaTime;
        
        if ((this.keys['arrowleft'] || this.keys['a']) && this.player.x > 0) {
            this.player.x -= speed;
        }
        if ((this.keys['arrowright'] || this.keys['d']) && this.player.x < this.canvas.width - this.player.width) {
            this.player.x += speed;
        }
        if ((this.keys['arrowup'] || this.keys['w']) && this.player.y > 0) {
            this.player.y -= speed;
        }
        if ((this.keys['arrowdown'] || this.keys['s']) && this.player.y < this.canvas.height - this.player.height) {
            this.player.y += speed;
        }
    }

    updateRainDrops(deltaTime) {
        for (let i = this.rainDrops.length - 1; i >= 0; i--) {
            const drop = this.rainDrops[i];
            drop.y += this.dropSpeed * deltaTime;
            drop.opacity -= deltaTime * 0.5;
            
            if (drop.y > this.canvas.height || drop.opacity <= 0) {
                this.rainDrops.splice(i, 1);
            }
        }
    }

    updateGameObjects(deltaTime) {
        const speed = 150 + (this.level * 20);
        
        for (let i = this.gameObjects.length - 1; i >= 0; i--) {
            const obj = this.gameObjects[i];
            obj.y += speed * deltaTime;
            
            if (obj.y > this.canvas.height) {
                this.gameObjects.splice(i, 1);
            }
        }
    }

    spawnRainDrops() {
        if (Math.random() < this.dropSpawnRate) {
            this.rainDrops.push({
                x: Math.random() * this.canvas.width,
                y: 0,
                char: this.matrixChars[Math.floor(Math.random() * this.matrixChars.length)],
                opacity: Math.random() * 0.5 + 0.5,
                size: Math.random() * 10 + 10
            });
        }
    }

    spawnGameObjects() {
        if (Math.random() < this.objectSpawnRate + (this.level * 0.005)) {
            const isCollectible = Math.random() < 0.7; // 70% chance for collectible
            
            this.gameObjects.push({
                x: Math.random() * (this.canvas.width - 20),
                y: -20,
                width: 15,
                height: 15,
                type: isCollectible ? 'collectible' : 'enemy',
                char: this.matrixChars[Math.floor(Math.random() * this.matrixChars.length)]
            });
        }
    }

    checkCollisions() {
        for (let i = this.gameObjects.length - 1; i >= 0; i--) {
            const obj = this.gameObjects[i];
            
            if (this.isColliding(this.player, obj)) {
                if (obj.type === 'collectible') {
                    this.score += 10 * this.level;
                    this.gameObjects.splice(i, 1);
                } else if (obj.type === 'enemy') {
                    // Create explosion at collision point
                    this.createExplosion(
                        this.player.x + this.player.width / 2,
                        this.player.y + this.player.height / 2
                    );
                    
                    this.lives--;
                    this.gameObjects.splice(i, 1);
                    
                    if (this.lives <= 0) {
                        this.gameOver();
                    }
                }
            }
        }
    }

    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    checkLevelProgression() {
        const newLevel = Math.floor(this.score / 100) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.dropSpawnRate = Math.min(0.8, 0.3 + (this.level * 0.1));
        }
    }

    createExplosion(x, y) {
        // Create multiple particles for the explosion
        for (let i = 0; i < 15; i++) {
            this.explosions.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 400, // Random velocity in X
                vy: (Math.random() - 0.5) * 400, // Random velocity in Y
                life: 1.0, // Life from 1.0 to 0.0
                decay: Math.random() * 2 + 1, // How fast it decays
                size: Math.random() * 8 + 4,
                char: this.matrixChars[Math.floor(Math.random() * this.matrixChars.length)],
                color: Math.random() < 0.5 ? '#ff0000' : '#ff6600' // Red or orange
            });
        }
    }

    updateExplosions(deltaTime) {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const particle = this.explosions[i];
            
            // Update position
            particle.x += particle.vx * deltaTime;
            particle.y += particle.vy * deltaTime;
            
            // Apply gravity/deceleration
            particle.vx *= 0.98;
            particle.vy *= 0.98;
            
            // Reduce life
            particle.life -= particle.decay * deltaTime;
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.explosions.splice(i, 1);
            }
        }
    }

    updateUI() {
        this.scoreElement.textContent = `Score: ${this.score}`;
        this.livesElement.textContent = `Lives: ${this.lives}`;
        this.levelElement.textContent = `Level: ${this.level}`;
    }

    gameOver() {
        this.gameState = 'gameOver';
        this.finalScoreElement.textContent = this.score;
        this.gameOverScreen.classList.remove('hidden');
    }

    render() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.renderRainDrops();
        this.renderGameObjects();
        this.renderExplosions();
        this.renderPlayer();
    }

    renderRainDrops() {
        this.ctx.font = '16px Courier Prime, monospace';
        this.ctx.textAlign = 'center';
        
        this.rainDrops.forEach(drop => {
            this.ctx.fillStyle = `rgba(0, 255, 0, ${drop.opacity})`;
            this.ctx.fillText(drop.char, drop.x, drop.y);
        });
    }

    renderGameObjects() {
        this.ctx.font = 'bold 20px Courier Prime, monospace';
        this.ctx.textAlign = 'center';
        
        this.gameObjects.forEach(obj => {
            if (obj.type === 'collectible') {
                this.ctx.fillStyle = '#00ff00';
                this.ctx.shadowColor = '#00ff00';
                this.ctx.shadowBlur = 10;
            } else {
                this.ctx.fillStyle = '#ff0000';
                this.ctx.shadowColor = '#ff0000';
                this.ctx.shadowBlur = 10;
            }
            
            this.ctx.fillText(obj.char, obj.x + obj.width / 2, obj.y + obj.height);
            this.ctx.shadowBlur = 0;
        });
    }

    renderExplosions() {
        this.ctx.font = 'bold 16px Courier Prime, monospace';
        this.ctx.textAlign = 'center';
        
        this.explosions.forEach(particle => {
            const alpha = Math.max(0, particle.life);
            this.ctx.fillStyle = particle.color.replace(')', `, ${alpha})`).replace('#', 'rgba(').replace(/(.{2})(.{2})(.{2})/, (match, r, g, b) => {
                return `rgba(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)}, ${alpha})`;
            });
            
            this.ctx.shadowColor = particle.color;
            this.ctx.shadowBlur = 8;
            
            this.ctx.fillText(particle.char, particle.x, particle.y);
        });
        
        this.ctx.shadowBlur = 0;
    }

    renderPlayer() {
        // Render player as a glowing cursor/avatar
        this.ctx.fillStyle = '#00ffff';
        this.ctx.shadowColor = '#00ffff';
        this.ctx.shadowBlur = 15;
        
        // Draw player as a cross/cursor
        const centerX = this.player.x + this.player.width / 2;
        const centerY = this.player.y + this.player.height / 2;
        
        this.ctx.lineWidth = 3;
        this.ctx.strokeStyle = '#00ffff';
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - 10, centerY);
        this.ctx.lineTo(centerX + 10, centerY);
        this.ctx.moveTo(centerX, centerY - 10);
        this.ctx.lineTo(centerX, centerY + 10);
        this.ctx.stroke();
        
        // Add a circle around the cursor
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
        this.ctx.stroke();
        
        this.ctx.shadowBlur = 0;
    }
}

// Initialize the game when the page loads
window.addEventListener('load', () => {
    new MatrixGame();
});
