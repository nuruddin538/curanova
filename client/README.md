# CuraNova – Frontend

A modern, responsive healthcare management platform built with Next.js and React. CuraNova provides an intuitive interface for patients, doctors, clinic operators, and administrators.

## 🌐 Live Demo

🔗 [Frontend Live Site](https://curanova-client.vercel.app)
🔗 [Backend Live Site](https://curanova-server.vercel.app)

## 📂 Github Repository

🔗[Frontend Github Repository](https://github.com/nuruddin538/curanova)
🔗[Backend Github Repository](https://github.com/nuruddin538/curanova)

<!-- Add your project screenshot here -->

## ![DevStack Preview](https://i.ibb.co.com/9m1rL7cN/curanova.png)

## Overview

The CuraNova frontend delivers a unified healthcare experience with role-based dashboards, specialist discovery, appointment management, AI assistance, and administrative functionality.

## Technology Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Better Auth
- Zod
- Lucide Icons
- Sonner
- Recharts

## Main Features

### Public Website

- Modern animated hero section
- Specialist search and discovery
- Healthcare department browsing
- Featured specialist section
- Responsive navigation
- Light and dark theme support

### Patient Dashboard

- Patient overview
- Appointment management
- Saved Specialists / Wishlist
- AI healthcare assistant
- Payment history
- Support ticket access

### Doctor Dashboard

- Doctor overview
- Appointment management
- Patient consultation workflows
- Prescription and consultation management

### Operator Dashboard

- Clinic management
- Appointment queue
- Doctor and schedule management
- Clinic analytics

### Admin Dashboard

- User management
- Doctor management and verification
- Operator management
- Department management
- Appointment management
- Payment management
- Support tickets
- Audit logs
- Platform settings

## Project Structure

```text
client/
├── public/
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   │   ├── admin/
│   │   │   ├── doctor/
│   │   │   ├── operator/
│   │   │   └── patient/
│   │   ├── (public routes)/
│   │   └── ...
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── ...
├── package.json
├── next.config.ts
└── tsconfig.json
```

## Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the frontend directory:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env.local` file in the client directory.

Configure the required frontend environment variables according to your deployment setup.

Example:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Use your deployed backend URL in production.

## Run Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Production Build

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Backend Integration

The frontend communicates with the CuraNova Express.js backend through REST API endpoints.

Ensure that:

- The backend server is running.
- The API base URL is correctly configured.
- Authentication cookies and credentials are configured correctly.
- The backend CORS settings allow the frontend origin.

## Deployment

The frontend can be deployed using Vercel or another compatible Next.js hosting provider.

Configure the production environment variables before deployment.

## Project

**CuraNova – Modern Healthcare Management Platform**

Developed with Next.js, React, TypeScript, and modern web technologies.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
