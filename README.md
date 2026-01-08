# Recruiting Platform

A modern recruiting platform with LinkedIn scraping, AI-powered candidate scoring, and team collaboration features.

## Environment Variables

Create a `.env` file in the root directory with the following variables:

### Required Variables

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# XAI API (for AI-powered candidate scoring)
XAI_API_KEY=your_xai_api_key

# Apify API (for LinkedIn scraping)
APIFY_API_KEY=your_apify_api_key
```

### Getting API Keys

#### XAI API Key
1. Visit [x.ai](https://x.ai) and create an account
2. Navigate to API settings
3. Generate a new API key
4. Copy the key to your `.env` file

#### Apify API Key
1. Visit [Apify](https://apify.com) and create an account
2. Go to Settings > Integrations
3. Copy your API token
4. Add it to your `.env` file

#### Supabase Configuration
1. Create a project at [Supabase](https://supabase.com)
2. Go to Project Settings > API
3. Copy the Project URL and anon/public key
4. Copy the service_role key (keep this secret)

## Deployment

### Vercel

This project is optimized for deployment on Vercel:

1. Push your code to GitHub
2. Import the project in Vercel
3. Add all environment variables in Project Settings
4. Deploy

### Environment Variables in Vercel

Add all the environment variables from your `.env` file to Vercel:

1. Go to Project Settings > Environment Variables
2. Add each variable with its value
3. Make sure to add them for Production, Preview, and Development environments

## Production Optimizations

- Automatic JS/CSS minification via Next.js
- Row-level security enabled on all Supabase tables
- Team-based access control with team_id filtering
- Security headers configured in vercel.json
- Optimized bundle sizes with code splitting

## Usage Limits

- Free tier: 18 scrapes per month
- Upgrade required for additional scrapes
- Contact for team pricing and enterprise features

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Features

- LinkedIn profile scraping
- AI-powered candidate scoring
- Real-time dashboard updates
- Team collaboration
- Client and role management
- Usage tracking and limits
