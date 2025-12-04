export class InteractiveObject {
    constructor(x, y, width, height, content, type = 'text') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.content = content; // URL for image or text string
        this.type = type; // 'image' or 'text'
        this.isGrabbed = false;
        this.grabOffset = { x: 0, y: 0 };
        this.scale = 1;
        this.targetScale = 1;
        this.rotation = 0;
        this.velocity = { x: 0, y: 0 };
    }

    update() {
        // Smooth scaling
        this.scale += (this.targetScale - this.scale) * 0.1;

        // Simple physics for "throwing" (friction)
        if (!this.isGrabbed) {
            this.x += this.velocity.x;
            this.y += this.velocity.y;
            this.velocity.x *= 0.95;
            this.velocity.y *= 0.95;
        }
    }

    draw(ctx) {
        ctx.save();
        // Translate to center for scaling/rotation
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        ctx.translate(centerX, centerY);
        ctx.scale(this.scale, this.scale);
        ctx.rotate(this.rotation);
        ctx.translate(-centerX, -centerY);

        // Glassmorphism background
        ctx.fillStyle = 'rgba(0, 243, 255, 0.1)';
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.5)';
        ctx.lineWidth = 2;

        // Glow effect if grabbed
        if (this.isGrabbed) {
            ctx.shadowColor = '#00f3ff';
            ctx.shadowBlur = 20;
            ctx.strokeStyle = '#00f3ff';
        }

        ctx.beginPath();
        // roundRect might not be supported in all contexts, fallback to rect if needed, but modern browsers support it
        if (ctx.roundRect) {
            ctx.roundRect(this.x, this.y, this.width, this.height, 10);
        } else {
            ctx.rect(this.x, this.y, this.width, this.height);
        }
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Content
        if (this.type === 'text') {
            ctx.fillStyle = '#00f3ff';
            ctx.font = '20px Orbitron';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.content, centerX, centerY);
        } else if (this.type === 'image') {
            // Placeholder for image rendering
            ctx.fillStyle = '#00f3ff';
            ctx.font = '14px Rajdhani';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText("IMAGE DATA", centerX, centerY);
        }

        ctx.restore();
    }

    checkHover(x, y) {
        return x > this.x && x < this.x + this.width &&
            y > this.y && y < this.y + this.height;
    }
}
