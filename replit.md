# Brooks International Assessment Intelligence Platform

## Overview

This is an enterprise web application for managing operational excellence consulting assessments. Built for Brooks International, it enables Implementation Specialists to collect operational study data, track assessment progress, and generate findings with financial benefit calculations. The platform follows a 4-week assessment methodology with structured data collection across multiple operational areas.

The application serves consulting teams conducting manufacturing and operations assessments, providing tools for data entry, progress tracking, client contact management, and automated findings generation with ROI calculations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite for build tooling
- **UI System**: Tailwind CSS with shadcn/ui component library for consistent enterprise design
- **State Management**: React Query (@tanstack/react-query) for server state and caching
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Routing**: Wouter for lightweight client-side routing
- **Design System**: Professional enterprise theme inspired by Notion/Linear with Brooks International branding

### Backend Architecture  
- **Runtime**: Node.js with Express.js REST API
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **File Storage**: Google Cloud Storage integration with custom ACL system
- **Authentication**: Role-based access control (Engagement Manager, Implementation Specialist, MPD)

### Data Storage
- **Primary Database**: PostgreSQL via Neon Database (@neondatabase/serverless)
- **Schema Management**: Drizzle migrations with code-first approach
- **File Storage**: Google Cloud Storage for attachments and templates
- **Key Entities**: Users, Engagements, Master Schedules, Operational Studies, Findings, Client Contacts, Area Sequences

### Core Domain Models
- **Engagements**: Client projects with 4-week assessment cycles
- **Master Schedules**: Task management following Brooks methodology phases
- **Operational Studies**: Data collection forms (DILO, SFM Evaluation, PAM Operations)
- **Client Contacts**: Stakeholder management with interview capabilities
- **Area Sequences**: Detailed operational interviews and workflow analysis
- **Findings**: Automated benefit calculations with ROI analysis

### File Upload System
- **Upload Handler**: Uppy.js with S3 direct upload capability
- **Storage**: Google Cloud Storage with custom ACL policies
- **File Types**: Excel templates, observation data, documentation attachments

## External Dependencies

### Cloud Services
- **Neon Database**: PostgreSQL hosting for primary data storage
- **Google Cloud Storage**: Object storage for file attachments and templates
- **Replit Deployment**: Development and hosting environment

### UI Libraries
- **Radix UI**: Accessible component primitives (@radix-ui/react-*)
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Lucide React**: Icon system for consistent iconography
- **Recharts**: Data visualization for progress tracking and analytics

### File Processing
- **Uppy**: File upload with S3 integration (@uppy/core, @uppy/aws-s3, @uppy/dashboard)
- **Excel Processing**: Template generation and data analysis capabilities

### Form and Validation
- **React Hook Form**: Form state management with performance optimization
- **Zod**: Runtime type validation with TypeScript integration
- **Hookform Resolvers**: Bridge between React Hook Form and Zod

### Development Tools
- **TypeScript**: Static typing throughout the application
- **ESBuild**: Fast bundling for production builds
- **Vite**: Development server with HMR and optimized builds