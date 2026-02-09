# Deployment Guide

## Production Build

### 1. Build the Application

```bash
npm run build
```

This creates an optimized production build in the `.next` folder.

### 2. Test Production Build Locally

```bash
npm start
```

Access at `http://localhost:3000`

## Deployment Options

### Option 1: Vercel (Recommended)

**Easiest deployment for Next.js applications:**

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

3. Follow prompts to:
   - Link to Git repository (optional)
   - Configure project settings
   - Deploy to production

**Or use Vercel Dashboard:**
1. Go to [vercel.com](https://vercel.com)
2. Import your Git repository
3. Vercel auto-detects Next.js
4. Click "Deploy"

### Option 2: Docker

**Dockerfile:**

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

**Build and run:**
```bash
docker build -t schema-builder .
docker run -p 3000:3000 schema-builder
```

### Option 3: Node.js Server

**Requirements:**
- Node.js 18+ 
- PM2 or similar process manager

**Setup:**
```bash
# On your server
git clone <your-repo>
cd schema-builder
npm install
npm run build

# Install PM2
npm install -g pm2

# Start with PM2
pm2 start npm --name "schema-builder" -- start

# Configure auto-restart
pm2 startup
pm2 save
```

**Nginx reverse proxy:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option 4: Static Export (Limited)

**Note:** Some features require server-side rendering, but you can export static pages:

```bash
# Add to next.config.js
module.exports = {
  output: 'export',
  images: {
    unoptimized: true,
  },
}

# Build
npm run build

# Deploy the 'out' folder to any static host
```

## Environment Variables

Create `.env.production`:

```env
# Application
NEXT_PUBLIC_APP_NAME=Schema Builder
NEXT_PUBLIC_VERSION=1.0.0
NEXT_PUBLIC_ENV=production

# Optional: Analytics
NEXT_PUBLIC_GA_ID=your-ga-id

# Optional: API endpoints (future)
# NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

## Performance Optimization

### 1. Enable Compression

**Next.js automatically handles this, but for custom servers:**

```javascript
const compression = require('compression');
app.use(compression());
```

### 2. CDN Setup

Upload static assets to CDN:
- Images
- Fonts
- Static files

Update `next.config.js`:
```javascript
module.exports = {
  assetPrefix: 'https://cdn.yourdomain.com',
}
```

### 3. Database Optimization

For future backend integration:
- Connection pooling
- Query optimization
- Caching layer (Redis)

## Monitoring

### 1. Vercel Analytics

Built-in with Vercel deployment:
```bash
npm install @vercel/analytics
```

```typescript
// app/layout.tsx
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### 2. Error Tracking

**Sentry integration:**
```bash
npm install @sentry/nextjs
```

### 3. Performance Monitoring

Use built-in Next.js analytics:
```typescript
export function reportWebVitals(metric) {
  console.log(metric);
  // Send to analytics
}
```

## Security Checklist

- [ ] Set secure headers in `next.config.js`
- [ ] Enable HTTPS (automatic on Vercel)
- [ ] Set up CORS if needed
- [ ] Rate limiting (for API routes)
- [ ] Input validation on all forms
- [ ] SQL injection prevention
- [ ] XSS protection (React handles most)
- [ ] CSRF tokens for mutations

**Security Headers:**
```javascript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};
```

## Scaling Considerations

### Horizontal Scaling
- Load balancer (AWS ALB, Azure Load Balancer)
- Multiple Next.js instances
- Session store (Redis) if adding auth

### Database (Future)
- Primary + read replicas
- Connection pooling
- Query caching

### CDN
- CloudFront (AWS)
- Cloudflare
- Vercel Edge Network (automatic)

## Backup Strategy

### 1. Code
- Git repository
- Automated backups

### 2. User Data (Future)
- Daily database backups
- Point-in-time recovery
- Off-site backup storage

## Rollback Plan

### Vercel
- Click "Rollback" on previous deployment
- Instant rollback

### Docker
```bash
docker pull schema-builder:previous-tag
docker stop schema-builder-current
docker run schema-builder:previous-tag
```

### PM2
```bash
pm2 stop schema-builder
git checkout <previous-commit>
npm install
npm run build
pm2 restart schema-builder
```

## Health Checks

Create health check endpoint:

```typescript
// app/api/health/route.ts
export async function GET() {
  return Response.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.NEXT_PUBLIC_VERSION,
  });
}
```

## Cost Estimation

### Vercel (Hobby - Free)
- Unlimited deployments
- 100 GB bandwidth/month
- Automatic HTTPS
- Perfect for side projects

### Vercel (Pro - $20/month)
- Unlimited bandwidth
- Team features
- Advanced analytics
- 24/7 support

### Self-Hosted
- VPS: $5-20/month (DigitalOcean, Linode)
- Domain: $10-15/year
- SSL: Free (Let's Encrypt)
- Total: ~$70-250/year

### AWS/Azure
- Compute: $20-100/month
- CDN: $5-50/month
- Database (future): $15-100/month
- Total: $40-250/month

## Maintenance

### Regular Tasks
- [ ] Update dependencies monthly
- [ ] Security patches immediately
- [ ] Monitor error logs
- [ ] Review performance metrics
- [ ] Backup verification

### Updates
```bash
# Check for updates
npm outdated

# Update all
npm update

# Major version updates
npm install next@latest react@latest
```

## Troubleshooting

### Build Fails
- Check Node.js version (18+)
- Clear `.next` and `node_modules`
- Run `npm install` again
- Check for TypeScript errors

### Runtime Errors
- Check browser console
- Review server logs
- Verify environment variables
- Check API endpoints

### Performance Issues
- Enable Next.js analytics
- Profile with Chrome DevTools
- Check bundle size: `npm run build`
- Optimize images and assets

## Post-Deployment

### 1. Test All Features
- Create schema
- Add entities
- Create relationships
- Export schema
- Validation works

### 2. Monitor
- Check error rates
- Review performance
- Monitor user feedback

### 3. Iterate
- Gather analytics
- User feedback
- Performance optimization
- Feature additions

---

Congratulations on deploying Schema Builder! 🚀
