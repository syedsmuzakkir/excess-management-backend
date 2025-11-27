# Excess Management System - SRS Documentation

## Project Overview

This repository contains the Software Requirements Specification (SRS) for the **Excess Management System** - a comprehensive platform for managing business listings, trading operations, and company authorities. The system facilitates B2B transactions, bidding processes, and contract management with multi-language support and regional capabilities.

## 📋 Project Documentation

The primary documentation for this project is contained in:
- **ERD_Excess_Management_Revised_v2.pdf** - Complete Entity Relationship Diagram and system specifications

## 🏗️ System Architecture

### Core Modules

1. **User Management & Authentication**
   - Multi-role user system (admin, company authorities, traders)
   - Company verification and document management
   - Session management and security

2. **Listing & Catalog Management**
   - Product/service listings with multi-language support
   - Category and industry classification
   - Image and certification management

3. **Trading & Bidding System**
   - Bid management and fee processing
   - Contract generation and signing workflows
   - Deal room communications

4. **Payment & Financial Operations**
   - Bidding fee payments
   - Payment verification and status tracking
   - Financial document management

5. **Audit & Compliance**
   - Comprehensive audit logging
   - System configuration management
   - CO2 savings tracking

## 🗃️ Database Schema

### Key Entities

#### User Management
- **users** - Core user accounts with company information
- **company_verification_documents** - Document verification system
- **user_sessions** - Authentication and session management

#### Business Operations
- **categories** - Product/service categorization
- **industry** - Industry classification with MCC codes
- **listings** - Business listings with multi-language support

#### Trading System
- **bids** - Bid management and negotiation
- **contracts** - Contract lifecycle management
- **deal_rooms** - Secure transaction spaces
- **bidding_fee_payments** - Financial transaction tracking

#### System Infrastructure
- **audit_logs** - Comprehensive activity tracking
- **system_config** - Configuration management
- **notifications** - User communication system
- **search_index_queue** - Search optimization

## 🔧 Technical Specifications

### Data Types & Standards
- **UUID** primary keys across all entities
- **Multi-language support** (English & Arabic)
- **JSONB** for flexible data storage
- **Timestamp tracking** for all entities
- **Decimal precision** for financial calculations

### Security Features
- JWT token-based authentication
- Document verification workflows
- Role-based access control
- Comprehensive audit trails
- Secure file storage and management

## 🚀 Key Features

### For Companies
- Company profile management with verification
- Multi-language business listings
- Bid and contract management
- Real-time notifications

### For Administrators
- User and document verification
- System configuration
- Audit and compliance monitoring
- Performance analytics

### For Traders
- Advanced bidding system
- Secure deal rooms
- Contract management
- Payment processing

## 📊 Business Logic

### Workflow Processes
1. **Company Registration** → Document Verification → Account Activation
2. **Listing Creation** → Bid Reception → Contract Generation
3. **Payment Processing** → Verification → Contract Execution
4. **Deal Room Operations** → Communication → Transaction Completion

### Status Management
- User verification statuses
- Listing and bid status tracking
- Payment status workflows
- Contract signing progress

## 🛠️ Development Setup

### Prerequisites
- PostgreSQL database
- Node.js/Python (based on implementation)
- File storage system
- Email service integration

### Installation
```bash
# Clone repository
git clone [repository-url]

# Install dependencies
npm install

# Database setup
npm run db:migrate

# Start development server
npm run dev


## Running locally (quick start)

1. Copy `.env.example` to `.env` and adjust `DATABASE_URL` if needed.

2. Install dependencies:

```bash
npm install
```

3. Start the app in development (uses nodemon):

```bash
npm run dev
```

4. The API base will be available at http://localhost:3000/api/auth

5. To run tests (Jest + Supertest):

```bash
npm test
```

Note: Make sure the `excess_management` Postgres database is created and `schema.sql` has been applied before running the server or tests.
