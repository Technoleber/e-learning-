# SmartLearn AI - Setup & Deployment Guide

## 1. Prerequisites
- Node.js (v18+)
- ArangoDB (Local or Oasis Cloud)
- Pinecone Account
- OpenAI / Gemini API Key
- AWS S3 or Cloudinary Account (for Video Storage)
- Stripe / Razorpay Account

---

## 2. Environment Variables Structure

Create a `.env` file in the `backend/` directory:

```env
# Server Config
PORT=5000
NODE_ENV=development

# Database (ArangoDB)
ARANGO_URL=http://127.0.0.1:8529
ARANGO_DB_NAME=smartlearn
ARANGO_USERNAME=root
ARANGO_PASSWORD=yourpassword

# Authentication
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

# Vector Database (Pinecone)
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_ENVIRONMENT=us-east-1-aws
PINECONE_INDEX=smartlearn-index

# AI Services (OpenAI)
NVIDIA_API_KEY=your_nvidia_api_key

# Cloud Storage (AWS S3)
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
AWS_REGION=us-east-1
AWS_BUCKET_NAME=smartlearn-videos
```

Create a `.env.local` file in the `frontend/` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_STRIPE_KEY=pk_test_...
```

---

## 3. Step-by-Step Setup Guide

### Backend Setup
1. Open terminal and navigate to backend: `cd backend`
2. Install dependencies: `npm install`
3. Make sure ArangoDB is running on your machine.
4. Run the database initialization script:
   ```bash
   node src/config/setupDb.js
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```
   *The server should run on http://localhost:5000*

### Frontend Setup
1. Open a new terminal and navigate to frontend: `cd frontend`
2. Install dependencies: `npm install`
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   *The frontend should run on http://localhost:3000*

---

## 4. Deployment Steps

### Backend Deployment (Railway / Render)
1. Push the repository to GitHub.
2. In Railway/Render, create a new Web Service and connect your repo.
3. Set the Root Directory to `/backend`.
4. Add all the Environment Variables from your `.env` file to the Railway/Render dashboard.
5. Set Start Command: `npm start`
6. Deploy.

### Frontend Deployment (Vercel)
1. In Vercel, import your GitHub repository.
2. Set the Framework Preset to Next.js.
3. Set the Root Directory to `frontend`.
4. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL` (Set to your Railway/Render backend URL)
5. Click Deploy.

### Database Deployment
1. For ArangoDB, use **ArangoDB Oasis** (managed cloud service).
2. For Vector DB, use **Pinecone Cloud**.
3. Update the production `.env` variables with the cloud URLs.
