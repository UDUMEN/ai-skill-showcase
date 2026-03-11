class NeuralVisualizer {
    constructor() {
        this.canvas = document.getElementById('networkCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Settings
        this.particles = [];
        this.particleCount = parseInt(document.getElementById('nodeCount').value);
        this.maxDistance = parseInt(document.getElementById('connectionRadius').value);
        this.speedConfig = parseInt(document.getElementById('speed').value);
        this.frameCount = 0;
        this.fps = 0;
        this.lastTime = performance.now();
        
        // Node / Theme colors
        this.colors = ['#00ffcc', '#0099ff', '#6a0dad', '#ff007f'];
        
        this.mouse = {
            x: null,
            y: null,
            radius: 150,
            active: false
        };

        this.init();
        this.addEventListeners();
        this.animate();
    }

    init() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.createParticles();
    }

    createParticles() {
        this.particles = [];
        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push(new Particle(this.canvas, this.colors, this.speedConfig));
        }
        document.getElementById('activeNodes').innerText = this.particles.length;
    }

    addEventListeners() {
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.createParticles();
        });

        // Mouse interaction on the canvas
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.x;
            this.mouse.y = e.y;
        });
        
        window.addEventListener('mousedown', () => this.mouse.active = true);
        window.addEventListener('mouseup', () => this.mouse.active = false);
        window.addEventListener('mouseout', () => {
            this.mouse.x = undefined;
            this.mouse.y = undefined;
        });

        // Control Inputs
        document.getElementById('nodeCount').addEventListener('input', (e) => {
            this.particleCount = parseInt(e.target.value);
            this.createParticles();
        });

        document.getElementById('connectionRadius').addEventListener('input', (e) => {
            this.maxDistance = parseInt(e.target.value);
        });

        document.getElementById('speed').addEventListener('input', (e) => {
            this.speedConfig = parseInt(e.target.value);
            this.particles.forEach(p => p.updateSpeedMultiplier(this.speedConfig));
        });

        // Pulse Button Effect
        document.getElementById('pulseBtn').addEventListener('click', () => {
            this.createPulse();
        });
    }

    createPulse() {
        // Simple visual effect by drastically increasing mouse radius and drawing lines
        const originalRadius = this.mouse.radius;
        this.mouse.radius = 800;
        this.mouse.x = window.innerWidth / 2;
        this.mouse.y = window.innerHeight / 2;
        
        // Flash canvas 
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        setTimeout(() => {
            this.mouse.radius = originalRadius;
        }, 300);
    }

    connectParticles() {
        for (let a = 0; a < this.particles.length; a++) {
            for (let b = a; b < this.particles.length; b++) {
                let dx = this.particles[a].x - this.particles[b].x;
                let dy = this.particles[a].y - this.particles[b].y;
                let distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < this.maxDistance) {
                    let opacityValue = 1 - (distance / this.maxDistance);
                    
                    // Interaction with mouse - stronger connection if near mouse
                    if (this.mouse.x != null) {
                        let mx = this.particles[a].x - this.mouse.x;
                        let my = this.particles[a].y - this.mouse.y;
                        let mouseDist = Math.sqrt(mx * mx + my * my);
                        if (mouseDist < this.mouse.radius) {
                            opacityValue *= 1.5;
                            // Add slight glow when near mouse
                            this.ctx.shadowBlur = 5;
                            this.ctx.shadowColor = this.particles[a].color;
                        } else {
                            this.ctx.shadowBlur = 0;
                        }
                    }

                    this.ctx.strokeStyle = `rgba(136, 136, 153, ${opacityValue * 0.3})`;
                    
                    // Gradient connection
                    if (opacityValue > 0.6) {
                        let grad = this.ctx.createLinearGradient(
                            this.particles[a].x, this.particles[a].y,
                            this.particles[b].x, this.particles[b].y
                        );
                        grad.addColorStop(0, this.particles[a].color);
                        grad.addColorStop(1, this.particles[b].color);
                        this.ctx.strokeStyle = grad;
                    }

                    this.ctx.lineWidth = opacityValue * 1.5;
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.particles[a].x, this.particles[a].y);
                    this.ctx.lineTo(this.particles[b].x, this.particles[b].y);
                    this.ctx.stroke();
                }
            }
        }
        this.ctx.shadowBlur = 0; // reset
    }

    updateFPS() {
        this.frameCount++;
        let currentTime = performance.now();
        if (currentTime - this.lastTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastTime = currentTime;
            document.getElementById('fpsCounter').innerText = this.fps;
        }
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].update(this.mouse);
            this.particles[i].draw(this.ctx);
        }
        
        this.connectParticles();
        this.updateFPS();
        
        requestAnimationFrame(this.animate.bind(this));
    }
}

class Particle {
    constructor(canvas, colors, speedConfig) {
        this.canvas = canvas;
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2.5 + 1;
        
        this.baseSpeedX = (Math.random() - 0.5) * 0.5;
        this.baseSpeedY = (Math.random() - 0.5) * 0.5;
        
        this.speedX = this.baseSpeedX * speedConfig;
        this.speedY = this.baseSpeedY * speedConfig;
        
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.originalColor = this.color;
    }
    
    updateSpeedMultiplier(config) {
        this.speedX = this.baseSpeedX * config;
        this.speedY = this.baseSpeedY * config;
    }

    update(mouse) {
        // Move particle
        this.x += this.speedX;
        this.y += this.speedY;

        // Bounce off edges
        if (this.x > this.canvas.width || this.x < 0) this.speedX = -this.speedX;
        if (this.y > this.canvas.height || this.y < 0) this.speedY = -this.speedY;

        // Interactivity
        if (mouse.x != null && mouse.y != null) {
            let dx = mouse.x - this.x;
            let dy = mouse.y - this.y;
            let distance = Math.sqrt(dx * dx + dy * dy);
            
            // Interaction logic
            if (distance < mouse.radius) {
                // Force push away slightly if clicking, otherwise attract slightly
                const forceDirectionX = dx / distance;
                const forceDirectionY = dy / distance;
                const force = (mouse.radius - distance) / mouse.radius;
                
                if (mouse.active) {
                    this.x -= forceDirectionX * force * 5;
                    this.y -= forceDirectionY * force * 5;
                    this.color = '#fff'; // Flash white
                } else {
                    this.x += forceDirectionX * force * 0.5;
                    this.y += forceDirectionY * force * 0.5;
                    this.color = this.originalColor;
                }
            } else {
                 this.color = this.originalColor;
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        
        // Glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fill();
        ctx.shadowBlur = 0; // reset
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new NeuralVisualizer();
});
